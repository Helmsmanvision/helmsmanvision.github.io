/* ============================================================================
 * Helmsman Vision — intel-app.js
 * DOM Controller for Active Intelligence Agents Command Center:
 *   - 5-Agent Cybernetic Pipeline Animator + 15s Real-Time Auto-Scan
 *   - Custom Breaking News Event Injector
 *   - Personal "Jazz Channel" Subscription & Noise-vs-Edge Filter
 *   - Live Actionable Intelligence Feed + Forced Binary HITL Workbench
 *   - Self-Learning Calibration Feedback & Persisted HITL Audit Trail
 *   - Dark Maritime / K-Vision Light Theme Switcher
 * ============================================================================ */
(function (global) {
  "use strict";

  var STORAGE_KEYS = {
    theme: "hv_intel_theme_v1",
    state: "hv_intel_state_v1"
  };

  var AUTO_SCAN_SECONDS = 15;
  var GAUGE_ARC_LEN = 270.18;

  var Agents = global.HelmsmanIntelAgents;
  var state = null;
  var isScanning = false;
  var autoScanInterval = null;
  var autoScanRemaining = AUTO_SCAN_SECONDS;
  var activeDraftSignalId = null;

  /* --------------------------------------------------------------------------
   * Helpers
   * -------------------------------------------------------------------------- */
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

  function formatRelativeTime(ts) {
    var diffSec = Math.max(0, Math.floor((Date.now() - Number(ts || Date.now())) / 1000));
    if (diffSec < 45) return "Just now";
    var mins = Math.floor(diffSec / 60);
    if (mins < 60) return mins + "m ago";
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + "h ago";
    return Math.floor(hrs / 24) + "d ago";
  }

  function formatClock(ts) {
    try {
      var d = new Date(Number(ts || Date.now()));
      var hh = String(d.getHours()).padStart(2, "0");
      var mm = String(d.getMinutes()).padStart(2, "0");
      var ss = String(d.getSeconds()).padStart(2, "0");
      return hh + ":" + mm + ":" + ss;
    } catch (_) {
      return "--:--";
    }
  }

  function showToast(message) {
    var stack = $("toast-stack");
    if (!stack) return;
    var el = document.createElement("div");
    el.className = "toast-item";
    el.textContent = message;
    stack.appendChild(el);
    global.setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3600);
  }

  function saveState() {
    try {
      global.localStorage.setItem(STORAGE_KEYS.state, JSON.stringify(state));
    } catch (_) {
      // Ignore quota / private mode storage errors
    }
  }

  function loadState() {
    var defaults = Agents.createDefaultState();
    try {
      var raw = global.localStorage.getItem(STORAGE_KEYS.state);
      if (!raw) return defaults;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.signals)) return defaults;
      return Object.assign(defaults, parsed);
    } catch (_) {
      return defaults;
    }
  }

  /* --------------------------------------------------------------------------
   * Theme Management (Dark Maritime <-> K-Vision Light)
   * -------------------------------------------------------------------------- */
  function applyTheme(theme) {
    var next = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    var label = $("theme-toggle-label");
    if (label) {
      label.textContent = next === "light" ? "K-Vision Light" : "Dark Maritime";
    }
    try {
      global.localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch (_) {}
  }

  function initTheme() {
    var stored = "dark";
    try {
      stored = global.localStorage.getItem(STORAGE_KEYS.theme) || "dark";
    } catch (_) {}
    applyTheme(stored);

    var btn = $("btn-theme-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        var cur = document.documentElement.getAttribute("data-theme") || "dark";
        applyTheme(cur === "dark" ? "light" : "dark");
      });
    }
  }

  /* --------------------------------------------------------------------------
   * Audit & Calibration Logging Helpers
   * -------------------------------------------------------------------------- */
  function pushAuditEntry(action, accountName, detail) {
    state.auditLog.unshift({
      id: "aud-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      timestamp: Date.now(),
      action: action,
      account: accountName,
      detail: detail
    });
    if (state.auditLog.length > 40) state.auditLog = state.auditLog.slice(0, 40);
  }

  function pushCalibrationEntry(type, text) {
    state.calibrationLog.unshift({
      id: "cal-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      timestamp: Date.now(),
      type: type,
      text: text
    });
    if (state.calibrationLog.length > 30) state.calibrationLog = state.calibrationLog.slice(0, 30);
  }

  /* --------------------------------------------------------------------------
   * 5-Agent Cybernetic Pipeline Animation Engine
   * -------------------------------------------------------------------------- */
  function setAgentNodeState(stepNum, mode, statusText) {
    var node = $("agent-node-" + stepNum);
    var status = $("agent-status-" + stepNum);
    if (!node || !status) return;
    node.classList.remove("is-running", "is-done");
    if (mode === "running") node.classList.add("is-running");
    if (mode === "done") node.classList.add("is-done");
    status.textContent = statusText;
  }

  function resetAgentNodes() {
    for (var i = 1; i <= 5; i++) {
      setAgentNodeState(i, "idle", "Standby");
    }
  }

  function setPipelineActivity(text) {
    var el = $("pipeline-activity-line");
    if (el) el.textContent = text;
  }

  function runFiveAgentPipeline(options) {
    if (isScanning) return;
    isScanning = true;

    var btn = $("btn-run-scan");
    var btnLabel = $("btn-run-scan-label");
    var pulseDot = $("fleet-pulse-dot");
    if (btn) btn.disabled = true;
    if (btnLabel) btnLabel.textContent = "Agents Scanning...";
    if (pulseDot) pulseDot.classList.add("is-scanning");

    resetAgentNodes();

    var customEvent = options && options.customEvent;
    var generatedSignal = null;
    var noiseDelta = 0;
    var blockedSample = "";

    if (customEvent) {
      generatedSignal = Agents.processBreakingNewsEvent(customEvent);
      noiseDelta = 3;
      blockedSample = "3 uncorroborated social echoes filtered";
    } else {
      var pulled = Agents.pullNextStreamSignal(state.streamCursor);
      generatedSignal = pulled.signal;
      state.streamCursor = pulled.nextCursor;
      noiseDelta = pulled.noiseBlockedIncrement;
      blockedSample = pulled.blockedSample;
    }

    var acct = Agents.getAccountById(generatedSignal.accountId);
    var catMeta = Agents.CATEGORIES[generatedSignal.category] || Agents.CATEGORIES.pain;

    var steps = [
      {
        step: 1,
        runningText: "Scanning",
        doneText: "Ingested",
        msg: customEvent
          ? "Agent 01 · News Scanner ingested live breaking event: \"" + generatedSignal.headline.slice(0, 62) + "\""
          : "Agent 01 · News & RSS Scanner polled Reuters, FX, EU Legal & Internal Bus (" + (noiseDelta + 1) + " raw items)"
      },
      {
        step: 2,
        runningText: "Matching",
        doneText: "Matched",
        msg: "Agent 02 · Account Matcher linked signal → " + acct.name + " (" + acct.dealBand + " · " + acct.stage + ")"
      },
      {
        step: 3,
        runningText: "Validating",
        doneText: "2nd-Pass ✓",
        msg: "Agent 03 · Jazz Channel Gate blocked " + noiseDelta + " noisy items (" + blockedSample + ") · Verified " + generatedSignal.validationScore + "%"
      },
      {
        step: 4,
        runningText: "Scoring",
        doneText: catMeta.shortLabel,
        msg: "Agent 04 · Pain/Gain & Black Swan Brain classified [" + catMeta.label + "] · Base Edge " + generatedSignal.baseEdge + "/100"
      },
      {
        step: 5,
        runningText: "Drafting",
        doneText: "HITL Ready",
        msg: "Agent 05 · Peer Suggestor attached " + generatedSignal.peerSuggestor.performer + " angle + HITL outreach draft + VR Curveball link"
      }
    ];

    var idx = 0;

    function executeStep() {
      if (idx > 0) {
        setAgentNodeState(steps[idx - 1].step, "done", steps[idx - 1].doneText);
      }
      if (idx >= steps.length) {
        // Clear previous isNew flags so only newest pulses
        for (var s = 0; s < state.signals.length; s++) {
          state.signals[s].isNew = false;
        }
        state.signals.unshift(generatedSignal);
        state.noiseBlockedCount = Number(state.noiseBlockedCount || 44) + noiseDelta;

        if (customEvent) {
          pushAuditEntry("CUSTOM EVENT INJECTED", acct.name, "Processed \"" + generatedSignal.headline.slice(0, 68) + "\" → " + catMeta.label);
        }

        // Ensure channel is visible if user injected a custom event so they see it immediately
        if (customEvent && state.enabledChannels[generatedSignal.channel] === false) {
          state.enabledChannels[generatedSignal.channel] = true;
        }

        saveState();
        renderAll();

        isScanning = false;
        if (btn) btn.disabled = false;
        if (btnLabel) btnLabel.textContent = "Run Live Agent Scan";
        if (pulseDot) pulseDot.classList.remove("is-scanning");

        showToast("⚡ New " + catMeta.shortLabel + " signal matched to " + acct.name);
        return;
      }

      var cur = steps[idx];
      setAgentNodeState(cur.step, "running", cur.runningText);
      setPipelineActivity(cur.msg);
      idx++;
      global.setTimeout(executeStep, 310);
    }

    executeStep();
  }

  /* --------------------------------------------------------------------------
   * Real-Time Auto-Scan (15s Interval)
   * -------------------------------------------------------------------------- */
  function stopAutoScan() {
    if (autoScanInterval) {
      global.clearInterval(autoScanInterval);
      autoScanInterval = null;
    }
    var badge = $("autoscan-countdown");
    if (badge) badge.classList.add("is-hidden");
  }

  function startAutoScan() {
    stopAutoScan();
    autoScanRemaining = AUTO_SCAN_SECONDS;
    var badge = $("autoscan-countdown");
    if (badge) {
      badge.classList.remove("is-hidden");
      badge.textContent = autoScanRemaining + "s";
    }
    showToast("Real-Time Auto-Scan enabled — polling every 15s");

    autoScanInterval = global.setInterval(function () {
      if (isScanning) return;
      autoScanRemaining--;
      if (autoScanRemaining <= 0) {
        autoScanRemaining = AUTO_SCAN_SECONDS;
        runFiveAgentPipeline();
      }
      if (badge) badge.textContent = autoScanRemaining + "s";
    }, 1000);
  }

  /* --------------------------------------------------------------------------
   * Render: Left Panel (Personal Jazz Channel)
   * -------------------------------------------------------------------------- */
  function renderLeftPanel(evalResult) {
    // Role pills
    var roleBtns = document.querySelectorAll("#role-selector .role-pill");
    for (var i = 0; i < roleBtns.length; i++) {
      var r = roleBtns[i].getAttribute("data-role");
      var active = r === state.role;
      roleBtns[i].classList.toggle("is-active", active);
      roleBtns[i].setAttribute("aria-checked", active ? "true" : "false");
    }
    var roleMeta = Agents.ROLE_LENSES[state.role] || Agents.ROLE_LENSES.cso_cro;
    var roleHint = $("role-hint-text");
    if (roleHint) roleHint.textContent = roleMeta.subtitle;

    // Edge threshold slider & summary
    var slider = $("edge-threshold-slider");
    var thresholdVal = $("edge-threshold-val");
    if (slider) slider.value = String(state.edgeThreshold);
    if (thresholdVal) thresholdVal.textContent = state.edgeThreshold + " / 100";

    var delCount = $("jazz-delivered-count");
    var blkCount = $("jazz-blocked-count");
    var noiseBar = $("jazz-noise-bar");
    if (delCount) delCount.textContent = String(evalResult.counts.totalDelivered);
    if (blkCount) blkCount.textContent = String(evalResult.counts.noiseBlockedTotal);
    if (noiseBar) noiseBar.style.width = evalResult.counts.filterEfficiencyPct + "%";

    // Channel toggles with self-learned weights
    var chList = $("channel-list");
    if (chList) {
      var html = "";
      for (var c = 0; c < Agents.CHANNELS.length; c++) {
        var ch = Agents.CHANNELS[c];
        var enabled = state.enabledChannels[ch.id] !== false;
        var wt = Number((state.channelWeights && state.channelWeights[ch.id]) || 1.0);
        var wtClass = wt > 1.04 ? "is-boosted" : (wt < 0.96 ? "is-damped" : "");
        html +=
          '<label class="channel-row' + (enabled ? "" : " is-disabled") + '" title="' + escapeHtml(ch.description) + '">' +
            '<span class="channel-row-left">' +
              '<input type="checkbox" class="channel-checkbox" data-channel="' + escapeHtml(ch.id) + '"' + (enabled ? " checked" : "") + ' />' +
              '<span>' +
                '<span class="channel-label">' + escapeHtml(ch.label) + '</span>' +
                '<span class="channel-scope">' + escapeHtml(ch.scope) + '</span>' +
              '</span>' +
            '</span>' +
            '<span class="channel-weight-pill ' + wtClass + '">' + wt.toFixed(2) + 'x</span>' +
          '</label>';
      }
      chList.innerHTML = html;
    }

    // Custom topic chips
    var topicList = $("custom-topic-list");
    if (topicList) {
      var topics = state.customTopics || [];
      if (topics.length === 0) {
        topicList.innerHTML = '<span class="panel-sub">No custom topics subscribed yet.</span>';
      } else {
        var tHtml = "";
        for (var t = 0; t < topics.length; t++) {
          tHtml +=
            '<span class="topic-chip">' +
              escapeHtml(topics[t]) +
              '<button type="button" class="topic-remove-btn" data-remove-topic="' + escapeHtml(topics[t]) + '" aria-label="Remove topic ' + escapeHtml(topics[t]) + '">×</button>' +
            '</span>';
        }
        topicList.innerHTML = tHtml;
      }
    }
  }

  /* --------------------------------------------------------------------------
   * Render: Center Panel (Live Actionable Intelligence Feed)
   * -------------------------------------------------------------------------- */
  function renderCenterFeed(evalResult) {
    var delivered = evalResult.delivered;

    // Category pill counts
    var catCounts = { all: delivered.length, pain: 0, gain: 0, champion: 0, black_swan: 0, good_story: 0 };
    for (var i = 0; i < delivered.length; i++) {
      var cat = delivered[i].category;
      if (catCounts[cat] != null) catCounts[cat]++;
    }

    var catKeys = Object.keys(catCounts);
    for (var k = 0; k < catKeys.length; k++) {
      var key = catKeys[k];
      var countEl = $("cat-count-" + key);
      if (countEl) countEl.textContent = String(catCounts[key]);
    }

    // Active category tab state
    var catBtns = document.querySelectorAll("#category-filters .cat-pill");
    for (var b = 0; b < catBtns.length; b++) {
      var isAct = catBtns[b].getAttribute("data-category") === state.activeCategory;
      catBtns[b].classList.toggle("is-active", isAct);
      catBtns[b].setAttribute("aria-selected", isAct ? "true" : "false");
    }

    // Dismissed counter chip
    var disChip = $("dismissed-counter-chip");
    var disText = $("dismissed-counter-text");
    if (disChip && disText) {
      if (evalResult.counts.dismissedCount > 0) {
        disChip.classList.remove("is-hidden");
        disText.textContent = evalResult.counts.dismissedCount + " dismissed";
      } else {
        disChip.classList.add("is-hidden");
      }
    }

    // Filter displayed cards by active category
    var visible = delivered.filter(function (sig) {
      return state.activeCategory === "all" || sig.category === state.activeCategory;
    });

    var feedEl = $("signal-feed-list");
    if (!feedEl) return;

    if (visible.length === 0) {
      feedEl.innerHTML =
        '<div class="empty-feed-card">' +
          '<h3>Jazz Channel Filtered All Items Here</h3>' +
          '<p>No signals currently exceed your <strong>' + state.edgeThreshold + '/100</strong> Min Edge Threshold in this category. Lower the Jazz Channel slider, enable more channels, or click <strong>⚡ Run Live Agent Scan</strong>.</p>' +
        '</div>';
      return;
    }

    var cardsHtml = "";
    for (var v = 0; v < visible.length; v++) {
      var sig = visible[v];
      var catMeta = Agents.CATEGORIES[sig.category] || Agents.CATEGORIES.pain;
      var acct = sig.account;
      var isApproved = !!state.approvedIds[sig.id];
      var fbGiven = state.feedbackGiven[sig.id] || "";
      var valLabel = sig.validationPass >= 2
        ? "Enriched 2nd-Pass ✓ " + sig.validationScore + "%"
        : "Validated ✓ " + sig.validationScore + "%";

      var topicBadgesHtml = "";
      if (sig.matchedTopics && sig.matchedTopics.length > 0) {
        topicBadgesHtml = '<div class="matched-topic-badges">';
        for (var m = 0; m < sig.matchedTopics.length; m++) {
          topicBadgesHtml += '<span class="matched-topic-badge">★ ' + escapeHtml(sig.matchedTopics[m]) + '</span>';
        }
        topicBadgesHtml += '</div>';
      }

      cardsHtml +=
        '<article class="signal-card cat-' + escapeHtml(sig.category) + (sig.isNew ? " is-new-signal" : "") + '" data-signal-id="' + escapeHtml(sig.id) + '">' +
          '<div class="signal-meta-row">' +
            '<div class="signal-badges-left">' +
              (sig.isNew ? '<span class="new-live-pill">NEW LIVE</span>' : '') +
              '<span class="cat-badge cat-badge-' + escapeHtml(sig.category) + '">' + escapeHtml(catMeta.label) + '</span>' +
              '<span class="edge-pill">Edge ' + sig.effectiveEdge + '/100</span>' +
              '<span class="validation-pill" title="' + escapeHtml(sig.validationDetail) + '">' + escapeHtml(valLabel) + '</span>' +
              (isApproved ? '<span class="approved-pill">HITL Approved ✓</span>' : '') +
            '</div>' +
            '<div class="signal-source-meta">' +
              '<span>' + escapeHtml(sig.source) + '</span>' +
              '<span>·</span>' +
              '<span>' + escapeHtml(formatRelativeTime(sig.createdAt)) + '</span>' +
            '</div>' +
          '</div>' +

          '<h3 class="signal-headline">' + escapeHtml(sig.headline) + '</h3>' +

          '<div class="matched-account-strip">' +
            '<div class="account-match-main">' +
              '<span class="account-match-label">CRM Match</span>' +
              '<strong>' + escapeHtml(acct.name) + '</strong>' +
              '<span>·</span>' +
              '<span>' + escapeHtml(acct.dealBand) + '</span>' +
              '<span>·</span>' +
              '<span class="account-stage-tag">' + escapeHtml(acct.stage) + '</span>' +
              '<span>·</span>' +
              '<span>' + escapeHtml(acct.championRole) + '</span>' +
            '</div>' +
            topicBadgesHtml +
          '</div>' +

          '<div class="why-matters-box">' +
            '<strong>Why This Matters Now:</strong> ' + escapeHtml(sig.whyNow) +
            '<div class="validation-detail-note"><em>Cybernetic Verification:</em> ' + escapeHtml(sig.validationDetail) + '</div>' +
          '</div>' +

          '<div class="peer-suggestor-box">' +
            '<div class="peer-suggestor-header">' +
              '<span class="peer-kicker">Peer Suggestor · Try This (' + escapeHtml(sig.peerSuggestor.performer) + ')</span>' +
              '<span class="peer-proof">' + escapeHtml(sig.peerSuggestor.proof) + '</span>' +
            '</div>' +
            '<p class="peer-angle">' + escapeHtml(sig.peerSuggestor.angle) + '</p>' +
          '</div>' +

          '<div class="signal-actions-row">' +
            '<div class="hitl-binary-group">' +
              '<button type="button" class="btn-primary" data-action="open-draft" data-id="' + escapeHtml(sig.id) + '">' +
                (isApproved ? '✎ Review Approved Draft' : '✓ Approve &amp; Edit Outreach Draft') +
              '</button>' +
              '<button type="button" class="btn-secondary-sm" data-action="dismiss" data-id="' + escapeHtml(sig.id) + '">Dismiss</button>' +
            '</div>' +
            '<a href="' + escapeHtml(sig.vrUrl) + '" target="_blank" rel="noopener" class="btn-vr-outline" data-action="vr-rehearse" data-id="' + escapeHtml(sig.id) + '">' +
              '🎮 Rehearse in VR Skills Gym →' +
            '</a>' +
          '</div>' +

          '<div class="feedback-bar">' +
            '<span class="feedback-label">Self-Learning Agent Calibration:</span>' +
            '<div class="feedback-buttons">' +
              '<button type="button" class="fb-btn' + (fbGiven === "spot_on" ? " is-selected" : "") + '" data-feedback="spot_on" data-id="' + escapeHtml(sig.id) + '">✓ Spot-On Edge</button>' +
              '<button type="button" class="fb-btn' + (fbGiven === "too_noisy" ? " is-selected" : "") + '" data-feedback="too_noisy" data-id="' + escapeHtml(sig.id) + '">🔇 Too Noisy</button>' +
              '<button type="button" class="fb-btn' + (fbGiven === "validate_deeper" ? " is-selected" : "") + '" data-feedback="validate_deeper" data-id="' + escapeHtml(sig.id) + '">🔍 Validate Deeper</button>' +
            '</div>' +
          '</div>' +
        '</article>';
    }

    feedEl.innerHTML = cardsHtml;
  }

  /* --------------------------------------------------------------------------
   * Render: Right Panel (Telemetry, Black Swan Radar, Logs)
   * -------------------------------------------------------------------------- */
  function renderRightPanel(evalResult) {
    var counts = evalResult.counts;
    var topSwan = evalResult.topBlackSwan;

    // 1. "Has The World Changed?" Black Swan Radar
    var bsCard = $("black-swan-card");
    var bsBadge = $("blackswan-status-badge");
    var bsCountMeta = $("blackswan-count-meta");
    var bsHeadline = $("blackswan-top-headline");
    var bsExposure = $("blackswan-exposure-val");
    var bsVrBtn = $("btn-blackswan-vr");

    if (bsCard && bsBadge && bsCountMeta && bsHeadline && bsExposure && bsVrBtn) {
      if (topSwan) {
        bsCard.classList.remove("is-stable");
        bsBadge.className = "kicker-badge kicker-alert";
        bsBadge.textContent = "BLACK SWAN ALERT";
        bsCountMeta.textContent = counts.blackSwanCount + (counts.blackSwanCount === 1 ? " Active Shock" : " Active Shocks");
        bsHeadline.textContent = topSwan.headline;
        bsExposure.textContent = "£" + counts.blackSwanExposureMid.toFixed(1) + "M pipeline exposed";
        bsVrBtn.href = topSwan.vrUrl;
      } else {
        bsCard.classList.add("is-stable");
        bsBadge.className = "kicker-badge kicker-stable";
        bsBadge.textContent = "HORIZON STABLE";
        bsCountMeta.textContent = "0 Active Shocks";
        bsHeadline.textContent = "No unmitigated Black Swan macro shocks above your Jazz Channel threshold. Agents continue 24/7 macro surveillance.";
        bsExposure.textContent = "£0.0M acute shock";
        bsVrBtn.href = "../gym-vr/";
      }
    }

    // 2. Pain vs. Gain Split Meter
    var ratioChip = $("pain-gain-ratio-chip");
    var painPctEl = $("pain-pct-val");
    var gainPctEl = $("gain-pct-val");
    var painBar = $("pain-bar-fill");
    var gainBar = $("gain-bar-fill");
    var guidance = $("pain-gain-guidance");

    if (ratioChip) ratioChip.textContent = counts.painPct + "% Pain / " + counts.gainPct + "% Gain";
    if (painPctEl) painPctEl.textContent = counts.painPct + "%";
    if (gainPctEl) gainPctEl.textContent = counts.gainPct + "%";
    if (painBar) painBar.style.width = counts.painPct + "%";
    if (gainBar) gainBar.style.width = counts.gainPct + "%";
    if (guidance) {
      if (counts.painPct >= 55) {
        guidance.textContent = "Buyer environment skews Pain-driven (" + counts.painPct + "%) — lead with 90-day self-funding payback, EBITDA protection, and operational risk defense.";
      } else if (counts.gainPct >= 55) {
        guidance.textContent = "Buyer environment skews Gain-driven (" + counts.gainPct + "%) — lead with growth acceleration, expansion grants, and executive board KPI upside.";
      } else {
        guidance.textContent = "Balanced Pain & Gain signal mix — pair downside risk defence for Finance with strategic growth upside for executive sponsors.";
      }
    }

    // 3. Noise Blocked vs Edge Delivered SVG Gauge
    var effPct = counts.filterEfficiencyPct;
    var arc = $("efficiency-gauge-arc");
    var gaugePct = $("efficiency-gauge-pct");
    if (arc) {
      var offset = GAUGE_ARC_LEN * (1 - effPct / 100);
      arc.setAttribute("stroke-dashoffset", offset.toFixed(2));
    }
    if (gaugePct) gaugePct.textContent = effPct + "%";

    var elRaw = $("kpi-raw-scanned");
    var elBlk = $("kpi-noise-blocked");
    var elDel = $("kpi-edge-delivered");
    var elEnr = $("enriched-chip");
    if (elRaw) elRaw.textContent = String(counts.rawScannedTotal);
    if (elBlk) elBlk.textContent = String(counts.noiseBlockedTotal);
    if (elDel) elDel.textContent = String(counts.totalDelivered);
    if (elEnr) elEnr.textContent = counts.enrichedCount + " Enriched 2nd-Pass";

    // 4. Self-Learning Calibration Log
    var calList = $("calibration-log");
    var calCount = $("calibration-count-chip");
    if (calCount) calCount.textContent = String(state.calibrationLog.length);
    if (calList) {
      var calHtml = "";
      for (var c = 0; c < Math.min(12, state.calibrationLog.length); c++) {
        var item = state.calibrationLog[c];
        calHtml +=
          '<li class="log-item">' +
            '<div class="log-item-top">' +
              '<span class="log-action-tag">' + escapeHtml(String(item.type || "CAL").toUpperCase()) + '</span>' +
              '<span class="log-time">' + escapeHtml(formatClock(item.timestamp)) + '</span>' +
            '</div>' +
            '<div class="log-body">' + escapeHtml(item.text) + '</div>' +
          '</li>';
      }
      calList.innerHTML = calHtml;
    }

    // 5. HITL Audit Trail
    var audList = $("audit-log");
    if (audList) {
      var audHtml = "";
      for (var a = 0; a < Math.min(15, state.auditLog.length); a++) {
        var entry = state.auditLog[a];
        var actClass = entry.action.indexOf("APPROVED") >= 0
          ? "tag-approved"
          : (entry.action.indexOf("DISMISSED") >= 0 ? "tag-dismissed" : "");
        audHtml +=
          '<li class="log-item">' +
            '<div class="log-item-top">' +
              '<span class="log-action-tag ' + actClass + '">' + escapeHtml(entry.action) + '</span>' +
              '<span class="log-time">' + escapeHtml(formatClock(entry.timestamp)) + '</span>' +
            '</div>' +
            '<div class="log-body"><strong>' + escapeHtml(entry.account) + ':</strong> ' + escapeHtml(entry.detail) + '</div>' +
          '</li>';
      }
      audList.innerHTML = audHtml;
    }
  }

  function renderAll() {
    var evalResult = Agents.evaluateFeed(state.signals, state);
    renderLeftPanel(evalResult);
    renderCenterFeed(evalResult);
    renderRightPanel(evalResult);
  }

  /* --------------------------------------------------------------------------
   * Modals: HITL Draft Workbench, Breaking News Injector, Governance Explainer
   * -------------------------------------------------------------------------- */
  function findSignalById(id) {
    for (var i = 0; i < state.signals.length; i++) {
      if (state.signals[i].id === id) return state.signals[i];
    }
    return null;
  }

  function openDraftModal(signalId) {
    var sig = findSignalById(signalId);
    if (!sig) return;
    activeDraftSignalId = sig.id;

    var acct = Agents.getAccountById(sig.accountId);
    var evalRes = Agents.computeEffectiveEdge(sig, state);
    var vrUrl = Agents.buildVrGymUrl(sig);

    var ctx = $("draft-context-strip");
    if (ctx) {
      ctx.innerHTML =
        '<strong>Target Account:</strong> ' + escapeHtml(acct.name) + ' (' + escapeHtml(acct.dealBand) + ' · ' + escapeHtml(acct.stage) + ') &nbsp;|&nbsp; ' +
        '<strong>Champion:</strong> ' + escapeHtml(acct.championRole) + ' &nbsp;|&nbsp; ' +
        '<strong>Edge Score:</strong> ' + evalRes.score + '/100<br/>' +
        '<strong>Peer Suggestor Angle:</strong> ' + escapeHtml(sig.peerSuggestor.angle);
    }

    var subj = $("draft-subject");
    var body = $("draft-body");
    var opener = $("draft-call-opener");
    var vrLink = $("draft-modal-vr-link");

    if (subj) subj.value = sig.draft.subject;
    if (body) body.value = sig.draft.body;
    if (opener) opener.value = sig.draft.callOpener;
    if (vrLink) vrLink.href = vrUrl;

    var modal = $("draft-modal");
    if (modal) modal.classList.remove("is-hidden");
  }

  function closeAllModals() {
    var ids = ["draft-modal", "injector-modal", "hitl-modal"];
    for (var i = 0; i < ids.length; i++) {
      var m = $(ids[i]);
      if (m) m.classList.add("is-hidden");
    }
    activeDraftSignalId = null;
  }

  function populateInjectorAccounts() {
    var sel = $("inject-account");
    if (!sel) return;
    var html = '<option value="auto">Auto-Match via Agent 02 (AI)</option>';
    for (var i = 0; i < Agents.CRM_ACCOUNTS.length; i++) {
      var a = Agents.CRM_ACCOUNTS[i];
      html += '<option value="' + escapeHtml(a.id) + '">' + escapeHtml(a.name) + ' (' + escapeHtml(a.dealBand) + ')</option>';
    }
    sel.innerHTML = html;
  }

  /* --------------------------------------------------------------------------
   * Event Binding & Initialization
   * -------------------------------------------------------------------------- */
  function bindEvents() {
    // 1. Fleet Strip Controls
    var btnScan = $("btn-run-scan");
    if (btnScan) {
      btnScan.addEventListener("click", function () {
        runFiveAgentPipeline();
      });
    }

    var autoToggle = $("toggle-auto-scan");
    if (autoToggle) {
      autoToggle.addEventListener("change", function () {
        if (autoToggle.checked) startAutoScan();
        else {
          stopAutoScan();
          showToast("Real-Time Auto-Scan paused");
        }
      });
    }

    var btnOpenInjector = $("btn-open-injector");
    if (btnOpenInjector) {
      btnOpenInjector.addEventListener("click", function () {
        var m = $("injector-modal");
        if (m) m.classList.remove("is-hidden");
        var inp = $("inject-headline");
        if (inp) inp.focus();
      });
    }

    // 2. HITL Guardrail Pill
    var btnHitl = $("btn-hitl-pill");
    if (btnHitl) {
      btnHitl.addEventListener("click", function () {
        var m = $("hitl-modal");
        if (m) m.classList.remove("is-hidden");
      });
    }

    // 3. Left Panel: Role Lens
    var roleSelector = $("role-selector");
    if (roleSelector) {
      roleSelector.addEventListener("click", function (e) {
        var btn = e.target.closest(".role-pill");
        if (!btn) return;
        var nextRole = btn.getAttribute("data-role");
        if (Agents.ROLE_LENSES[nextRole]) {
          state.role = nextRole;
          saveState();
          renderAll();
          showToast("Executive Role Lens switched → " + Agents.ROLE_LENSES[nextRole].label);
        }
      });
    }

    // 4. Left Panel: Noise-vs-Edge Slider
    var edgeSlider = $("edge-threshold-slider");
    if (edgeSlider) {
      edgeSlider.addEventListener("input", function () {
        state.edgeThreshold = Number(edgeSlider.value);
        saveState();
        renderAll();
      });
    }

    // 5. Left Panel: Channel Toggles
    var channelList = $("channel-list");
    if (channelList) {
      channelList.addEventListener("change", function (e) {
        var cb = e.target;
        if (!cb || !cb.classList.contains("channel-checkbox")) return;
        var chId = cb.getAttribute("data-channel");
        state.enabledChannels[chId] = !!cb.checked;
        saveState();
        renderAll();
      });
    }

    // 6. Left Panel: Custom Topic Subscription Form + Removal
    var topicForm = $("custom-topic-form");
    if (topicForm) {
      topicForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var input = $("custom-topic-input");
        if (!input) return;
        var val = String(input.value || "").trim();
        if (!val) return;
        var exists = state.customTopics.some(function (t) {
          return t.toLowerCase() === val.toLowerCase();
        });
        if (!exists) {
          state.customTopics.push(val);
          saveState();
          renderAll();
          showToast("Subscribed Jazz Channel topic: \"" + val + "\" (+5 Edge boost)");
        }
        input.value = "";
      });
    }

    var topicList = $("custom-topic-list");
    if (topicList) {
      topicList.addEventListener("click", function (e) {
        var btn = e.target.closest(".topic-remove-btn");
        if (!btn) return;
        var target = btn.getAttribute("data-remove-topic");
        state.customTopics = state.customTopics.filter(function (t) { return t !== target; });
        saveState();
        renderAll();
      });
    }

    var btnResetJazz = $("btn-reset-jazz");
    if (btnResetJazz) {
      btnResetJazz.addEventListener("click", function () {
        var fresh = Agents.createDefaultState();
        state.role = fresh.role;
        state.enabledChannels = fresh.enabledChannels;
        state.channelWeights = fresh.channelWeights;
        state.customTopics = fresh.customTopics;
        state.edgeThreshold = fresh.edgeThreshold;
        saveState();
        renderAll();
        showToast("Jazz Channel filters & channel weights reset to baseline");
      });
    }

    // 7. Center Panel: Category Filters & Restore Dismissed
    var catFilters = $("category-filters");
    if (catFilters) {
      catFilters.addEventListener("click", function (e) {
        var btn = e.target.closest(".cat-pill");
        if (!btn) return;
        state.activeCategory = btn.getAttribute("data-category") || "all";
        saveState();
        renderAll();
      });
    }

    var btnRestoreDismissed = $("btn-restore-dismissed");
    if (btnRestoreDismissed) {
      btnRestoreDismissed.addEventListener("click", function () {
        state.dismissedIds = {};
        saveState();
        renderAll();
        showToast("Dismissed intelligence signals restored");
      });
    }

    // 8. Center Panel: Delegated Signal Card Actions (Approve, Dismiss, VR, Feedback)
    var feedList = $("signal-feed-list");
    if (feedList) {
      feedList.addEventListener("click", function (e) {
        var actionBtn = e.target.closest("[data-action]");
        if (actionBtn) {
          var action = actionBtn.getAttribute("data-action");
          var sigId = actionBtn.getAttribute("data-id");
          var sig = findSignalById(sigId);
          if (!sig) return;
          var acct = Agents.getAccountById(sig.accountId);

          if (action === "open-draft") {
            openDraftModal(sigId);
            return;
          }
          if (action === "dismiss") {
            state.dismissedIds[sigId] = true;
            pushAuditEntry("DISMISSED", acct.name, "Dismissed \"" + sig.headline.slice(0, 60) + "\"");
            saveState();
            renderAll();
            showToast("Signal dismissed & logged to HITL Audit Trail");
            return;
          }
          if (action === "vr-rehearse") {
            pushAuditEntry("VR DRILL LAUNCHED", acct.name, "Opened live Curveball rehearsal in VR Skills Gym");
            saveState();
            renderRightPanel(Agents.evaluateFeed(state.signals, state));
            return;
          }
        }

        var fbBtn = e.target.closest("[data-feedback]");
        if (fbBtn) {
          var fbType = fbBtn.getAttribute("data-feedback");
          var fbSigId = fbBtn.getAttribute("data-id");
          var fbSig = findSignalById(fbSigId);
          if (!fbSig) return;

          var calRes = Agents.applyFeedbackCalibration(state, fbSig, fbType);
          state.channelWeights = calRes.channelWeights;
          state.feedbackGiven[fbSigId] = fbType;

          if (calRes.updatedSignal) {
            for (var s = 0; s < state.signals.length; s++) {
              if (state.signals[s].id === fbSigId) {
                state.signals[s] = calRes.updatedSignal;
                break;
              }
            }
            setPipelineActivity("Agent 03 · Deep 2nd-Pass Validation completed on \"" + fbSig.headline.slice(0, 56) + "\" (" + calRes.updatedSignal.validationScore + "%)");
          }

          pushCalibrationEntry(fbType, calRes.logSummary);
          saveState();
          renderAll();
          showToast("Self-Learning Agent updated: " + calRes.logSummary);
        }
      });
    }

    // 9. Draft Modal Actions
    var btnApproveDraft = $("btn-approve-draft");
    if (btnApproveDraft) {
      btnApproveDraft.addEventListener("click", function () {
        if (!activeDraftSignalId) return;
        var sig = findSignalById(activeDraftSignalId);
        if (!sig) return;
        var acct = Agents.getAccountById(sig.accountId);
        var subjVal = ($("draft-subject") && $("draft-subject").value) || sig.draft.subject;
        var bodyVal = ($("draft-body") && $("draft-body").value) || sig.draft.body;
        var openerVal = ($("draft-call-opener") && $("draft-call-opener").value) || sig.draft.callOpener;

        sig.draft.subject = subjVal;
        sig.draft.body = bodyVal;
        sig.draft.callOpener = openerVal;
        state.approvedIds[sig.id] = true;

        pushAuditEntry("APPROVED DRAFT", acct.name, "Human-approved outreach: \"" + subjVal.slice(0, 62) + "\"");
        saveState();
        closeAllModals();
        renderAll();
        showToast("✓ Outreach approved & logged to HITL Audit Trail (zero auto-send)");
      });
    }

    var btnCopyDraft = $("btn-copy-draft");
    if (btnCopyDraft) {
      btnCopyDraft.addEventListener("click", function () {
        var subj = ($("draft-subject") && $("draft-subject").value) || "";
        var body = ($("draft-body") && $("draft-body").value) || "";
        var opener = ($("draft-call-opener") && $("draft-call-opener").value) || "";
        var pkg = "SUBJECT: " + subj + "\n\nEMAIL BODY:\n" + body + "\n\n30-SECOND CALL OPENER:\n" + opener;

        if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
          global.navigator.clipboard.writeText(pkg).then(function () {
            showToast("Outreach package copied to clipboard");
          }, function () {
            showToast("Copy ready — select text to copy manually");
          });
        } else {
          showToast("Clipboard API unavailable in this context");
        }
      });
    }

    // 10. Breaking News Injector Modal
    var presets = $("injector-presets");
    if (presets) {
      presets.addEventListener("click", function (e) {
        var chip = e.target.closest(".preset-chip");
        if (!chip) return;
        var hl = chip.getAttribute("data-headline") || "";
        var ch = chip.getAttribute("data-channel") || "reuters_global";
        if ($("inject-headline")) $("inject-headline").value = hl;
        if ($("inject-channel")) $("inject-channel").value = ch;
      });
    }

    var injectorForm = $("injector-form");
    if (injectorForm) {
      injectorForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var hl = ($("inject-headline") && $("inject-headline").value || "").trim();
        if (!hl) return;
        var ch = ($("inject-channel") && $("inject-channel").value) || "reuters_global";
        var acctId = ($("inject-account") && $("inject-account").value) || "auto";
        var sourceLabel = Agents.getChannelById(ch).label;

        if ($("inject-headline")) $("inject-headline").value = "";
        closeAllModals();

        // Switch to All Signals so user sees the brand-new signal immediately
        state.activeCategory = "all";
        runFiveAgentPipeline({
          customEvent: {
            headline: hl,
            channel: ch,
            sourceLabel: sourceLabel,
            accountId: acctId
          }
        });
      });
    }

    // 11. Right Panel: Audit Export & Reset
    var btnExportAudit = $("btn-export-audit");
    if (btnExportAudit) {
      btnExportAudit.addEventListener("click", function () {
        var payload = JSON.stringify({
          exportedAt: new Date().toISOString(),
          guardrail: "Zero Autonomous Sends · Human Approved",
          auditTrail: state.auditLog,
          calibrationLog: state.calibrationLog
        }, null, 2);

        if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
          global.navigator.clipboard.writeText(payload).then(function () {
            showToast("HITL Audit Trail JSON copied to clipboard");
          }, function () {
            showToast("Unable to access clipboard");
          });
        } else {
          showToast("Audit Trail contains " + state.auditLog.length + " entries");
        }
      });
    }

    var btnClearAudit = $("btn-clear-audit");
    if (btnClearAudit) {
      btnClearAudit.addEventListener("click", function () {
        var fresh = Agents.createDefaultState();
        state.auditLog = fresh.auditLog;
        state.calibrationLog = fresh.calibrationLog;
        state.approvedIds = {};
        state.feedbackGiven = {};
        saveState();
        renderAll();
        showToast("HITL Audit & Calibration logs reset");
      });
    }

    // 12. Modal Close Handlers (Buttons, Backdrops, Escape Key)
    var closeIds = ["btn-close-draft-modal", "btn-close-injector-modal", "btn-cancel-injector", "btn-close-hitl-modal", "btn-ok-hitl-modal"];
    for (var i = 0; i < closeIds.length; i++) {
      var cBtn = $(closeIds[i]);
      if (cBtn) cBtn.addEventListener("click", closeAllModals);
    }

    var backdropIds = ["draft-modal", "injector-modal", "hitl-modal"];
    for (var b = 0; b < backdropIds.length; b++) {
      (function (el) {
        if (!el) return;
        el.addEventListener("click", function (e) {
          if (e.target === el) closeAllModals();
        });
      })($(backdropIds[b]));
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAllModals();
    });
  }

  function initApp() {
    if (!Agents) return;
    initTheme();
    state = loadState();
    populateInjectorAccounts();
    bindEvents();
    renderAll();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initApp);
    } else {
      initApp();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
