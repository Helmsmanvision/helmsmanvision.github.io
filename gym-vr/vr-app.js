/* ============================================================================
 * Helmsman Vision — vr-app.js
 * Controller wiring all 4 modes + Live Sales Manager / Trainer Director Console:
 *   1. 3D / VR Arena & Roleplay (WebXR + 3D Canvas + Live Director Console +
 *      7 VR 3 Archetypes + 6 Live Moods + Reaction Matrix + Outside Incidents)
 *   2. FIFA Skill Games & Glowing Ultimate Seller Card + Calibration Feedback
 *   3. Manager / Trainer Stress-Test Studio + Shareable #stress= URL Codec
 *   4. CRM Deal -> Anonymous Case Replicator + On-Device CSV Scrubber
 * ============================================================================ */
(function (global) {
  "use strict";

  var STORAGE_KEYS = {
    theme: "hv_vr_theme_v1",
    fifa: "hv_vr_fifa_profile_v1",
    feedback: "hv_vr_feedback_log_v1",
    savedDrills: "hv_vr_saved_drills_v1",
    customCases: "hv_vr_custom_crm_cases_v1",
    mentorBus: "hv_vr_mentor_bus_v1"
  };

  var MENTOR_CHANNEL_NAME = "helmsman_vr_mentor_v1";

  function $(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadJson(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      global.localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function cap(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
  }

  /* --------------------------------------------------------------------------
   * Main Application Bootstrap
   * -------------------------------------------------------------------------- */
  function initApp() {
    var Engine = global.HelmsmanVREngine;
    var SceneClass = global.HelmsmanVRScene;
    if (!Engine || !SceneClass) return;

    var isMentorCompanion = false;
    try {
      var qStr = global.location ? String(global.location.search || "") : "";
      isMentorCompanion = /[?&]mode=mentor(?:&|$)/i.test(qStr);
    } catch (_) {}

    var state = {
      activeTab: "arena",
      theme: "dark",
      directorOpen: true,
      isMentorCompanion: isMentorCompanion,
      mentorConnected: false,
      chaosMode: "off",
      selectedCompanionBookmark: "strong_recovery",
      fifaProfile: loadJson(STORAGE_KEYS.fifa, Engine.createDefaultFifaProfile()),
      feedbackLogs: loadJson(STORAGE_KEYS.feedback, []),
      savedDrills: loadJson(STORAGE_KEYS.savedDrills, []),
      customCases: loadJson(STORAGE_KEYS.customCases, []),
      session: null,
      ttsEnabled: false,
      sttActive: false,
      recognition: null,
      timerInterval: null,
      timerRemaining: 0,
      feedbackRating: 4,
      lastScrubbedResult: null,
      stressDraft: {
        title: "Q4 CFO Capex Squeeze + P1 Escalation",
        stage: "Negotiate to Win",
        buyerEasi: "blue",
        challenger: "mobilizer",
        subArchetype: "sceptic",
        characterName: "Henrik Dalgaard",
        characterRole: "Group CFO",
        avatarStyle: "nordic_pragmatist",
        characterMood: "sceptical",
        reactionProfile: Engine.createDefaultReactionProfile(),
        reactionIntensity: "sharp",
        incidentId: "p1_outage_alert",
        customIncidentText: "",
        hostility: 7,
        discountPressure: 25,
        competitorLowball: 20,
        timerSeconds: 60,
        distribution: "weibull",
        curveballId: "p1_outage_alert",
        customCurveballText: ""
      }
    };

    // Initialise 3D Boardroom + WebXR Scene (skip RAF loop when in Mentor Companion mode)
    var canvas = $("vrBoardroomCanvas");
    var scene = new SceneClass(canvas);
    if (!state.isMentorCompanion) {
      scene.start();
    }

    /* ------------------------------------------------------------------------
     * LIVE MENTOR SYNC BUS (BroadcastChannel + localStorage fallback)
     * Synchronises Seller Session <-> Second-Screen Mentor Companion (?mode=mentor)
     * ------------------------------------------------------------------------ */
    var mentorChannel = null;
    if (typeof global.BroadcastChannel === "function") {
      try { mentorChannel = new global.BroadcastChannel(MENTOR_CHANNEL_NAME); } catch (_) {}
    }

    function sendMentorBusMessage(type, payload) {
      var msg = {
        type: type,
        payload: payload || {},
        senderRole: state.isMentorCompanion ? "mentor" : "seller",
        ts: Date.now(),
        nonce: Math.random().toString(36).slice(2, 8)
      };
      if (mentorChannel) {
        try { mentorChannel.postMessage(msg); } catch (_) {}
      }
      try {
        global.localStorage.setItem(STORAGE_KEYS.mentorBus, JSON.stringify(msg));
      } catch (_) {}
    }

    function buildSessionSnapshot() {
      var s = state.session;
      if (!s) return null;
      var sub = Engine.CHALLENGER_SUB_ARCHETYPES[s.config.subArchetype] || Engine.CHALLENGER_SUB_ARCHETYPES.sceptic;
      var moodObj = Engine.CHARACTER_MOODS[s.currentMood] || Engine.CHARACTER_MOODS.calm;
      return {
        title: s.config.title,
        stage: s.config.stage,
        dealBand: s.config.dealBand,
        characterName: s.config.characterName,
        characterRole: s.config.characterRole,
        subArchetypeName: sub.name,
        buyerEasi: s.config.buyerEasi,
        currentMood: s.currentMood,
        moodLabel: moodObj.label,
        reactionIntensity: s.config.reactionProfile ? s.config.reactionProfile.intensity : "sharp",
        lastReactionCue: s.lastReactionCue,
        turn: s.turn,
        maxTurns: s.maxTurns,
        completed: s.completed,
        trust: s.trust,
        tension: s.tension,
        stressIndex: s.stressIndex,
        chaosMode: s.chaosMode || state.chaosMode,
        metrics: s.metrics || { empathy: 62, confidence: 64, listening: 60, valueFraming: 62 },
        transcript: (s.transcript || []).slice(-14),
        interventions: (s.interventions || []).slice(-12),
        bookmarks: (s.bookmarks || []).slice(-12),
        whispers: (s.whispers || []).slice(-6)
      };
    }

    function broadcastSellerState() {
      if (state.isMentorCompanion || !state.session) return;
      var snap = buildSessionSnapshot();
      if (snap) sendMentorBusMessage("STATE_SNAPSHOT", snap);
    }

    // Toast Helper
    var toastTimer = null;
    function showToast(msg) {
      var el = $("hv-toast");
      if (!el) return;
      el.textContent = msg;
      el.classList.remove("is-hidden");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        el.classList.add("is-hidden");
      }, 3400);
    }

    /* ------------------------------------------------------------------------
     * THEME SYSTEM (Dark Maritime / K-Vision Light)
     * ------------------------------------------------------------------------ */
    function applyTheme(theme) {
      var next = theme === "light" ? "light" : "dark";
      state.theme = next;
      document.documentElement.setAttribute("data-theme", next);
      var lbl = $("theme-toggle-label");
      if (lbl) lbl.textContent = next === "light" ? "K-Vision Light" : "Dark Maritime";
      scene.setTheme(next);
      try { global.localStorage.setItem(STORAGE_KEYS.theme, next); } catch (_) {}
    }

    var storedTheme = "dark";
    try { storedTheme = global.localStorage.getItem(STORAGE_KEYS.theme) || "dark"; } catch (_) {}
    applyTheme(storedTheme);

    var btnTheme = $("btn-theme-toggle");
    if (btnTheme) {
      btnTheme.addEventListener("click", function () {
        applyTheme(state.theme === "dark" ? "light" : "dark");
      });
    }

    /* ------------------------------------------------------------------------
     * MODALS (Guardrail & WebXR Status)
     * ------------------------------------------------------------------------ */
    function openModal(id) {
      var el = $(id);
      if (el) el.classList.remove("is-hidden");
    }

    function closeModal(id) {
      var el = $(id);
      if (el) el.classList.add("is-hidden");
    }

    var closeBtns = document.querySelectorAll("[data-close-modal]");
    for (var cb = 0; cb < closeBtns.length; cb++) {
      closeBtns[cb].addEventListener("click", function (e) {
        closeModal(e.currentTarget.getAttribute("data-close-modal"));
      });
    }

    var backdrops = document.querySelectorAll(".modal-backdrop");
    for (var bd = 0; bd < backdrops.length; bd++) {
      backdrops[bd].addEventListener("click", function (e) {
        if (e.target === e.currentTarget) {
          e.currentTarget.classList.add("is-hidden");
        }
      });
    }

    var btnGuardrail = $("btn-guardrail-pill");
    if (btnGuardrail) {
      btnGuardrail.addEventListener("click", function () {
        openModal("modal-guardrail");
      });
    }

    /* ------------------------------------------------------------------------
     * WEBXR IMMERSIVE-VR DETECTION & LAUNCHER
     * ------------------------------------------------------------------------ */
    function updateXRIndicators(supported, active) {
      var chip = $("strip-xr-chip");
      var topBtn = $("btn-enter-vr");
      var topLbl = $("btn-enter-vr-label");
      var vpBtn = $("btn-viewport-vr");
      var banner = $("vr-modal-status-banner");
      var copy = $("vr-modal-status-copy");
      var modalLaunch = $("btn-modal-launch-xr");

      if (active) {
        if (chip) chip.textContent = "WebXR Active · Headset Live";
        if (topBtn) topBtn.classList.add("is-xr-active");
        if (topLbl) topLbl.textContent = "Exit VR Session";
        if (vpBtn) vpBtn.innerHTML = "<span>🥽 Exit VR Session</span>";
        return;
      }

      if (topBtn) topBtn.classList.remove("is-xr-active");
      if (supported) {
        if (chip) chip.textContent = "WebXR Headset Detected";
        if (topLbl) topLbl.textContent = "Enter VR (WebXR)";
        if (vpBtn) vpBtn.innerHTML = "<span>🥽 Enter VR (WebXR)</span>";
        if (banner) banner.textContent = "✓ WebXR immersive-vr Supported on This Device";
        if (copy) copy.textContent = "Your browser exposes navigator.xr with immersive-vr support. Click below to launch the stereoscopic 3D Executive Boardroom inside your headset.";
        if (modalLaunch) modalLaunch.classList.remove("is-hidden");
      } else {
        if (chip) chip.textContent = "3D Boardroom Mode (WebXR Ready)";
        if (topLbl) topLbl.textContent = "Enter VR (WebXR)";
        if (vpBtn) vpBtn.innerHTML = "<span>🥽 Enter VR (WebXR)</span>";
        if (banner) banner.textContent = "Desktop / Mobile 3D Boardroom Active · No VR Headset Connected";
        if (copy) copy.textContent = "navigator.xr immersive-vr hardware was not detected on this browser. You are running the full interactive 60fps 3D Executive Boardroom fallback with 360° orbit, real-time mood lighting, and voice STT/TTS.";
        if (modalLaunch) modalLaunch.classList.add("is-hidden");
      }
    }

    scene.checkXRSupport().then(function (supported) {
      updateXRIndicators(supported, false);
    });

    function handleEnterVRClick() {
      if (scene.xr.active) {
        scene.enterWebXR(function (isActive) {
          updateXRIndicators(scene.xr.supported, isActive);
        });
        return;
      }
      if (scene.xr.supported) {
        launchXRSession();
      } else {
        openModal("modal-vr-status");
      }
    }

    function launchXRSession() {
      scene.enterWebXR(
        function (isActive) {
          updateXRIndicators(scene.xr.supported, isActive);
          showToast(isActive ? "Entered WebXR Immersive Boardroom" : "Exited WebXR — returned to 3D Boardroom");
        },
        function () {
          triggerLiveCurveball();
        }
      ).catch(function (err) {
        openModal("modal-vr-status");
        showToast(err && err.message ? err.message : "WebXR session unavailable — continuing in 3D Boardroom");
      });
    }

    if ($("btn-enter-vr")) $("btn-enter-vr").addEventListener("click", handleEnterVRClick);
    if ($("btn-viewport-vr")) $("btn-viewport-vr").addEventListener("click", handleEnterVRClick);
    if ($("btn-modal-launch-xr")) {
      $("btn-modal-launch-xr").addEventListener("click", function () {
        closeModal("modal-vr-status");
        launchXRSession();
      });
    }

    /* ------------------------------------------------------------------------
     * 4-TAB NAVIGATION
     * ------------------------------------------------------------------------ */
    function switchTab(tabName) {
      state.activeTab = tabName;
      var tabs = document.querySelectorAll(".mode-tab");
      for (var i = 0; i < tabs.length; i++) {
        var t = tabs[i];
        var isMatch = t.getAttribute("data-tab") === tabName;
        t.classList.toggle("is-active", isMatch);
        t.setAttribute("aria-selected", isMatch ? "true" : "false");
      }

      var panels = ["arena", "fifa", "stress", "crm"];
      for (var p = 0; p < panels.length; p++) {
        var panelEl = $("panel-" + panels[p]);
        if (!panelEl) continue;
        var active = panels[p] === tabName;
        panelEl.classList.toggle("is-active", active);
        panelEl.hidden = !active;
      }

      if (tabName === "arena") {
        scene._resizeCanvas();
      } else if (tabName === "fifa") {
        renderFifaTab();
      } else if (tabName === "stress") {
        renderStressPreview();
        renderSavedDrills();
      } else if (tabName === "crm") {
        renderCrmCases();
      }
    }

    var modeTabs = document.querySelectorAll(".mode-tab");
    for (var mt = 0; mt < modeTabs.length; mt++) {
      modeTabs[mt].addEventListener("click", function (e) {
        switchTab(e.currentTarget.getAttribute("data-tab"));
      });
    }

    /* ------------------------------------------------------------------------
     * WEB SPEECH API: TTS (BUYER VOICE) & STT (VOICE MIC)
     * ------------------------------------------------------------------------ */
    function speakBuyerLine(text) {
      if (!state.ttsEnabled || !global.speechSynthesis || typeof global.SpeechSynthesisUtterance !== "function") {
        return;
      }
      try {
        global.speechSynthesis.cancel();
        var utter = new global.SpeechSynthesisUtterance(text);
        utter.lang = "en-GB";
        utter.rate = state.session && state.session.currentMood === "impatient" ? 1.12 : 1.01;
        utter.pitch = state.session && state.session.config.buyerEasi === "red" ? 0.92 : 1.0;
        utter.onstart = function () { scene.updateState({ speaking: true }); };
        utter.onend = function () { scene.updateState({ speaking: false }); };
        utter.onerror = function () { scene.updateState({ speaking: false }); };
        global.speechSynthesis.speak(utter);
      } catch (_) {}
    }

    function startVoiceDictation(targetInput, onStartBtn) {
      var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SR) {
        showToast("Voice Mic (SpeechRecognition) is not supported in this browser — type your response directly.");
        return;
      }
      if (state.sttActive && state.recognition) {
        try { state.recognition.stop(); } catch (_) {}
        return;
      }
      try {
        var rec = new SR();
        rec.lang = "en-GB";
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        state.recognition = rec;
        state.sttActive = true;
        scene.updateState({ listening: true });
        if (onStartBtn) onStartBtn.classList.add("is-recording");
        if ($("voice-mic-label")) $("voice-mic-label").textContent = "🔴 Listening… (Click to stop)";

        rec.onresult = function (ev) {
          var transcript = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : "";
          if (transcript && targetInput) {
            targetInput.value = transcript;
            targetInput.focus();
            showToast("Captured speech: \"" + transcript.slice(0, 64) + "\"");
          }
        };
        rec.onerror = function () {
          showToast("Voice capture paused — check microphone permissions or type directly.");
        };
        rec.onend = function () {
          state.sttActive = false;
          scene.updateState({ listening: false });
          if (onStartBtn) onStartBtn.classList.remove("is-recording");
          if ($("voice-mic-label")) $("voice-mic-label").textContent = "🎙️ Voice Mic (STT)";
        };
        rec.start();
      } catch (_) {
        state.sttActive = false;
        scene.updateState({ listening: false });
      }
    }

    /* ------------------------------------------------------------------------
     * COUNTDOWN STRESS TIMER
     * ------------------------------------------------------------------------ */
    function stopTimer() {
      if (state.timerInterval) {
        clearInterval(state.timerInterval);
        state.timerInterval = null;
      }
    }

    function updateTimerUI() {
      var pill = $("arena-timer-pill");
      if (!pill) return;
      var secs = state.session ? Number(state.session.config.timerSeconds || 0) : 0;
      pill.classList.remove("is-off", "is-warning", "is-critical");

      if (!secs || (state.session && state.session.completed)) {
        pill.textContent = "Timer: Off";
        pill.classList.add("is-off");
        return;
      }
      pill.textContent = "⏱ " + state.timerRemaining + "s";
      if (state.timerRemaining <= 10) pill.classList.add("is-critical");
      else if (state.timerRemaining <= 20) pill.classList.add("is-warning");
    }

    function startTurnTimer() {
      stopTimer();
      var secs = state.session ? Number(state.session.config.timerSeconds || 0) : 0;
      if (!secs || state.session.completed) {
        state.timerRemaining = 0;
        updateTimerUI();
        return;
      }
      state.timerRemaining = secs;
      updateTimerUI();
      state.timerInterval = setInterval(function () {
        if (!state.session || state.session.completed) {
          stopTimer();
          return;
        }
        state.timerRemaining -= 1;
        if (state.timerRemaining <= 0) {
          state.timerRemaining = 0;
          updateTimerUI();
          stopTimer();
          state.session.tension = Math.min(99, state.session.tension + 10);
          state.session.trust = Math.max(8, state.session.trust - 6);
          Engine.setSessionMood(state.session, "impatient");
          state.session.lastCoachCue = "CLOCK EXPIRED: Executive buyers read hesitation as uncertainty—deliver a decisive response immediately!";
          syncArenaUI();
          showToast("⏱ Response timer expired — buyer grew impatient!");
        } else {
          updateTimerUI();
        }
      }, 1000);
    }

    /* ------------------------------------------------------------------------
     * LIVE SALES MANAGER / TRAINER DIRECTOR CONSOLE (TAB 1)
     * ------------------------------------------------------------------------ */
    function renderDirectorControlsStatic() {
      // 1. 7 Challenger Customer Sub-Archetype Chips
      var archWrap = $("dir-archetype-chips");
      if (archWrap) {
        archWrap.innerHTML = Engine.CHALLENGER_SUB_ORDER.map(function (id) {
          var sub = Engine.CHALLENGER_SUB_ARCHETYPES[id];
          return (
            '<button type="button" class="archetype-chip grp-' + sub.group + '" data-sub="' + sub.id + '" role="radio" aria-checked="false" title="' + escapeHtml(sub.name + " (" + sub.groupLabel + ") — " + sub.description) + '">' +
              '<span class="archetype-chip-name">' + escapeHtml(sub.shortName) + '</span>' +
              '<span class="archetype-chip-sub">' + escapeHtml(sub.tagline) + '</span>' +
            '</button>'
          );
        }).join("");

        archWrap.querySelectorAll(".archetype-chip").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            if (!state.session) return;
            var subId = e.currentTarget.getAttribute("data-sub");
            var sub = Engine.CHALLENGER_SUB_ARCHETYPES[subId];
            if (!sub) return;
            Engine.updateSessionCharacter(state.session, {
              subArchetype: subId,
              applyArchetypeDefaults: true
            });
            syncArenaUI();
            showToast("Switched buyer live → " + sub.name + " (" + sub.defaultName + " · " + sub.tagline + ")");
          });
        });
      }

      // 2. 5 Rep-Behaviour Reaction Dropdowns (both Arena Director & Tab 3 Studio)
      function buildReactionSelectGrid(containerId, prefix, onChange) {
        var wrap = $(containerId);
        if (!wrap) return;
        var keys = Object.keys(Engine.REACTION_TRIGGERS);
        wrap.innerHTML = keys.map(function (tk) {
          var trig = Engine.REACTION_TRIGGERS[tk];
          var optsHtml = trig.options.map(function (o) {
            return '<option value="' + escapeHtml(o.id) + '">' + escapeHtml(o.label) + '</option>';
          }).join("");
          return (
            '<div class="reaction-row">' +
              '<label for="' + prefix + tk + '">' + escapeHtml(trig.label) + '</label>' +
              '<select id="' + prefix + tk + '" class="hv-select hv-select-sm" data-trigger="' + escapeHtml(tk) + '">' + optsHtml + '</select>' +
            '</div>'
          );
        }).join("");

        wrap.querySelectorAll("select").forEach(function (sel) {
          sel.addEventListener("change", function (e) {
            onChange(e.currentTarget.getAttribute("data-trigger"), e.currentTarget.value);
          });
        });
      }

      buildReactionSelectGrid("dir-reaction-profile-grid", "dir-react-", function (triggerId, optionId) {
        if (!state.session) return;
        var rp = Object.assign({}, state.session.config.reactionProfile);
        rp.triggers = Object.assign({}, rp.triggers);
        rp.triggers[triggerId] = optionId;
        Engine.updateSessionCharacter(state.session, { reactionProfile: rp });
        var trigDef = Engine.REACTION_TRIGGERS[triggerId];
        var optDef = trigDef.options.find(function (x) { return x.id === optionId; });
        syncArenaUI();
        showToast("Reaction set: " + trigDef.label + " → " + (optDef ? optDef.label : optionId));
      });

      buildReactionSelectGrid("st-reaction-profile-grid", "st-react-", function (triggerId, optionId) {
        state.stressDraft.reactionProfile.triggers[triggerId] = optionId;
        readStressDraftFromForm();
      });

      // 3. 6 Live Outside Incident Buttons
      var incWrap = $("dir-incident-grid");
      if (incWrap) {
        var incKeys = ["son_sick", "cfo_budget_cut", "black_swan_freight", "urgent_ceo_call", "p1_outage_alert", "competitor_20_email"];
        incWrap.innerHTML = incKeys.map(function (ik) {
          var inc = Engine.OUTSIDE_INCIDENTS[ik];
          return (
            '<button type="button" class="incident-btn" data-inc="' + inc.id + '" title="' + escapeHtml(inc.label + " — " + inc.category) + '">' +
              '<span class="incident-btn-title">⚡ ' + escapeHtml(inc.shortLabel) + '</span>' +
              '<span class="incident-btn-cat">' + escapeHtml(inc.category) + '</span>' +
            '</button>'
          );
        }).join("");

        incWrap.querySelectorAll(".incident-btn").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            var incId = e.currentTarget.getAttribute("data-inc");
            triggerOutsideIncident(incId, "", "Human Mentor");
          });
        });
      }

      // 4. Mode A: Private Ear-Piece Whisper Presets (In-Page + Companion)
      function renderWhisperPresets(containerId, onPick) {
        var wrap = $(containerId);
        if (!wrap) return;
        wrap.innerHTML = Engine.MENTOR_WHISPER_PRESETS.map(function (w) {
          return '<button type="button" class="whisper-chip" data-whisper="' + escapeHtml(w.text) + '">🎧 ' + escapeHtml(w.text) + '</button>';
        }).join("");
        wrap.querySelectorAll(".whisper-chip").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            onPick(e.currentTarget.getAttribute("data-whisper"));
          });
        });
      }

      renderWhisperPresets("dir-whisper-presets", function (txt) {
        deliverPrivateWhisper(txt, "Human Mentor");
      });

      // 5. Mode A: Timestamped Coaching Bookmark Presets (In-Page)
      var bmWrap = $("dir-bookmark-presets");
      if (bmWrap) {
        bmWrap.innerHTML = Engine.MENTOR_BOOKMARK_PRESETS.map(function (b) {
          return '<button type="button" class="bookmark-chip tone-' + b.tone + '" data-bm="' + escapeHtml(b.id) + '">🏷️ ' + escapeHtml(b.label) + '</button>';
        }).join("");
        bmWrap.querySelectorAll(".bookmark-chip").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            stampCoachingBookmark(e.currentTarget.getAttribute("data-bm"), "", "Human Mentor");
          });
        });
      }
    }

    function renderInterventionListHtml(interventions) {
      if (!interventions || !interventions.length) {
        return '<div class="intervention-empty">No live interventions yet. Enable <strong>🤖 Autonomous Surprise Agent</strong>, click <strong>Trigger Agent Check</strong>, or use the Mentor controls to inject adaptive twists.</div>';
      }
      return interventions.slice().reverse().map(function (item) {
        var isAgent = item.source === "Surprise Agent";
        var badgeCls = isAgent ? "int-badge-agent" : "int-badge-mentor";
        var recHtml = item.recoveryScore !== null
          ? '<span class="int-recovery-pill">Recovery ' + item.recoveryScore + '/100</span>'
          : '<span class="int-recovery-pill int-recovery-pending">Awaiting Seller Recovery</span>';
        return (
          '<div class="intervention-item">' +
            '<div class="intervention-item-head">' +
              '<span><span class="int-badge ' + badgeCls + '">' + escapeHtml(item.source) + '</span> <strong>' + escapeHtml(item.label) + '</strong></span>' +
              '<span>' + recHtml + ' <span style="color:var(--hv-text-muted);font-family:var(--hv-font-mono);">T' + item.turn + ' · ' + escapeHtml(item.timestamp) + '</span></span>' +
            '</div>' +
            '<div class="int-reason">' + escapeHtml(item.reason) + '</div>' +
          '</div>'
        );
      }).join("");
    }

    function deliverPrivateWhisper(text, sender) {
      if (!state.session || !text || !String(text).trim()) return;
      var entry = Engine.addSessionWhisper(state.session, text, sender || "Human Mentor");
      if (!entry) return;
      var banner = $("earpiece-whisper-banner");
      if (banner) {
        banner.classList.remove("is-hidden");
        if ($("earpiece-whisper-text")) $("earpiece-whisper-text").textContent = entry.text;
        if ($("earpiece-whisper-meta")) $("earpiece-whisper-meta").textContent = entry.sender + " · " + entry.timestamp;
      }
      syncDirectorConsoleUI();
      broadcastSellerState();
      showToast("🎧 Private ear-piece whisper delivered (buyer cannot hear).");
    }

    function stampCoachingBookmark(tagId, note, source) {
      if (!state.session) return;
      var bm = Engine.addSessionBookmark(state.session, tagId, note, source || "Human Mentor");
      if (!bm) return;
      syncDirectorConsoleUI();
      if (state.session.completed) renderDebriefExtras();
      broadcastSellerState();
      showToast("🏷️ Coaching Bookmark stamped: " + bm.tag + " (Turn " + bm.turn + ")");
    }

    function runAutonomousAgentEvaluation(lastTurnResult, forceCheck) {
      if (!state.session || state.session.completed) return null;
      var outcome = Engine.AutonomousDirectorAgent.evaluate(state.session, lastTurnResult, !!forceCheck);
      if (!outcome || !outcome.triggered) {
        if (forceCheck) showToast("🤖 Surprise Agent: " + (outcome ? outcome.reason : "Telemetry balanced."));
        return outcome;
      }

      if (outcome.incident) {
        scene.triggerCurveballShock(outcome.incident.banner || outcome.incident.label);
        speakBuyerLine(outcome.incident.prompt);
      } else if (outcome.actionType === "escalation") {
        scene.triggerCurveballShock("SURPRISE AGENT · WALK-OUT ESCALATION");
      }

      syncArenaUI();
      showToast("🤖 Surprise Agent: " + outcome.label);
      return outcome;
    }

    function syncDirectorConsoleUI() {
      var s = state.session;
      if (!s) return;
      var cfg = s.config;

      // Active Reaction Cue Pill
      if ($("director-active-cue")) {
        $("director-active-cue").textContent = "Cue: " + (s.lastReactionCue || "Composed posture");
      }

      // Active Archetype Chip
      var archBtns = document.querySelectorAll("#dir-archetype-chips .archetype-chip");
      for (var i = 0; i < archBtns.length; i++) {
        var isA = archBtns[i].getAttribute("data-sub") === cfg.subArchetype;
        archBtns[i].classList.toggle("is-active", isA);
        archBtns[i].setAttribute("aria-checked", isA ? "true" : "false");
      }

      // Character Name, Role, Style (avoid clobbering while user is actively typing)
      var nameInput = $("dir-char-name");
      if (nameInput && document.activeElement !== nameInput) nameInput.value = cfg.characterName || "";
      var roleInput = $("dir-char-role");
      if (roleInput && document.activeElement !== roleInput) roleInput.value = cfg.characterRole || "";
      var styleSel = $("dir-avatar-style");
      if (styleSel) styleSel.value = cfg.avatarStyle || "nordic_pragmatist";

      // Buyer EASI Buttons
      var easiBtns = document.querySelectorAll("#dir-buyer-easi-group .mini-easi-btn");
      for (var e = 0; e < easiBtns.length; e++) {
        var matchE = easiBtns[e].getAttribute("data-val") === cfg.buyerEasi;
        easiBtns[e].classList.toggle("is-active", matchE);
        easiBtns[e].setAttribute("aria-checked", matchE ? "true" : "false");
      }

      // 6 Mood Buttons
      var moodBtns = document.querySelectorAll("#dir-mood-group .mood-btn");
      for (var m = 0; m < moodBtns.length; m++) {
        var matchM = moodBtns[m].getAttribute("data-mood") === s.currentMood;
        moodBtns[m].classList.toggle("is-active", matchM);
        moodBtns[m].setAttribute("aria-checked", matchM ? "true" : "false");
      }

      // Reaction Intensity Buttons
      var rp = cfg.reactionProfile || Engine.createDefaultReactionProfile();
      var intBtns = document.querySelectorAll("#dir-intensity-group .seg-btn");
      for (var n = 0; n < intBtns.length; n++) {
        var matchN = intBtns[n].getAttribute("data-val") === rp.intensity;
        intBtns[n].classList.toggle("is-active", matchN);
        intBtns[n].setAttribute("aria-checked", matchN ? "true" : "false");
      }

      // Reaction Profile Selects
      var trigKeys = Object.keys(Engine.REACTION_TRIGGERS);
      for (var t = 0; t < trigKeys.length; t++) {
        var sel = $("dir-react-" + trigKeys[t]);
        if (sel && rp.triggers && rp.triggers[trigKeys[t]]) {
          sel.value = rp.triggers[trigKeys[t]];
        }
      }

      // Fired Incident Highlights
      var incBtns = document.querySelectorAll("#dir-incident-grid .incident-btn");
      for (var k = 0; k < incBtns.length; k++) {
        var id = incBtns[k].getAttribute("data-inc");
        incBtns[k].classList.toggle("is-fired", !!(s.activeIncident && s.activeIncident.id === id));
      }

      // Mode A Sync Badge & Bookmark Counter
      var syncEl = $("mentor-sync-status");
      if (syncEl) {
        syncEl.classList.toggle("is-connected", !!state.mentorConnected);
        syncEl.textContent = state.mentorConnected ? "● Mentor Companion Connected" : "Standby · BroadcastChannel Ready";
      }
      if ($("dir-bookmark-count")) {
        var bCount = (s.bookmarks || []).length;
        $("dir-bookmark-count").textContent = bCount + (bCount === 1 ? " Bookmark" : " Bookmarks");
      }

      // Mode B Autonomous Surprise Agent Controls, Telemetry & Intervention Log
      var cMode = s.chaosMode || state.chaosMode || "off";
      var chaosBtns = document.querySelectorAll("#dir-chaos-group .seg-btn");
      for (var cm = 0; cm < chaosBtns.length; cm++) {
        var matchC = chaosBtns[cm].getAttribute("data-val") === cMode;
        chaosBtns[cm].classList.toggle("is-active", matchC);
        chaosBtns[cm].setAttribute("aria-checked", matchC ? "true" : "false");
      }
      var agentPill = $("agent-status-pill");
      if (agentPill) {
        var lvlObj = Engine.CHAOS_AGENT_LEVELS[cMode] || Engine.CHAOS_AGENT_LEVELS.off;
        agentPill.textContent = "🤖 " + lvlObj.label;
        agentPill.classList.toggle("is-live", cMode === "gentle" || cMode === "match_day");
        agentPill.classList.toggle("is-champ", cMode === "championship");
      }

      var mObj = s.metrics || { empathy: 62, confidence: 64, listening: 60, valueFraming: 62 };
      if ($("m-empathy")) $("m-empathy").textContent = mObj.empathy;
      if ($("m-listening")) $("m-listening").textContent = mObj.listening;
      if ($("m-value")) $("m-value").textContent = mObj.valueFraming;
      if ($("m-confidence")) $("m-confidence").textContent = mObj.confidence;

      var intCount = (s.interventions || []).length;
      if ($("dir-intervention-count")) {
        $("dir-intervention-count").textContent = intCount + (intCount === 1 ? " Intervention" : " Interventions");
      }
      if ($("dir-intervention-log")) {
        $("dir-intervention-log").innerHTML = renderInterventionListHtml(s.interventions);
      }
    }

    function triggerOutsideIncident(incidentId, customText, sourceLabel) {
      if (!state.session) return;
      if (state.session.completed) {
        showToast("Drill already completed — click Restart Drill to test another mid-meeting incident.");
        return;
      }
      var inc = Engine.injectOutsideIncident(state.session, incidentId, customText);
      Engine.addSessionIntervention(state.session, {
        source: sourceLabel || "Human Mentor",
        type: "incident",
        label: "Incident: " + inc.label,
        reason: "Live outside disruption injected (" + inc.category + ") to stress-test composure & adaptability."
      });
      scene.updateState({
        characterMood: state.session.currentMood,
        reactionCue: state.session.lastReactionCue,
        trust: state.session.trust,
        tension: state.session.tension
      });
      scene.triggerCurveballShock(inc.banner || inc.label);
      syncArenaUI();
      speakBuyerLine(inc.prompt);
      showToast("⚡ Outside Incident Fired: " + inc.label);
    }

    // Wire Director Console Interactive Controls
    if ($("btn-toggle-director")) {
      $("btn-toggle-director").addEventListener("click", function (e) {
        state.directorOpen = !state.directorOpen;
        var consoleEl = $("live-director-console");
        if (consoleEl) consoleEl.classList.toggle("is-hidden", !state.directorOpen);
        e.currentTarget.setAttribute("aria-expanded", state.directorOpen ? "true" : "false");
        if ($("btn-toggle-director-label")) {
          $("btn-toggle-director-label").textContent = state.directorOpen
            ? "🎛️ Live Director Console: On"
            : "🎛️ Live Director Console: Off";
        }
      });
    }

    if ($("dir-char-name")) {
      $("dir-char-name").addEventListener("input", function (e) {
        if (!state.session) return;
        Engine.updateSessionCharacter(state.session, { characterName: e.target.value });
        syncArenaUI();
      });
    }

    if ($("dir-char-role")) {
      $("dir-char-role").addEventListener("input", function (e) {
        if (!state.session) return;
        Engine.updateSessionCharacter(state.session, { characterRole: e.target.value });
        syncArenaUI();
      });
    }

    if ($("dir-avatar-style")) {
      $("dir-avatar-style").addEventListener("change", function (e) {
        if (!state.session) return;
        Engine.updateSessionCharacter(state.session, { avatarStyle: e.target.value });
        syncArenaUI();
        var stObj = Engine.AVATAR_STYLES[e.target.value];
        showToast("Avatar style updated → " + (stObj ? stObj.label : e.target.value));
      });
    }

    document.querySelectorAll("#dir-buyer-easi-group .mini-easi-btn").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        if (!state.session) return;
        var val = e.currentTarget.getAttribute("data-val");
        Engine.updateSessionCharacter(state.session, { buyerEasi: val });
        syncArenaUI();
        showToast("Buyer EASI updated live → " + cap(val));
      });
    });

    document.querySelectorAll("#dir-mood-group .mood-btn").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        if (!state.session) return;
        var moodId = e.currentTarget.getAttribute("data-mood");
        var mood = Engine.setSessionMood(state.session, moodId);
        if (!mood) return;
        Engine.addSessionIntervention(state.session, {
          source: "Human Mentor",
          type: "mood",
          label: "Mood Shift → " + mood.label,
          reason: "Mentor shifted live buyer emotional posture (" + mood.cue + ")."
        });
        syncArenaUI();
        showToast("Live Mood → " + mood.label + " (" + mood.cue + ")");
      });
    });

    document.querySelectorAll("#dir-intensity-group .seg-btn").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        if (!state.session) return;
        var val = e.currentTarget.getAttribute("data-val");
        var rp = Object.assign({}, state.session.config.reactionProfile, { intensity: val });
        Engine.updateSessionCharacter(state.session, { reactionProfile: rp });
        var intObj = Engine.REACTION_INTENSITIES[val];
        Engine.addSessionIntervention(state.session, {
          source: "Human Mentor",
          type: "intensity",
          label: "Reaction Intensity → " + (intObj ? intObj.label : val),
          reason: "Mentor calibrated avatar reaction sensitivity for live coaching challenge."
        });
        syncArenaUI();
        showToast("Reaction Intensity → " + (intObj ? intObj.label : val));
      });
    });

    if ($("dir-custom-incident-form")) {
      $("dir-custom-incident-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var inp = $("dir-custom-incident-input");
        if (!inp || !inp.value.trim()) {
          showToast("Type a custom outside incident first (e.g., 'Board Chair joins unannounced').");
          return;
        }
        var txt = inp.value.trim();
        inp.value = "";
        triggerOutsideIncident("custom", txt, "Human Mentor");
      });
    }

    // Wire Mode A (Mentor Shadow Controls) & Mode B (Autonomous Surprise Agent)
    if ($("btn-dismiss-whisper")) {
      $("btn-dismiss-whisper").addEventListener("click", function () {
        if ($("earpiece-whisper-banner")) $("earpiece-whisper-banner").classList.add("is-hidden");
      });
    }

    if ($("dir-whisper-form")) {
      $("dir-whisper-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var inp = $("dir-whisper-input");
        if (!inp || !inp.value.trim()) return;
        var txt = inp.value.trim();
        inp.value = "";
        deliverPrivateWhisper(txt, "Human Mentor");
      });
    }

    if ($("btn-open-mentor-window")) {
      $("btn-open-mentor-window").addEventListener("click", function () {
        var baseUrl = global.location ? (global.location.origin + global.location.pathname) : "index.html";
        var targetUrl = baseUrl + "?mode=mentor";
        var win = global.open ? global.open(targetUrl, "helmsman_vr_mentor_companion", "width=1180,height=840") : null;
        if (win) {
          showToast("🪟 Opened Mentor Shadow Companion Window (?mode=mentor) — syncing live!");
          setTimeout(broadcastSellerState, 500);
        } else {
          showToast("Pop-up blocked — open " + targetUrl + " in a second browser tab to connect.");
        }
      });
    }

    document.querySelectorAll("#dir-chaos-group .seg-btn").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        var val = e.currentTarget.getAttribute("data-val");
        state.chaosMode = val;
        if (state.session) state.session.chaosMode = val;
        syncDirectorConsoleUI();
        broadcastSellerState();
        var lvl = Engine.CHAOS_AGENT_LEVELS[val] || Engine.CHAOS_AGENT_LEVELS.off;
        showToast("🤖 Autonomous Surprise Agent → " + lvl.label + " (" + lvl.description + ")");
      });
    });

    if ($("btn-trigger-agent-check")) {
      $("btn-trigger-agent-check").addEventListener("click", function () {
        runAutonomousAgentEvaluation(null, true);
      });
    }

    if ($("btn-director-copy-link")) {
      $("btn-director-copy-link").addEventListener("click", function () {
        if (!state.session) return;
        var liveCfg = Object.assign({}, state.session.config, {
          characterMood: state.session.currentMood,
          incidentId: state.session.activeIncident ? state.session.activeIncident.id : state.session.config.incidentId,
          customIncidentText: state.session.activeIncident && state.session.activeIncident.id === "custom"
            ? state.session.activeIncident.prompt
            : state.session.config.customIncidentText
        });
        var url = buildStressShareUrl(liveCfg);
        copyTextToClipboard(url);
        showToast("Copied shareable #stress= link with live Character, Mood, Reactions & Incident!");
      });
    }

    /* ------------------------------------------------------------------------
     * TAB 1: 3D / VR ARENA & ROLEPLAY CONTROLLER
     * ------------------------------------------------------------------------ */
    function startScenario(config, switchToArena) {
      stopTimer();
      var mergedCfg = Object.assign({ chaosMode: state.chaosMode }, config || {});
      state.session = Engine.createSession(mergedCfg, state.fifaProfile.repEasi || "yellow");
      state.session.chaosMode = state.chaosMode;
      if ($("wwad-panel")) $("wwad-panel").classList.add("is-hidden");
      if ($("debrief-card")) $("debrief-card").classList.add("is-hidden");
      if ($("earpiece-whisper-banner")) $("earpiece-whisper-banner").classList.add("is-hidden");

      if (state.session.activeIncident) {
        scene.triggerCurveballShock(state.session.activeIncident.banner || state.session.activeIncident.label);
      } else if (config && config.autoShockOnStart) {
        scene.triggerCurveballShock(state.session.activeCurveball ? state.session.activeCurveball.label : "BLACK SWAN SHOCK");
      }

      syncArenaUI();
      startTurnTimer();

      if (state.session.transcript.length) {
        speakBuyerLine(state.session.transcript[state.session.transcript.length - 1].text);
      }

      if (switchToArena) {
        switchTab("arena");
      }
    }

    function syncArenaUI() {
      var s = state.session;
      if (!s) return;
      var cfg = s.config;
      var buyerEasiProfile = Engine.EASI_PROFILES[cfg.buyerEasi] || Engine.EASI_PROFILES.blue;
      var subObj = Engine.CHALLENGER_SUB_ARCHETYPES[cfg.subArchetype] || Engine.CHALLENGER_SUB_ARCHETYPES.sceptic;
      var distProfile = Engine.OUTLIER_DISTRIBUTIONS[cfg.distribution] || Engine.OUTLIER_DISTRIBUTIONS.weibull;
      var rp = cfg.reactionProfile || Engine.createDefaultReactionProfile();
      var intensityObj = Engine.REACTION_INTENSITIES[rp.intensity] || Engine.REACTION_INTENSITIES.sharp;

      // Sync 3D Scene (Avatar Silhouette, Nameplate, Mood, Reaction Cue Banner)
      scene.updateState({
        trust: s.trust,
        tension: s.tension,
        characterMood: s.currentMood,
        characterName: cfg.characterName || subObj.defaultName,
        characterRole: cfg.characterRole || subObj.defaultRole,
        buyerEasi: cfg.buyerEasi,
        buyerArchetype: subObj.name,
        avatarStyle: cfg.avatarStyle || subObj.defaultAvatarStyle,
        reactionCue: s.lastReactionCue,
        dealBand: cfg.dealBand || "£1.5M–£2.0M",
        stage: cfg.stage,
        distribution: cfg.distribution,
        stressIndex: s.stressIndex
      });

      var mood = scene.getMoodInfo();

      // Top Status Strip
      if ($("strip-active-scenario")) $("strip-active-scenario").textContent = cfg.title;
      var ovr = Engine.computeOVR(state.fifaProfile.stats);
      var tier = Engine.getFifaTier(ovr);
      if ($("strip-ovr-chip")) $("strip-ovr-chip").textContent = "OVR " + ovr + " · " + cap(tier.label.toLowerCase());

      // HUD Overlays
      if ($("hud-scenario-title")) $("hud-scenario-title").textContent = cfg.title;
      if ($("hud-stage-badge")) $("hud-stage-badge").textContent = cfg.stage;
      if ($("hud-deal-band")) $("hud-deal-band").textContent = cfg.dealBand || "£1.5M–£2.0M";
      if ($("hud-buyer-easi")) $("hud-buyer-easi").textContent = cfg.characterName + " · " + buyerEasiProfile.name;
      if ($("hud-buyer-challenger")) $("hud-buyer-challenger").textContent = subObj.name + " (" + subObj.groupLabel + ")";
      if ($("hud-outlier-model")) $("hud-outlier-model").textContent = distProfile.label;
      if ($("hud-stress-index")) $("hud-stress-index").textContent = "Stress " + s.stressIndex + "/100";

      var moodEl = $("hud-mood-badge");
      if (moodEl) {
        moodEl.textContent = mood.label;
        moodEl.className = "hud-mood-badge mood-" + mood.paletteKey;
      }

      if ($("hud-trust-val")) $("hud-trust-val").textContent = s.trust + "%";
      if ($("hud-trust-bar")) $("hud-trust-bar").style.width = s.trust + "%";
      if ($("hud-tension-val")) $("hud-tension-val").textContent = s.tension + "%";
      if ($("hud-tension-bar")) $("hud-tension-bar").style.width = s.tension + "%";

      // Sync Live Director Console UI
      syncDirectorConsoleUI();

      // Rep EASI Selector & Friction Badge
      var repBtns = document.querySelectorAll("#rep-easi-selector .mini-easi-btn");
      for (var i = 0; i < repBtns.length; i++) {
        var isAct = repBtns[i].getAttribute("data-color") === s.repEasi;
        repBtns[i].classList.toggle("is-active", isAct);
        repBtns[i].setAttribute("aria-checked", isAct ? "true" : "false");
      }

      var friction = Engine.computeFriction(s.repEasi, cfg.buyerEasi);
      if ($("arena-friction-badge")) $("arena-friction-badge").textContent = friction.label;
      if ($("arena-turn-badge")) $("arena-turn-badge").textContent = s.completed ? "Complete (4 / 4)" : "Turn " + s.turn + " / " + s.maxTurns;
      if ($("transcript-drill-heading")) $("transcript-drill-heading").textContent = cfg.title;

      // Render Transcript
      var feed = $("arena-transcript");
      if (feed) {
        feed.innerHTML = s.transcript.map(function (m) {
          var cls = m.role === "rep" ? "msg-rep" : (m.role === "shock" ? "msg-shock" : "msg-buyer");
          var coachHtml = "";
          if (m.role === "rep") {
            var tSign = m.trustDelta >= 0 ? "+" : "";
            var tenSign = m.tensionDelta >= 0 ? "+" : "";
            coachHtml =
              '<div class="msg-coach-bar">' +
                '<span class="delta-chip ' + (m.trustDelta >= 0 ? "delta-pos" : "delta-neg") + '">Trust ' + tSign + m.trustDelta + '</span>' +
                '<span class="delta-chip ' + (m.tensionDelta <= 0 ? "delta-pos" : "delta-neg") + '">Tension ' + tenSign + m.tensionDelta + '</span>' +
                '<span class="delta-chip delta-neu">Turn Score ' + m.turnScore + '/100</span>' +
                '<span style="color:var(--hv-text-muted)">' + escapeHtml(m.coachNote || "") + '</span>' +
              '</div>';
          } else if (m.role === "shock" && m.coachNote) {
            coachHtml = '<div class="msg-coach-bar"><span style="color:var(--hv-red)">' + escapeHtml(m.coachNote) + '</span></div>';
          }
          return (
            '<div class="msg-bubble ' + cls + '">' +
              '<div class="msg-meta"><span class="msg-speaker">' + escapeHtml(m.speaker) + '</span><span>Turn ' + m.turn + '</span></div>' +
              '<p class="msg-text">' + escapeHtml(m.text) + '</p>' +
              coachHtml +
            '</div>'
          );
        }).join("");
        feed.scrollTop = feed.scrollHeight;
      }

      // Render Tactical Cards
      var tacticalWrap = $("tactical-cards");
      var customInput = $("rep-custom-input");
      var customBtn = $("btn-send-custom");
      if (tacticalWrap) {
        if (s.completed) {
          tacticalWrap.innerHTML = '<div class="panel-card" style="grid-column:1/-1;text-align:center;padding:14px;"><strong>4-Turn Simulation Complete.</strong> Review your debrief on the right or restart / launch a new FIFA Skill Game.</div>';
          if (customInput) customInput.disabled = true;
          if (customBtn) customBtn.disabled = true;
        } else {
          if (customInput) customInput.disabled = false;
          if (customBtn) customBtn.disabled = false;
          var opts = Engine.getTacticalOptions(s);
          tacticalWrap.innerHTML = opts.map(function (opt, idx) {
            return (
              '<button type="button" class="tactical-card" data-opt-idx="' + idx + '">' +
                '<span class="tactical-card-tag">' + escapeHtml(opt.tag) + '</span>' +
                '<span class="tactical-card-title">' + escapeHtml(opt.title) + '</span>' +
                '<span class="tactical-card-line">"' + escapeHtml(opt.line) + '"</span>' +
              '</button>'
            );
          }).join("");

          var cardBtns = tacticalWrap.querySelectorAll(".tactical-card");
          for (var c = 0; c < cardBtns.length; c++) {
            cardBtns[c].addEventListener("click", function (e) {
              var idx = Number(e.currentTarget.getAttribute("data-opt-idx"));
              handleTurnSubmission(opts[idx]);
            });
          }
        }
      }

      // Update WWAD drawer if currently open
      if ($("wwad-panel") && !$("wwad-panel").classList.contains("is-hidden")) {
        renderWWADPanel();
      }

      // Right Telemetry List
      var telEl = $("arena-telemetry-list");
      if (telEl) {
        telEl.innerHTML = [
          { k: "Character", v: (cfg.characterName || subObj.defaultName) + " · " + (cfg.characterRole || subObj.defaultRole) },
          { k: "VR 3 Persona", v: subObj.name + " (" + subObj.tagline + ")" },
          { k: "Buyer EASI", v: buyerEasiProfile.name + " · " + buyerEasiProfile.role },
          { k: "Live Mood", v: mood.label },
          { k: "Reaction Mode", v: intensityObj.label },
          { k: "Stress Tier", v: s.stressTier + " (" + s.stressIndex + "/100)" }
        ].map(function (item) {
          return '<div class="telemetry-item"><span>' + escapeHtml(item.k) + '</span><strong>' + escapeHtml(item.v) + '</strong></div>';
        }).join("");
      }

      // Active Curveball / Outside Incident Status Box
      var activeDisruption = s.activeIncident || s.activeCurveball;
      var cbBox = $("active-curveball-box");
      if (cbBox) {
        cbBox.classList.toggle("is-shock-live", !!activeDisruption);
      }
      if ($("curveball-status-tag")) {
        $("curveball-status-tag").textContent = activeDisruption ? "⚡ LIVE: " + activeDisruption.label : "No Disruption Active";
      }
      if ($("curveball-tail-risk")) {
        $("curveball-tail-risk").textContent = "Tail Risk: " + distProfile.tailRisk;
      }
      if ($("curveball-status-desc")) {
        $("curveball-status-desc").textContent = activeDisruption
          ? activeDisruption.prompt
          : "Trigger an Outside Incident in the Live Director Console or click ⚡ Inject Curveball at any moment.";
      }

      // Live Coach Cue & Skill Gains
      if ($("arena-coach-cue")) $("arena-coach-cue").textContent = s.lastCoachCue;
      for (var sk = 0; sk < Engine.SKILL_KEYS.length; sk++) {
        var code = Engine.SKILL_KEYS[sk];
        var gainVal = s.skillGains[code] || 0;
        var elGain = $("live-gain-" + code);
        if (elGain) elGain.textContent = (gainVal >= 0 ? "+" : "") + gainVal;
      }

      broadcastSellerState();
    }

    function handleTurnSubmission(choiceOrText) {
      if (!state.session || state.session.completed) return;
      stopTimer();

      var res = Engine.applyTurnResponse(state.session, choiceOrText);
      if (!res) return;

      if (res.reaction && res.reaction.walkoutRisk) {
        scene.triggerCurveballShock("WALK-OUT RISK · " + res.reaction.triggerLabel.toUpperCase());
      }

      if ($("wwad-panel")) $("wwad-panel").classList.add("is-hidden");
      syncArenaUI();
      speakBuyerLine(res.buyerReply);

      if (res.completed) {
        completeDrillAndUpdateFifa();
      } else {
        // Mode B: Autonomous Surprise Agent inspects live telemetry after each turn
        if (state.chaosMode && state.chaosMode !== "off") {
          runAutonomousAgentEvaluation(res, false);
        }
        startTurnTimer();
      }
    }

    function renderDebriefExtras() {
      var s = state.session;
      if (!s) return;
      var bmWrap = $("debrief-bookmarks-wrap");
      var bmList = $("debrief-bookmarks-list");
      if (bmWrap && bmList) {
        var bms = s.bookmarks || [];
        bmWrap.classList.toggle("is-hidden", !bms.length);
        bmList.innerHTML = bms.map(function (b) {
          return '<div class="debrief-row"><strong>🏷️ ' + escapeHtml(b.tag) + '</strong> <span style="color:var(--hv-text-muted);font-family:var(--hv-font-mono);">(Turn ' + b.turn + ' · ' + escapeHtml(b.timestamp) + ')</span>' + (b.note ? ' — ' + escapeHtml(b.note) : '') + '</div>';
        }).join("");
      }

      var intWrap = $("debrief-interventions-wrap");
      var intList = $("debrief-interventions-list");
      if (intWrap && intList) {
        var ints = s.interventions || [];
        intWrap.classList.toggle("is-hidden", !ints.length);
        intList.innerHTML = ints.map(function (it) {
          var rec = it.recoveryScore !== null ? ("Recovery " + it.recoveryScore + "/100") : "Triggered late";
          return '<div class="debrief-row"><strong>' + escapeHtml(it.source) + ':</strong> ' + escapeHtml(it.label) + ' · <span style="color:var(--hv-accent);font-family:var(--hv-font-mono);">' + escapeHtml(rec) + '</span></div>';
        }).join("");
      }
    }

    function completeDrillAndUpdateFifa() {
      stopTimer();
      updateTimerUI();
      var result = Engine.applyDrillToFifaProfile(state.fifaProfile, state.session);
      state.fifaProfile = result.profile;
      saveJson(STORAGE_KEYS.fifa, state.fifaProfile);

      var debriefCard = $("debrief-card");
      if (debriefCard) debriefCard.classList.remove("is-hidden");
      if ($("debrief-score-pill")) $("debrief-score-pill").textContent = result.avgScore + " / 100";

      var verdict = result.avgScore >= 82
        ? "Executive Mastery · Board-Ready Close"
        : (result.avgScore >= 70 ? "Solid Recovery · Margin Protected" : "High-Friction Drill · Review Top Performer ABC");
      if ($("debrief-verdict-title")) $("debrief-verdict-title").textContent = verdict;
      if ($("debrief-summary-text")) {
        $("debrief-summary-text").textContent = "Final Trust " + state.session.trust + "% · Room Tension " + state.session.tension + "% · +" + result.xpEarned + " FIFA XP earned. Updated Ultimate Seller Rating: OVR " + result.ovr + ".";
      }

      var xpRow = $("debrief-xp-row");
      if (xpRow) {
        xpRow.innerHTML = Engine.SKILL_KEYS.map(function (k) {
          var d = result.statDeltas[k] || 0;
          var cls = d > 0 ? "delta-pos" : (d < 0 ? "delta-neg" : "delta-neu");
          return '<span class="delta-chip ' + cls + '">' + k + " " + (d >= 0 ? "+" : "") + d + "</span>";
        }).join("");
      }

      renderDebriefExtras();
      syncArenaUI();
      showToast("Drill Complete! FIFA Seller Card updated → OVR " + result.ovr + " (+" + result.xpEarned + " XP)");
    }

    function renderWWADPanel() {
      var container = $("wwad-cards-container");
      if (!container || !state.session) return;
      var masters = Engine.getWhatWouldABCDo(state.session);
      container.innerHTML = masters.map(function (m, idx) {
        return (
          '<div class="wwad-card">' +
            '<div>' +
              '<span class="wwad-card-badge ' + m.badgeClass + '">' + escapeHtml(m.archetype) + '</span>' +
              '<div style="font-size:11.5px;font-weight:700;color:var(--hv-text-secondary)">' + escapeHtml(m.focus) + '</div>' +
              '<p class="wwad-quote">"' + escapeHtml(m.line) + '"</p>' +
              '<p class="wwad-why">' + escapeHtml(m.why) + '</p>' +
            '</div>' +
            '<div>' +
              '<div style="font-size:11px;font-family:var(--hv-font-mono);color:var(--hv-accent);margin-bottom:7px;">' + escapeHtml(m.expectedImpact) + '</div>' +
              '<button type="button" class="btn btn-ghost btn-xs wwad-use-btn" data-wwad-idx="' + idx + '" style="width:100%">Use This Line →</button>' +
            '</div>' +
          '</div>'
        );
      }).join("");

      var useBtns = container.querySelectorAll(".wwad-use-btn");
      for (var i = 0; i < useBtns.length; i++) {
        useBtns[i].addEventListener("click", function (e) {
          var idx = Number(e.currentTarget.getAttribute("data-wwad-idx"));
          var input = $("rep-custom-input");
          if (input && masters[idx]) {
            input.value = masters[idx].line;
            input.focus();
            showToast("Inserted " + masters[idx].archetype + " talk track — review or send!");
          }
        });
      }
    }

    function triggerLiveCurveball() {
      if (!state.session || state.session.completed) {
        showToast("Start or restart a drill to inject a live curveball.");
        return;
      }
      var cbId = state.session.config.curveballId || "p1_outage";
      if (state.session.activeCurveball && state.session.activeCurveball.id === cbId) {
        var keys = Object.keys(Engine.CURVEBALL_LIBRARY);
        cbId = keys[(keys.indexOf(cbId) + 1) % keys.length];
      }
      var cb = Engine.injectCurveball(state.session, cbId, state.session.config.customCurveballText);
      scene.triggerCurveballShock(cb.banner || cb.label);
      syncArenaUI();
      speakBuyerLine(cb.prompt);
      showToast("⚡ Curveball Shock Injected: " + cb.label);
    }

    // Wire Arena Controls
    if ($("btn-orbit-toggle")) {
      $("btn-orbit-toggle").addEventListener("click", function (e) {
        var next = !scene.cam.autoOrbit;
        scene.setAutoOrbit(next);
        e.currentTarget.setAttribute("aria-pressed", next ? "true" : "false");
        e.currentTarget.innerHTML = "<span>🔄 360° Orbit: " + (next ? "On" : "Off") + "</span>";
      });
    }

    if ($("btn-reset-view")) {
      $("btn-reset-view").addEventListener("click", function () {
        scene.resetView();
      });
    }

    if ($("btn-voice-mic")) {
      $("btn-voice-mic").addEventListener("click", function (e) {
        startVoiceDictation($("rep-custom-input"), e.currentTarget);
      });
    }

    if ($("btn-voice-tts")) {
      $("btn-voice-tts").addEventListener("click", function (e) {
        state.ttsEnabled = !state.ttsEnabled;
        e.currentTarget.setAttribute("aria-pressed", state.ttsEnabled ? "true" : "false");
        if ($("voice-tts-label")) {
          $("voice-tts-label").textContent = state.ttsEnabled ? "🔊 Buyer Voice: On" : "🔇 Buyer Voice: Off";
        }
        if (!state.ttsEnabled && global.speechSynthesis) {
          try { global.speechSynthesis.cancel(); } catch (_) {}
          scene.updateState({ speaking: false });
        } else if (state.session && state.session.transcript.length) {
          speakBuyerLine(state.session.transcript[state.session.transcript.length - 1].text);
        }
      });
    }

    if ($("btn-inject-curveball")) {
      $("btn-inject-curveball").addEventListener("click", triggerLiveCurveball);
    }

    if ($("btn-reset-drill")) {
      $("btn-reset-drill").addEventListener("click", function () {
        startScenario(state.session ? state.session.config : Engine.CRM_CASES[0], false);
        showToast("Drill restarted cleanly.");
      });
    }

    if ($("btn-wwad")) {
      $("btn-wwad").addEventListener("click", function () {
        var panel = $("wwad-panel");
        if (!panel) return;
        var willShow = panel.classList.contains("is-hidden");
        panel.classList.toggle("is-hidden", !willShow);
        if (willShow) renderWWADPanel();
      });
    }

    if ($("btn-close-wwad")) {
      $("btn-close-wwad").addEventListener("click", function () {
        if ($("wwad-panel")) $("wwad-panel").classList.add("is-hidden");
      });
    }

    if ($("custom-reply-form")) {
      $("custom-reply-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var input = $("rep-custom-input");
        if (!input || !input.value.trim()) return;
        var txt = input.value.trim();
        input.value = "";
        handleTurnSubmission(txt);
      });
    }

    var repSelectorBtns = document.querySelectorAll("#rep-easi-selector .mini-easi-btn");
    for (var rb = 0; rb < repSelectorBtns.length; rb++) {
      repSelectorBtns[rb].addEventListener("click", function (e) {
        var color = e.currentTarget.getAttribute("data-color");
        state.fifaProfile.repEasi = color;
        saveJson(STORAGE_KEYS.fifa, state.fifaProfile);
        if (state.session) {
          state.session.repEasi = color;
          syncArenaUI();
        }
      });
    }

    if ($("btn-debrief-fifa")) {
      $("btn-debrief-fifa").addEventListener("click", function () {
        switchTab("fifa");
      });
    }

    if ($("btn-debrief-replay")) {
      $("btn-debrief-replay").addEventListener("click", function () {
        startScenario(state.session ? state.session.config : Engine.CRM_CASES[0], false);
      });
    }

    /* ------------------------------------------------------------------------
     * TAB 2: FIFA SKILL GAMES & ULTIMATE SELLER CARD + FEEDBACK BOX
     * ------------------------------------------------------------------------ */
    function renderFifaTab() {
      var prof = state.fifaProfile;
      var ovr = Engine.computeOVR(prof.stats);
      var tier = Engine.getFifaTier(ovr);

      var cardEl = $("fifa-seller-card");
      if (cardEl) {
        cardEl.className = "fifa-card " + tier.cls;
      }
      if ($("fifa-ovr")) $("fifa-ovr").textContent = ovr;
      if ($("fifa-tier")) $("fifa-tier").textContent = tier.label;
      if ($("fifa-easi-crest")) $("fifa-easi-crest").textContent = "EASI · " + String(prof.repEasi || "yellow").toUpperCase();
      if ($("fifa-callsign-input")) $("fifa-callsign-input").value = prof.callsign || "HELM-REP-07";
      if ($("fifa-submeta")) {
        $("fifa-submeta").textContent = (prof.drillsCompleted || 0) + " Drills Completed · " + (prof.streak || 0) + " Win Streak";
      }
      if ($("fifa-xp-badge")) $("fifa-xp-badge").textContent = "XP " + (prof.xp || 0);

      var statsGrid = $("fifa-stats-grid");
      if (statsGrid) {
        statsGrid.innerHTML = Engine.SKILL_KEYS.map(function (k) {
          var v = prof.stats[k] || 65;
          return (
            '<div class="fifa-stat-row">' +
              '<div class="fifa-stat-head">' +
                '<span class="fifa-stat-val">' + v + '</span>' +
                '<span class="fifa-stat-code">' + k + '</span>' +
              '</div>' +
              '<div class="fifa-stat-bar"><div class="fifa-stat-bar-fill" style="width:' + v + '%"></div></div>' +
            '</div>'
          );
        }).join("");
      }

      // Render 6 FIFA Skill Games
      var gamesGrid = $("skill-games-grid");
      if (gamesGrid) {
        gamesGrid.innerHTML = Engine.FIFA_SKILL_GAMES.map(function (g) {
          var best = prof.bestScores && prof.bestScores[g.id] ? prof.bestScores[g.id] + " / 100" : "— / 100";
          var sub = Engine.CHALLENGER_SUB_ARCHETYPES[g.config.subArchetype] || Engine.CHALLENGER_SUB_ARCHETYPES.sceptic;
          var stars = "";
          for (var s = 0; s < 5; s++) stars += s < g.difficulty ? "★" : "☆";
          return (
            '<article class="skill-game-card">' +
              '<div>' +
                '<div class="sg-top">' +
                  '<span class="sg-code">' + escapeHtml(g.skillCode) + ' · ' + escapeHtml(Engine.SKILL_LABELS[g.skillCode]) + '</span>' +
                  '<span class="sg-best">Best: ' + escapeHtml(best) + '</span>' +
                '</div>' +
                '<h3 class="sg-title" style="margin-top:8px;">' + escapeHtml(g.title) + '</h3>' +
                '<p class="sg-desc" style="margin-top:5px;">' + escapeHtml(g.description) + '</p>' +
              '</div>' +
              '<div>' +
                '<div class="sg-meta" style="margin-bottom:9px;">' +
                  '<span class="pill">' + escapeHtml(g.config.stage) + '</span>' +
                  '<span class="pill">Buyer: ' + cap(g.config.buyerEasi) + ' / ' + escapeHtml(sub.shortName) + '</span>' +
                  '<span class="pill">' + escapeHtml(stars) + '</span>' +
                '</div>' +
                '<div class="sg-foot">' +
                  '<span class="muted-small" style="margin:0;">Target: ' + g.targetScore + '+</span>' +
                  '<button type="button" class="btn btn-primary btn-sm btn-play-skill-game" data-game-id="' + escapeHtml(g.id) + '">Play Drill →</button>' +
                '</div>' +
              '</div>' +
            '</article>'
          );
        }).join("");

        var playBtns = gamesGrid.querySelectorAll(".btn-play-skill-game");
        for (var i = 0; i < playBtns.length; i++) {
          playBtns[i].addEventListener("click", function (e) {
            var gid = e.currentTarget.getAttribute("data-game-id");
            var game = Engine.FIFA_SKILL_GAMES.find(function (x) { return x.id === gid; });
            if (!game) return;
            var cfg = Object.assign({}, game.config, { skillGameId: game.id });
            startScenario(cfg, true);
            showToast("Launched FIFA Skill Game: " + game.title);
          });
        }
      }

      renderFeedbackLogs();
    }

    function renderFeedbackLogs() {
      if ($("feedback-count-pill")) $("feedback-count-pill").textContent = state.feedbackLogs.length + " Logs";
      var logEl = $("feedback-log");
      if (!logEl) return;
      if (!state.feedbackLogs.length) {
        logEl.innerHTML = '<div class="muted-small" style="margin:4px 0;">No calibration logs yet. Rate simulation realism above to log your first coaching calibration note.</div>';
        return;
      }
      logEl.innerHTML = state.feedbackLogs.slice().reverse().map(function (entry) {
        return (
          '<div class="feedback-entry">' +
            '<div class="feedback-entry-head">' +
              '<span>' + escapeHtml(entry.category) + ' · Realism ' + entry.rating + '/5</span>' +
              '<span>' + escapeHtml(entry.timestamp) + '</span>' +
            '</div>' +
            '<div>' + escapeHtml(entry.note) + '</div>' +
          '</div>'
        );
      }).join("");
    }

    if ($("fifa-callsign-input")) {
      $("fifa-callsign-input").addEventListener("change", function (e) {
        var cleaned = String(e.target.value || "HELM-REP-07").toUpperCase().replace(/[^A-Z0-9\-_]/g, "").slice(0, 18) || "HELM-REP-07";
        e.target.value = cleaned;
        state.fifaProfile.callsign = cleaned;
        saveJson(STORAGE_KEYS.fifa, state.fifaProfile);
        showToast("Updated anonymous callsign to " + cleaned);
      });
    }

    if ($("btn-reset-fifa")) {
      $("btn-reset-fifa").addEventListener("click", function () {
        state.fifaProfile = Engine.createDefaultFifaProfile();
        saveJson(STORAGE_KEYS.fifa, state.fifaProfile);
        renderFifaTab();
        syncArenaUI();
        showToast("FIFA Seller Card reset to Silver baseline (OVR 68).");
      });
    }

    if ($("btn-export-fifa")) {
      $("btn-export-fifa").addEventListener("click", function () {
        var exportObj = {
          schema: "helmsman-fifa-seller-card-v1",
          advisoryOnly: true,
          containsPII: false,
          ovr: Engine.computeOVR(state.fifaProfile.stats),
          profile: state.fifaProfile
        };
        var blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: "application/json" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = (state.fifaProfile.callsign || "helm-rep").toLowerCase() + "-fifa-card.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("Exported anonymised FIFA Seller Card JSON.");
      });
    }

    // Feedback Rating Pills & Form
    var ratingPills = document.querySelectorAll("#feedback-rating-group .rating-pill");
    for (var rp = 0; rp < ratingPills.length; rp++) {
      ratingPills[rp].addEventListener("click", function (e) {
        var val = Number(e.currentTarget.getAttribute("data-rating"));
        state.feedbackRating = val;
        for (var j = 0; j < ratingPills.length; j++) {
          var active = Number(ratingPills[j].getAttribute("data-rating")) === val;
          ratingPills[j].classList.toggle("is-active", active);
          ratingPills[j].setAttribute("aria-checked", active ? "true" : "false");
        }
      });
    }

    if ($("btn-feedback-mic")) {
      $("btn-feedback-mic").addEventListener("click", function (e) {
        startVoiceDictation($("feedback-note"), e.currentTarget);
      });
    }

    if ($("feedback-form")) {
      $("feedback-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var noteEl = $("feedback-note");
        var catEl = $("feedback-category");
        var note = noteEl ? noteEl.value.trim() : "";
        if (!note) {
          showToast("Enter or dictate a short calibration note first.");
          return;
        }
        state.feedbackLogs.push({
          rating: state.feedbackRating,
          category: catEl ? catEl.value : "Buyer Realism",
          note: note,
          scenario: state.session ? state.session.config.title : "General",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        });
        saveJson(STORAGE_KEYS.feedback, state.feedbackLogs);
        if (noteEl) noteEl.value = "";
        renderFeedbackLogs();
        showToast("Calibration feedback logged locally.");
      });
    }

    /* ------------------------------------------------------------------------
     * TAB 3: MANAGER / TRAINER STRESS-TEST STUDIO
     * ------------------------------------------------------------------------ */
    function readStressDraftFromForm() {
      var d = state.stressDraft;
      if ($("st-title")) d.title = $("st-title").value.trim() || "Custom Manager Stress-Test";
      if ($("st-stage")) d.stage = $("st-stage").value;
      if ($("st-sub-archetype")) d.subArchetype = $("st-sub-archetype").value;
      if ($("st-avatar-style")) d.avatarStyle = $("st-avatar-style").value;
      if ($("st-char-name")) d.characterName = $("st-char-name").value.trim() || "Henrik Dalgaard";
      if ($("st-char-role")) d.characterRole = $("st-char-role").value.trim() || "Group CFO";
      if ($("st-mood")) d.characterMood = $("st-mood").value;
      if ($("st-hostility")) d.hostility = Number($("st-hostility").value);
      if ($("st-discount")) d.discountPressure = Number($("st-discount").value);
      if ($("st-lowball")) d.competitorLowball = Number($("st-lowball").value);
      if ($("st-distribution")) d.distribution = $("st-distribution").value;
      if ($("st-curveball")) {
        d.curveballId = $("st-curveball").value;
        if (Engine.OUTSIDE_INCIDENTS[d.curveballId] || d.curveballId === "custom") {
          d.incidentId = d.curveballId;
        } else {
          d.incidentId = "";
        }
      }
      if ($("st-custom-curveball")) {
        d.customCurveballText = $("st-custom-curveball").value.trim();
        d.customIncidentText = d.customCurveballText;
      }

      if ($("st-hostility-val")) $("st-hostility-val").textContent = d.hostility + " / 10";
      if ($("st-discount-val")) $("st-discount-val").textContent = d.discountPressure + "%";
      if ($("st-lowball-val")) $("st-lowball-val").textContent = d.competitorLowball + "%";

      if ($("st-custom-curveball-wrap")) {
        $("st-custom-curveball-wrap").classList.toggle("is-hidden", d.curveballId !== "custom");
      }
      renderStressPreview();
    }

    function applyStressDraftToForm(cfg) {
      var merged = Object.assign({}, state.stressDraft, cfg);
      if (cfg && cfg.reactionProfile) {
        merged.reactionProfile = JSON.parse(JSON.stringify(cfg.reactionProfile));
        merged.reactionIntensity = merged.reactionProfile.intensity;
      }
      state.stressDraft = merged;
      var d = state.stressDraft;
      if ($("st-title")) $("st-title").value = d.title;
      if ($("st-stage")) $("st-stage").value = d.stage === "Renewal Defense" ? "Renewal Defence" : d.stage;
      if ($("st-sub-archetype")) $("st-sub-archetype").value = d.subArchetype || "sceptic";
      if ($("st-avatar-style")) $("st-avatar-style").value = d.avatarStyle || "nordic_pragmatist";
      if ($("st-char-name")) $("st-char-name").value = d.characterName || "Henrik Dalgaard";
      if ($("st-char-role")) $("st-char-role").value = d.characterRole || "Group CFO";
      if ($("st-mood")) $("st-mood").value = d.characterMood || "sceptical";
      if ($("st-hostility")) $("st-hostility").value = d.hostility;
      if ($("st-discount")) $("st-discount").value = d.discountPressure;
      if ($("st-lowball")) $("st-lowball").value = d.competitorLowball;
      if ($("st-distribution")) $("st-distribution").value = d.distribution;
      if ($("st-curveball")) {
        var cbVal = d.incidentId || (d.curveballId === "p1_outage" ? "p1_outage_alert" : d.curveballId) || "p1_outage_alert";
        $("st-curveball").value = cbVal;
      }
      if ($("st-custom-curveball")) $("st-custom-curveball").value = d.customIncidentText || d.customCurveballText || "";

      syncSegGroup("#st-easi-group", d.buyerEasi);
      syncSegGroup("#st-challenger-group", d.challenger);
      syncSegGroup("#st-timer-group", String(d.timerSeconds));
      syncSegGroup("#st-intensity-group", d.reactionProfile ? d.reactionProfile.intensity : (d.reactionIntensity || "sharp"));

      var rp = d.reactionProfile || Engine.createDefaultReactionProfile();
      Object.keys(Engine.REACTION_TRIGGERS).forEach(function (tk) {
        var sel = $("st-react-" + tk);
        if (sel && rp.triggers && rp.triggers[tk]) sel.value = rp.triggers[tk];
      });

      readStressDraftFromForm();
    }

    function syncSegGroup(selector, val) {
      var btns = document.querySelectorAll(selector + " .seg-btn");
      for (var i = 0; i < btns.length; i++) {
        var match = btns[i].getAttribute("data-val") === String(val);
        btns[i].classList.toggle("is-active", match);
        btns[i].setAttribute("aria-checked", match ? "true" : "false");
      }
    }

    function wireSegGroup(selector, onPick) {
      var btns = document.querySelectorAll(selector + " .seg-btn");
      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener("click", function (e) {
          var v = e.currentTarget.getAttribute("data-val");
          syncSegGroup(selector, v);
          onPick(v);
          readStressDraftFromForm();
        });
      }
    }

    wireSegGroup("#st-easi-group", function (v) { state.stressDraft.buyerEasi = v; });
    wireSegGroup("#st-challenger-group", function (v) {
      state.stressDraft.challenger = v;
      var defSub = Engine.getSubArchetypeForGroup(v);
      state.stressDraft.subArchetype = defSub;
      if ($("st-sub-archetype")) $("st-sub-archetype").value = defSub;
    });
    wireSegGroup("#st-timer-group", function (v) { state.stressDraft.timerSeconds = Number(v); });
    wireSegGroup("#st-intensity-group", function (v) {
      state.stressDraft.reactionIntensity = v;
      state.stressDraft.reactionProfile.intensity = v;
    });

    if ($("st-sub-archetype")) {
      $("st-sub-archetype").addEventListener("change", function (e) {
        var sub = Engine.CHALLENGER_SUB_ARCHETYPES[e.target.value];
        if (!sub) return;
        state.stressDraft.subArchetype = sub.id;
        state.stressDraft.challenger = sub.group;
        state.stressDraft.buyerEasi = sub.defaultEasi;
        state.stressDraft.characterName = sub.defaultName;
        state.stressDraft.characterRole = sub.defaultRole;
        state.stressDraft.avatarStyle = sub.defaultAvatarStyle;
        state.stressDraft.characterMood = sub.defaultMood;
        if ($("st-char-name")) $("st-char-name").value = sub.defaultName;
        if ($("st-char-role")) $("st-char-role").value = sub.defaultRole;
        if ($("st-avatar-style")) $("st-avatar-style").value = sub.defaultAvatarStyle;
        if ($("st-mood")) $("st-mood").value = sub.defaultMood;
        syncSegGroup("#st-easi-group", sub.defaultEasi);
        syncSegGroup("#st-challenger-group", sub.group);
        readStressDraftFromForm();
      });
    }

    ["st-title", "st-stage", "st-avatar-style", "st-char-name", "st-char-role", "st-mood", "st-hostility", "st-discount", "st-lowball", "st-distribution", "st-curveball", "st-custom-curveball"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("input", readStressDraftFromForm);
      if (el && el.tagName === "SELECT") el.addEventListener("change", readStressDraftFromForm);
    });

    function renderStressPreview() {
      var res = Engine.computeStressIndex(state.stressDraft);
      if ($("st-stress-score")) $("st-stress-score").textContent = res.score;
      var badge = $("st-difficulty-badge");
      if (badge) {
        badge.textContent = res.tier;
        badge.className = "difficulty-badge " + res.tierClass;
      }

      var ring = $("st-ring-fill");
      if (ring) {
        var circumference = 314;
        ring.style.strokeDashoffset = String(Math.round(circumference * (1 - res.score / 100)));
        ring.style.stroke = res.score >= 82 ? "var(--hv-red)" : (res.score >= 65 ? "var(--hv-amber)" : "var(--hv-accent)");
      }

      var barsEl = $("st-breakdown-bars");
      if (barsEl) {
        barsEl.innerHTML = res.breakdown.map(function (b) {
          return (
            '<div class="sb-row">' +
              '<div class="sb-head"><span>' + escapeHtml(b.label) + '</span><strong>' + b.pct + '%</strong></div>' +
              '<div class="sb-track"><div class="sb-fill" style="width:' + b.pct + '%"></div></div>' +
            '</div>'
          );
        }).join("");
      }
    }

    function buildStressShareUrl(cfg) {
      var token = Engine.encodeStressConfig(cfg);
      var base = global.location ? (global.location.origin + global.location.pathname) : "https://helmsmanvision.github.io/gym-vr/";
      return base + "#stress=" + token;
    }

    function copyTextToClipboard(text) {
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        return global.navigator.clipboard.writeText(text).catch(function () {});
      }
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (_) {}
      ta.remove();
      return Promise.resolve();
    }

    function renderSavedDrills() {
      if ($("st-saved-count")) $("st-saved-count").textContent = state.savedDrills.length + " Saved";
      var listEl = $("st-saved-list");
      if (!listEl) return;
      if (!state.savedDrills.length) {
        listEl.innerHTML = '<div class="muted-small" style="margin:4px 0;">No custom stress-test drills saved yet. Configure parameters on the left and click <strong>Save Custom Drill</strong>.</div>';
        return;
      }
      listEl.innerHTML = state.savedDrills.map(function (d, idx) {
        var st = Engine.computeStressIndex(d);
        var sub = Engine.CHALLENGER_SUB_ARCHETYPES[d.subArchetype] || Engine.CHALLENGER_SUB_ARCHETYPES.sceptic;
        return (
          '<div class="saved-drill-item">' +
            '<div>' +
              '<strong style="font-size:13px;">' + escapeHtml(d.title) + '</strong>' +
              '<div class="saved-drill-meta">' + escapeHtml(d.stage) + ' · ' + escapeHtml(d.characterName || sub.defaultName) + ' (' + escapeHtml(sub.shortName) + ') · Stress ' + st.score + '/100</div>' +
            '</div>' +
            '<div class="saved-drill-actions">' +
              '<button type="button" class="btn btn-primary btn-xs btn-launch-saved" data-idx="' + idx + '">Launch</button>' +
              '<button type="button" class="btn btn-ghost btn-xs btn-copy-saved" data-idx="' + idx + '">Link</button>' +
              '<button type="button" class="btn btn-ghost btn-xs btn-del-saved" data-idx="' + idx + '" aria-label="Delete saved drill">✕</button>' +
            '</div>' +
          '</div>'
        );
      }).join("");

      listEl.querySelectorAll(".btn-launch-saved").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          var item = state.savedDrills[Number(e.currentTarget.getAttribute("data-idx"))];
          if (item) startScenario(Object.assign({ dealBand: "£1.5M–£2.5M", autoShockOnStart: true }, item), true);
        });
      });

      listEl.querySelectorAll(".btn-copy-saved").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          var item = state.savedDrills[Number(e.currentTarget.getAttribute("data-idx"))];
          if (!item) return;
          var url = buildStressShareUrl(item);
          copyTextToClipboard(url);
          showToast("Copied shareable stress-test link!");
        });
      });

      listEl.querySelectorAll(".btn-del-saved").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          var idx = Number(e.currentTarget.getAttribute("data-idx"));
          state.savedDrills.splice(idx, 1);
          saveJson(STORAGE_KEYS.savedDrills, state.savedDrills);
          renderSavedDrills();
        });
      });
    }

    if ($("btn-st-preset-extreme")) {
      $("btn-st-preset-extreme").addEventListener("click", function () {
        applyStressDraftToForm({
          title: "Black Swan Board Escalation · 30s Clock",
          stage: "Negotiate to Win",
          buyerEasi: "red",
          challenger: "blocker",
          subArchetype: "blocker",
          characterName: "Klaus Becker",
          characterRole: "Director of Procurement",
          avatarStyle: "boardroom_chair",
          characterMood: "defensive",
          reactionProfile: {
            intensity: "walkout",
            triggers: {
              discount_offer: "walkout_warn",
              weak_roi: "walkout_warn",
              empathetic_reframe: "cautious_nod",
              challenger_insight: "defensive_test",
              technical_bluff: "walkout_warn"
            }
          },
          reactionIntensity: "walkout",
          incidentId: "black_swan_freight",
          hostility: 10,
          discountPressure: 35,
          competitorLowball: 30,
          timerSeconds: 30,
          distribution: "kappa",
          curveballId: "black_swan_freight",
          customCurveballText: ""
        });
        showToast("Loaded Extreme Black Swan preset (Walk-Out Risk active).");
      });
    }

    if ($("btn-st-launch")) {
      $("btn-st-launch").addEventListener("click", function () {
        readStressDraftFromForm();
        var cfg = Object.assign({ dealBand: "£1.5M–£2.5M", autoShockOnStart: true }, JSON.parse(JSON.stringify(state.stressDraft)));
        startScenario(cfg, true);
        showToast("Stress-Test launched in 3D/VR Arena!");
      });
    }

    if ($("btn-st-save")) {
      $("btn-st-save").addEventListener("click", function () {
        readStressDraftFromForm();
        state.savedDrills.unshift(JSON.parse(JSON.stringify(state.stressDraft)));
        state.savedDrills = state.savedDrills.slice(0, 12);
        saveJson(STORAGE_KEYS.savedDrills, state.savedDrills);
        renderSavedDrills();
        showToast("Saved custom stress-test drill to library.");
      });
    }

    if ($("btn-st-share")) {
      $("btn-st-share").addEventListener("click", function () {
        readStressDraftFromForm();
        var url = buildStressShareUrl(state.stressDraft);
        copyTextToClipboard(url);
        var fb = $("st-share-feedback");
        if (fb) {
          fb.innerHTML = "<strong>✓ Shareable Stress-Test Link Copied!</strong> Anyone opening this link auto-loads this exact Character, Mood, Reaction Profile &amp; Incident:<br><code>" + escapeHtml(url) + "</code>";
          fb.classList.remove("is-hidden");
        }
        showToast("Shareable #stress= link copied to clipboard!");
      });
    }

    /* ------------------------------------------------------------------------
     * TAB 4: CRM DEAL -> ANONYMOUS CASE REPLICATOR + ON-DEVICE SCRUBBER
     * ------------------------------------------------------------------------ */
    function renderCrmCases() {
      var grid = $("crm-cases-grid");
      if (!grid) return;
      var allCases = Engine.CRM_CASES.concat(state.customCases);
      grid.innerHTML = allCases.map(function (c) {
        var st = Engine.computeStressIndex(c);
        var sub = Engine.CHALLENGER_SUB_ARCHETYPES[c.subArchetype] || Engine.CHALLENGER_SUB_ARCHETYPES.sceptic;
        return (
          '<article class="crm-case-card">' +
            '<div>' +
              '<div class="crm-case-head">' +
                '<h3 style="margin:0;font-size:15px;">' + escapeHtml(c.title) + '</h3>' +
                '<span class="crm-band">' + escapeHtml(c.dealBand) + '</span>' +
              '</div>' +
              '<div style="margin:7px 0;"><span class="crm-signal-pill">' + escapeHtml(c.signal) + '</span></div>' +
              '<p class="crm-case-desc">' + escapeHtml(c.summary) + '</p>' +
            '</div>' +
            '<div>' +
              '<div class="crm-tags" style="margin-bottom:10px;">' +
                '<span class="pill">' + escapeHtml(c.stage) + '</span>' +
                '<span class="pill">' + cap(c.buyerEasi) + ' / ' + escapeHtml(sub.shortName) + '</span>' +
                '<span class="pill">' + cap(c.distribution) + '</span>' +
                '<span class="pill">Stress ' + st.score + '</span>' +
              '</div>' +
              '<button type="button" class="btn btn-primary btn-sm btn-train-crm" data-case-id="' + escapeHtml(c.id) + '" style="width:100%;">Train This Deal Case →</button>' +
            '</div>' +
          '</article>'
        );
      }).join("");

      grid.querySelectorAll(".btn-train-crm").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          var cid = e.currentTarget.getAttribute("data-case-id");
          var found = allCases.find(function (x) { return x.id === cid; });
          if (!found) return;
          startScenario(found, true);
          showToast("Loaded anonymised CRM case: " + found.title);
        });
      });
    }

    function runCrmScrubber() {
      var input = $("crm-csv-input");
      if (!input || !input.value.trim()) {
        showToast("Paste a CRM CSV row or load the synthetic sample first.");
        return;
      }
      var res = Engine.scrubCrmRow(input.value);
      if (!res) return;
      state.lastScrubbedResult = res;

      var resultWrap = $("crm-scrub-result");
      if (resultWrap) resultWrap.classList.remove("is-hidden");

      var redList = $("crm-redacted-list");
      if (redList) {
        if (res.scrubbedItems.length) {
          redList.innerHTML = res.scrubbedItems.map(function (it) {
            return '<li><strong>' + escapeHtml(it.type) + ':</strong> <span class="scrub-old">' + escapeHtml(it.original) + '</span> → <span class="scrub-new">' + escapeHtml(it.replacement) + '</span></li>';
          }).join("");
        } else {
          redList.innerHTML = '<li><span class="scrub-new">✓ Zero personal identifiers detected</span> — row safely bucketed.</li>';
        }
      }

      var prevEl = $("crm-anonymized-preview");
      if (prevEl) {
        var ac = res.anonymizedCase;
        var sub = Engine.CHALLENGER_SUB_ARCHETYPES[ac.subArchetype] || Engine.CHALLENGER_SUB_ARCHETYPES.sceptic;
        prevEl.innerHTML =
          '<div style="font-weight:800;font-size:14px;margin-top:6px;">' + escapeHtml(ac.title) + ' <span class="crm-band">(' + escapeHtml(ac.dealBand) + ')</span></div>' +
          '<div style="margin:6px 0;"><span class="crm-signal-pill">' + escapeHtml(ac.signal) + '</span></div>' +
          '<div style="font-size:12px;color:var(--hv-text-secondary);">Stage: <strong>' + escapeHtml(ac.stage) + '</strong> · Buyer: <strong>' + cap(ac.buyerEasi) + ' / ' + escapeHtml(sub.name) + '</strong> · Outlier: <strong>' + cap(ac.distribution) + '</strong></div>';
      }

      showToast("Scrubbed " + res.scrubbedItems.length + " PII/value entities 100% locally in browser.");
    }

    if ($("btn-crm-sample")) {
      $("btn-crm-sample").addEventListener("click", function () {
        if ($("crm-csv-input")) {
          $("crm-csv-input").value = "Acme Industrial Holdings Ltd, m.andersson@acme-example.test, Henrik Lindqvist, 2150000, Negotiate to Win, 31, CFO demands 25% discount after P1 outage";
        }
        runCrmScrubber();
      });
    }

    if ($("btn-crm-scrub")) {
      $("btn-crm-scrub").addEventListener("click", runCrmScrubber);
    }

    if ($("btn-crm-train-scrubbed")) {
      $("btn-crm-train-scrubbed").addEventListener("click", function () {
        if (!state.lastScrubbedResult) return;
        startScenario(state.lastScrubbedResult.anonymizedCase, true);
        showToast("Launched scrubbed anonymous CRM case in 3D/VR Arena!");
      });
    }

    if ($("btn-crm-save-scrubbed")) {
      $("btn-crm-save-scrubbed").addEventListener("click", function () {
        if (!state.lastScrubbedResult) return;
        state.customCases.unshift(state.lastScrubbedResult.anonymizedCase);
        state.customCases = state.customCases.slice(0, 6);
        saveJson(STORAGE_KEYS.customCases, state.customCases);
        renderCrmCases();
        showToast("Added anonymised case to your local Case Library.");
      });
    }

    // Drag & Drop CSV File Support on Drop Zone
    var dropZone = $("crm-drop-zone");
    if (dropZone) {
      dropZone.addEventListener("dragover", function (e) {
        e.preventDefault();
        dropZone.classList.add("is-dragover");
      });
      dropZone.addEventListener("dragleave", function () {
        dropZone.classList.remove("is-dragover");
      });
      dropZone.addEventListener("drop", function (e) {
        e.preventDefault();
        dropZone.classList.remove("is-dragover");
        var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          if ($("crm-csv-input")) $("crm-csv-input").value = String(reader.result || "").slice(0, 2000);
          runCrmScrubber();
        };
        reader.readAsText(file);
      });
    }

    /* ------------------------------------------------------------------------
     * MENTOR SHADOW COMPANION WINDOW (?mode=mentor) & TWO-WAY SYNC HANDLER
     * ------------------------------------------------------------------------ */
    function renderCompanionSnapshot(snap) {
      if (!snap) return;
      if ($("mc-conn-badge")) {
        $("mc-conn-badge").classList.add("is-connected");
        $("mc-conn-badge").textContent = "● Live Connected to Seller Session";
      }
      if ($("mc-scenario-title")) $("mc-scenario-title").textContent = snap.title || "Active Simulation";
      if ($("mc-character-meta")) {
        $("mc-character-meta").textContent = (snap.characterName || "Buyer") + " · " + (snap.characterRole || "") + " (" + (snap.subArchetypeName || "") + " · EASI " + cap(snap.buyerEasi) + ") · " + (snap.stage || "");
      }
      if ($("mc-turn")) $("mc-turn").textContent = snap.completed ? "Done (4/4)" : (snap.turn + " / " + snap.maxTurns);
      if ($("mc-trust")) $("mc-trust").textContent = snap.trust + "%";
      if ($("mc-tension")) $("mc-tension").textContent = snap.tension + "%";
      if ($("mc-stress")) $("mc-stress").textContent = snap.stressIndex + "/100";
      if ($("mc-mood")) $("mc-mood").textContent = snap.moodLabel || cap(snap.currentMood);

      var m = snap.metrics || {};
      if ($("mc-emp")) $("mc-emp").textContent = (m.empathy || 62) + "";
      if ($("mc-lst")) $("mc-lst").textContent = (m.listening || 60) + "";
      if ($("mc-val")) $("mc-val").textContent = (m.valueFraming || 62) + "";

      var lvl = Engine.CHAOS_AGENT_LEVELS[snap.chaosMode] || Engine.CHAOS_AGENT_LEVELS.off;
      if ($("mc-agent-badge")) $("mc-agent-badge").textContent = "Surprise Agent: " + lvl.label;

      document.querySelectorAll("#mc-mood-group .mood-btn").forEach(function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-mood") === snap.currentMood);
      });
      document.querySelectorAll("#mc-intensity-group .seg-btn").forEach(function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-val") === snap.reactionIntensity);
      });

      var feed = $("mc-transcript-feed");
      if (feed && snap.transcript) {
        feed.innerHTML = snap.transcript.map(function (msg) {
          var cls = msg.role === "rep" ? "msg-rep" : (msg.role === "shock" ? "msg-shock" : "msg-buyer");
          return (
            '<div class="msg-bubble ' + cls + '">' +
              '<div class="msg-meta"><span class="msg-speaker">' + escapeHtml(msg.speaker) + '</span><span>Turn ' + msg.turn + '</span></div>' +
              '<p class="msg-text">' + escapeHtml(msg.text) + '</p>' +
            '</div>'
          );
        }).join("");
        feed.scrollTop = feed.scrollHeight;
      }

      if ($("mc-intervention-log")) {
        $("mc-intervention-log").innerHTML = renderInterventionListHtml(snap.interventions);
      }

      var bmEl = $("mc-bookmark-list");
      if (bmEl) {
        var bms = snap.bookmarks || [];
        bmEl.innerHTML = bms.length
          ? bms.slice().reverse().map(function (b) {
            return '<div class="debrief-row"><strong>🏷️ ' + escapeHtml(b.tag) + '</strong> <span style="color:var(--hv-text-muted);font-family:var(--hv-font-mono);">(T' + b.turn + ' · ' + escapeHtml(b.timestamp) + ')</span>' + (b.note ? ' — ' + escapeHtml(b.note) : '') + '</div>';
          }).join("")
          : '<div class="muted-small" style="margin:0;">No coaching bookmarks stamped yet.</div>';
      }
    }

    function handleIncomingBusMessage(msg) {
      if (!msg || !msg.type) return;
      if (state.isMentorCompanion) {
        if (msg.senderRole === "mentor") return;
        if (msg.type === "STATE_SNAPSHOT") {
          renderCompanionSnapshot(msg.payload);
        }
        return;
      }

      // Seller Tab receiving commands from Mentor Companion Window
      if (msg.senderRole !== "mentor") return;
      if (!state.mentorConnected) {
        state.mentorConnected = true;
        syncDirectorConsoleUI();
      }
      var p = msg.payload || {};
      if (msg.type === "MENTOR_HELLO" || msg.type === "REQUEST_SYNC") {
        broadcastSellerState();
        showToast("🪟 Mentor Shadow Companion connected live.");
      } else if (msg.type === "MENTOR_WHISPER" && p.text) {
        deliverPrivateWhisper(p.text, "Mentor Companion");
      } else if (msg.type === "MENTOR_MOOD" && p.moodId && state.session) {
        var mood = Engine.setSessionMood(state.session, p.moodId);
        if (mood) {
          Engine.addSessionIntervention(state.session, {
            source: "Human Mentor",
            type: "mood",
            label: "Mood Shift → " + mood.label,
            reason: "Remote Mentor Companion shifted buyer mood (" + mood.cue + ")."
          });
          syncArenaUI();
          showToast("🎭 Mentor shifted buyer mood → " + mood.label);
        }
      } else if (msg.type === "MENTOR_INTENSITY" && p.intensity && state.session) {
        var rp = Object.assign({}, state.session.config.reactionProfile, { intensity: p.intensity });
        Engine.updateSessionCharacter(state.session, { reactionProfile: rp });
        var intObj = Engine.REACTION_INTENSITIES[p.intensity];
        Engine.addSessionIntervention(state.session, {
          source: "Human Mentor",
          type: "intensity",
          label: "Reaction Intensity → " + (intObj ? intObj.label : p.intensity),
          reason: "Remote Mentor Companion updated avatar reaction intensity."
        });
        syncArenaUI();
        showToast("🎚️ Mentor set Reaction Intensity → " + (intObj ? intObj.label : p.intensity));
      } else if (msg.type === "MENTOR_INCIDENT" && p.incidentId) {
        triggerOutsideIncident(p.incidentId, p.customText || "", "Human Mentor");
      } else if (msg.type === "MENTOR_BOOKMARK" && p.tag) {
        stampCoachingBookmark(p.tag, p.note || "", "Human Mentor");
      }
    }

    if (mentorChannel) {
      mentorChannel.onmessage = function (ev) {
        handleIncomingBusMessage(ev.data);
      };
    }
    if (typeof global.addEventListener === "function") {
      global.addEventListener("storage", function (ev) {
        if (ev.key !== STORAGE_KEYS.mentorBus || !ev.newValue) return;
        try { handleIncomingBusMessage(JSON.parse(ev.newValue)); } catch (_) {}
      });
    }

    function initMentorCompanionUI() {
      document.body.classList.add("is-mentor-companion");
      var shell = $("mentor-companion-shell");
      if (shell) shell.hidden = false;

      // Whisper Presets
      var wWrap = $("mc-whisper-presets");
      if (wWrap) {
        wWrap.innerHTML = Engine.MENTOR_WHISPER_PRESETS.map(function (w) {
          return '<button type="button" class="whisper-chip" data-whisper="' + escapeHtml(w.text) + '">🎧 ' + escapeHtml(w.text) + '</button>';
        }).join("");
        wWrap.querySelectorAll(".whisper-chip").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            var txt = e.currentTarget.getAttribute("data-whisper");
            sendMentorBusMessage("MENTOR_WHISPER", { text: txt });
            showToast("Sent private whisper → \"" + txt + "\"");
          });
        });
      }

      if ($("mc-whisper-form")) {
        $("mc-whisper-form").addEventListener("submit", function (e) {
          e.preventDefault();
          var inp = $("mc-whisper-input");
          if (!inp || !inp.value.trim()) return;
          var txt = inp.value.trim();
          inp.value = "";
          sendMentorBusMessage("MENTOR_WHISPER", { text: txt });
          showToast("Sent private ear-piece whisper to seller!");
        });
      }

      // Mood & Intensity Remote Controls
      document.querySelectorAll("#mc-mood-group .mood-btn").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          var mid = e.currentTarget.getAttribute("data-mood");
          sendMentorBusMessage("MENTOR_MOOD", { moodId: mid });
          showToast("Sent remote mood shift → " + cap(mid));
        });
      });

      document.querySelectorAll("#mc-intensity-group .seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          var val = e.currentTarget.getAttribute("data-val");
          sendMentorBusMessage("MENTOR_INTENSITY", { intensity: val });
          showToast("Sent remote Reaction Intensity → " + val);
        });
      });

      // Outside Incident Remote Controls
      var mcIncWrap = $("mc-incident-grid");
      if (mcIncWrap) {
        var keys = ["son_sick", "cfo_budget_cut", "black_swan_freight", "urgent_ceo_call", "p1_outage_alert", "competitor_20_email"];
        mcIncWrap.innerHTML = keys.map(function (ik) {
          var inc = Engine.OUTSIDE_INCIDENTS[ik];
          return '<button type="button" class="incident-btn" data-inc="' + inc.id + '"><span class="incident-btn-title">⚡ ' + escapeHtml(inc.shortLabel) + '</span><span class="incident-btn-cat">' + escapeHtml(inc.category) + '</span></button>';
        }).join("");
        mcIncWrap.querySelectorAll(".incident-btn").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            var id = e.currentTarget.getAttribute("data-inc");
            sendMentorBusMessage("MENTOR_INCIDENT", { incidentId: id, customText: "" });
            showToast("Fired remote Outside Incident → " + Engine.OUTSIDE_INCIDENTS[id].label);
          });
        });
      }

      if ($("mc-custom-incident-form")) {
        $("mc-custom-incident-form").addEventListener("submit", function (e) {
          e.preventDefault();
          var inp = $("mc-custom-incident-input");
          if (!inp || !inp.value.trim()) return;
          var txt = inp.value.trim();
          inp.value = "";
          sendMentorBusMessage("MENTOR_INCIDENT", { incidentId: "custom", customText: txt });
          showToast("Fired custom remote disturbance!");
        });
      }

      // Coaching Bookmarks
      var bmWrap = $("mc-bookmark-presets");
      if (bmWrap) {
        bmWrap.innerHTML = Engine.MENTOR_BOOKMARK_PRESETS.map(function (b) {
          return '<button type="button" class="bookmark-chip tone-' + b.tone + '" data-bm="' + escapeHtml(b.id) + '">🏷️ ' + escapeHtml(b.label) + '</button>';
        }).join("");
        bmWrap.querySelectorAll(".bookmark-chip").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            var tagId = e.currentTarget.getAttribute("data-bm");
            state.selectedCompanionBookmark = tagId;
            var noteEl = $("mc-bookmark-note");
            var note = noteEl ? noteEl.value.trim() : "";
            if (noteEl) noteEl.value = "";
            sendMentorBusMessage("MENTOR_BOOKMARK", { tag: tagId, note: note });
            showToast("Stamped remote Coaching Bookmark!");
          });
        });
      }

      if ($("mc-bookmark-form")) {
        $("mc-bookmark-form").addEventListener("submit", function (e) {
          e.preventDefault();
          var noteEl = $("mc-bookmark-note");
          var note = noteEl ? noteEl.value.trim() : "";
          if (!note) return;
          noteEl.value = "";
          sendMentorBusMessage("MENTOR_BOOKMARK", { tag: state.selectedCompanionBookmark || "strong_recovery", note: note });
          showToast("Stamped Coaching Bookmark with note!");
        });
      }

      if ($("mc-btn-ping")) {
        $("mc-btn-ping").addEventListener("click", function () {
          sendMentorBusMessage("REQUEST_SYNC", {});
          showToast("Requested live sync from Seller tab…");
        });
      }

      sendMentorBusMessage("MENTOR_HELLO", {});
      sendMentorBusMessage("REQUEST_SYNC", {});
    }

    /* ------------------------------------------------------------------------
     * INITIAL BOOT: Mentor Companion (?mode=mentor) OR Full Seller Arena
     * ------------------------------------------------------------------------ */
    if (state.isMentorCompanion) {
      initMentorCompanionUI();
      return;
    }

    renderDirectorControlsStatic();
    renderFifaTab();
    applyStressDraftToForm(state.stressDraft);
    renderSavedDrills();
    renderCrmCases();

    var hashStress = Engine.decodeStressConfig(global.location ? global.location.hash : "");
    if (hashStress) {
      applyStressDraftToForm(hashStress);
      startScenario(Object.assign({ autoShockOnStart: true }, hashStress), true);
      showToast("Loaded shared Manager Stress-Test: " + hashStress.title);
    } else {
      startScenario(Engine.CRM_CASES[0], false);
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initApp);
    } else {
      initApp();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
