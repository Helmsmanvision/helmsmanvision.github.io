/* ============================================================================
 * Helmsman Vision — Adaptive AI Skills Gym DOM Controller
 * Pure vanilla JS · Zero external dependencies · WCAG AA + Web Speech API
 * ============================================================================ */

(function () {
  'use strict';

  const Engine = window.HelmsmanGymEngine;
  if (!Engine) {
    console.error('HelmsmanGymEngine not loaded.');
    return;
  }

  const THEME_KEY = 'hv_gym_theme';

  /* ==========================================================================
   * APPLICATION STATE
   * ========================================================================== */
  const state = {
    theme: 'dark',
    activeView: 'live', // 'live' | 'replay' | 'history' | 'outlier3d'
    config: {
      dealId: 'acc_12269',
      repColor: 'yellow',
      buyerColor: 'blue',
      archetypeId: 'blocker',
      distKey: 'kappa'
    },
    outlier: null,
    session: null,
    replaySession: null, // session currently inspected in FIFA Replay (active or saved)
    replayTurnIdx: 0,
    replayAutoTimer: null,
    ttsEnabled: false,
    recognition: null,
    isListening: false,
    usedVoiceForDraft: false,
    lab3d: {
      numPoints: 280,
      numOutliers: 18,
      outlierDist: 3.6,
      cloudAlpha: 0.45,
      yaw: 0.64,
      pitch: 0.36,
      zoom: 1.0,
      autoOrbit: true,
      dragging: false,
      dragMoved: false,
      lastX: 0,
      lastY: 0,
      hoveredIdx: -1,
      selectedIdx: 0,
      dataset: null,
      projectedOutliers: [],
      rafId: null,
      lastFrameTs: 0,
      pulsePhase: 0
    },
    estimator: {
      presetKey: 'prob_anomaly',
      sampleSize: '10k_100k',
      taskType: 'classification',
      isLabeled: true,
      fewFeatures: true
    }
  };

  /* ==========================================================================
   * DOM REFERENCES & HELPERS
   * ========================================================================== */
  const $ = function (id) { return document.getElementById(id); };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDelta(val) {
    if (!val) return '0';
    return val > 0 ? '+' + val : String(val);
  }

  function deltaClass(val) {
    if (val > 0) return 'delta-badge delta-pos';
    if (val < 0) return 'delta-badge delta-neg';
    return 'delta-badge delta-neutral';
  }

  function formatTimestamp(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
        ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return 'Recent';
    }
  }

  /* ==========================================================================
   * THEME MANAGEMENT (Helmsman Dark <-> K-Vision Light)
   * ========================================================================== */
  function initTheme() {
    let saved = 'dark';
    try {
      saved = window.localStorage.getItem(THEME_KEY) || 'dark';
    } catch (e) {
      saved = 'dark';
    }
    applyTheme(saved === 'light' ? 'light' : 'dark');
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const label = $('theme-toggle-label');
    if (label) {
      label.textContent = theme === 'dark' ? 'Helmsman Dark' : 'K-Vision Light';
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch (e) {
      // Ignore storage restrictions
    }
    // Re-render SVG & 3D canvas visualizations so theme colors stay crisp
    if (state.outlier) renderOutlierCurve();
    if (state.replaySession && state.replaySession.turnLog.length > 0) {
      renderReplayChart();
    }
    if (state.activeView === 'outlier3d' && state.lab3d.dataset) {
      renderGaussian3DFrame();
    }
  }

  /* ==========================================================================
   * WEB SPEECH API: TEXT-TO-SPEECH (TTS) & SPEECH-TO-TEXT (STT)
   * ========================================================================== */
  function stopSpeaking() {
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        // Ignore
      }
    }
  }

  function speakBuyerText(text, force) {
    if (!force && !state.ttsEnabled) return;
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === 'undefined') {
      setVoiceStatus('Browser speech synthesis is unavailable in this environment.', 'warn');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new window.SpeechSynthesisUtterance(text);
      const profile = Engine.EASI_PROFILES[state.session ? state.session.buyerColor : state.config.buyerColor];
      utter.rate = profile ? profile.tts.rate : 1.0;
      utter.pitch = profile ? profile.tts.pitch : 1.0;
      utter.lang = 'en-US';
      window.speechSynthesis.speak(utter);
    } catch (e) {
      // Graceful fallback
    }
  }

  function setVoiceStatus(msg, tone) {
    const el = $('voice-status-line');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'voice-status-line' + (tone === 'live' ? ' status-live' : (tone === 'warn' ? ' status-warn' : ''));
  }

  function initSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const micBtn = $('btn-mic');
    if (!SpeechRec) {
      if (micBtn) {
        micBtn.title = 'Voice dictation requires Chrome/Edge/Safari Web Speech API (typing works everywhere)';
      }
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.continuous = false;
    rec.interimResults = true;

    rec.onstart = function () {
      state.isListening = true;
      if (micBtn) micBtn.classList.add('listening');
      setVoiceStatus('Listening… speak your Challenger response clearly (click mic again to stop).', 'live');
    };

    rec.onresult = function (event) {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      const input = $('custom-response-input');
      if (input) {
        input.value = transcript.trim();
        state.usedVoiceForDraft = true;
      }
    };

    rec.onerror = function (event) {
      state.isListening = false;
      if (micBtn) micBtn.classList.remove('listening');
      const reason = event && event.error === 'not-allowed'
        ? 'Microphone permission denied — you can type your response or use tactical cards.'
        : 'Voice capture paused (' + (event ? event.error : 'unavailable') + ') — type freely below.';
      setVoiceStatus(reason, 'warn');
    };

    rec.onend = function () {
      state.isListening = false;
      if (micBtn) micBtn.classList.remove('listening');
      const input = $('custom-response-input');
      if (input && input.value.trim()) {
        setVoiceStatus('Voice captured — review or press Send to submit.', '');
      } else {
        setVoiceStatus('', '');
      }
    };

    state.recognition = rec;
  }

  function toggleMicrophone() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec || !state.recognition) {
      setVoiceStatus('Web Speech dictation is not supported in this browser — type your custom response or choose a tactical card.', 'warn');
      const input = $('custom-response-input');
      if (input) input.focus();
      return;
    }
    if (state.isListening) {
      try { state.recognition.stop(); } catch (e) {}
      return;
    }
    stopSpeaking();
    try {
      state.recognition.start();
    } catch (e) {
      setVoiceStatus('Could not start microphone — check browser permissions or type below.', 'warn');
    }
  }

  /* ==========================================================================
   * COMPOSER RENDERING & LIVE SVG PROBABILITY DENSITY CURVE
   * ========================================================================== */
  function populateComposerSelects() {
    const dealSel = $('select-deal');
    dealSel.innerHTML = Engine.DEALS.map(function (d) {
      return '<option value="' + escapeHtml(d.id) + '">' + escapeHtml(d.label) + '</option>';
    }).join('');
    dealSel.value = state.config.dealId;

    const archSel = $('select-archetype');
    archSel.innerHTML = Engine.ARCHETYPES.map(function (a) {
      return '<option value="' + escapeHtml(a.id) + '">' + escapeHtml(a.label) + '</option>';
    }).join('');
    archSel.value = state.config.archetypeId;

    $('select-distribution').value = state.config.distKey;
  }

  function renderComposerMetadata() {
    const deal = Engine.getDeal(state.config.dealId);
    $('deal-meta-strip').innerHTML =
      '<strong>' + escapeHtml(deal.value) + ' · ' + escapeHtml(deal.stage) + '</strong> (' + escapeHtml(deal.closeWindow) + ')<br>' +
      escapeHtml(deal.signalSummary);

    const repProfile = Engine.EASI_PROFILES[state.config.repColor];
    const buyerProfile = Engine.EASI_PROFILES[state.config.buyerColor];

    $('rep-easi-tag').textContent = repProfile.name + ' · ' + repProfile.shortCode;
    $('buyer-easi-tag').textContent = buyerProfile.name + ' · ' + buyerProfile.shortCode;

    $('rep-easi-summary').innerHTML =
      '<strong>Strength:</strong> ' + escapeHtml(repProfile.strengths[0]) + '<br>' +
      '<strong>Watch-out:</strong> ' + escapeHtml(repProfile.watchOuts[0]);

    // Sync active chip states
    syncEasiChips('rep-easi-chips', state.config.repColor);
    syncEasiChips('buyer-easi-chips', state.config.buyerColor);

    renderEasiPairingCard();
  }

  function syncEasiChips(containerId, activeColor) {
    const wrap = $(containerId);
    if (!wrap) return;
    const buttons = wrap.querySelectorAll('.easi-chip');
    for (let i = 0; i < buttons.length; i++) {
      const btn = buttons[i];
      const isMatch = btn.getAttribute('data-color') === activeColor;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-checked', isMatch ? 'true' : 'false');
    }
  }

  function renderOutlierCurve() {
    const svg = $('outlier-svg');
    const o = state.outlier;
    if (!svg || !o || !o.curve) return;

    const W = 320;
    const H = 128;
    const padL = 12;
    const padR = 12;
    const padT = 16;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const curve = o.curve;
    const xSpan = (curve.xMax - curve.xMin) || 1;
    const mapX = function (x) {
      const clamped = Math.min(Math.max(x, curve.xMin), curve.xMax);
      return padL + ((clamped - curve.xMin) / xSpan) * plotW;
    };
    const mapY = function (y) {
      return padT + plotH - (y / (curve.yMax * 1.08)) * plotH;
    };
    const baseY = padT + plotH;

    // Build full curve path + Stress Tail (q75..q95) + Black Swan Tail (q95..xMax)
    const allCoords = curve.points.map(function (pt) {
      return { x: pt.x, sx: mapX(pt.x), sy: mapY(pt.y) };
    });

    const lineD = allCoords.map(function (p, i) {
      return (i === 0 ? 'M' : 'L') + p.sx.toFixed(1) + ',' + p.sy.toFixed(1);
    }).join(' ');

    const areaD = lineD + ' L' + allCoords[allCoords.length - 1].sx.toFixed(1) + ',' + baseY +
      ' L' + allCoords[0].sx.toFixed(1) + ',' + baseY + ' Z';

    function buildTailArea(startVal, endVal) {
      const pts = allCoords.filter(function (p) { return p.x >= startVal && p.x <= endVal; });
      if (pts.length < 2) return '';
      const d = pts.map(function (p, i) {
        return (i === 0 ? 'M' : 'L') + p.sx.toFixed(1) + ',' + p.sy.toFixed(1);
      }).join(' ');
      return d + ' L' + pts[pts.length - 1].sx.toFixed(1) + ',' + baseY +
        ' L' + pts[0].sx.toFixed(1) + ',' + baseY + ' Z';
    }

    const stressArea = buildTailArea(curve.q75, curve.q95);
    const swanArea = buildTailArea(curve.q95, curve.xMax);

    const sampleSx = mapX(o.x);
    const sampleSy = mapY(o.y);
    const q75Sx = mapX(curve.q75);
    const q95Sx = mapX(curve.q95);

    const isLight = state.theme === 'light';
    const strokeMain = isLight ? '#1e5096' : '#40c8e0';
    const fillMain = isLight ? 'rgba(30,80,150,0.13)' : 'rgba(0,184,200,0.16)';
    const fillStress = isLight ? 'rgba(217,119,6,0.22)' : 'rgba(245,158,11,0.26)';
    const fillSwan = isLight ? 'rgba(220,38,38,0.25)' : 'rgba(239,68,68,0.34)';
    const axisColor = isLight ? 'rgba(15,23,42,0.22)' : 'rgba(148,163,184,0.25)';
    const labelColor = isLight ? '#475569' : '#94a3b8';

    const markerColor = o.tier === 'blackswan'
      ? (isLight ? '#dc2626' : '#ef4444')
      : (o.tier === 'stress' ? (isLight ? '#d97706' : '#f59e0b') : strokeMain);

    const clippedRight = o.x > curve.xMax;

    svg.innerHTML = [
      // Horizontal baseline & quantile guides
      '<line x1="' + padL + '" y1="' + baseY + '" x2="' + (W - padR) + '" y2="' + baseY + '" stroke="' + axisColor + '" stroke-width="1"/>',
      '<line x1="' + q75Sx.toFixed(1) + '" y1="' + padT + '" x2="' + q75Sx.toFixed(1) + '" y2="' + baseY + '" stroke="' + axisColor + '" stroke-dasharray="3 3" stroke-width="1"/>',
      '<line x1="' + q95Sx.toFixed(1) + '" y1="' + padT + '" x2="' + q95Sx.toFixed(1) + '" y2="' + baseY + '" stroke="' + (isLight ? 'rgba(220,38,38,0.45)' : 'rgba(239,68,68,0.5)') + '" stroke-dasharray="3 3" stroke-width="1"/>',
      // Filled density regions
      '<path d="' + areaD + '" fill="' + fillMain + '"/>',
      stressArea ? '<path d="' + stressArea + '" fill="' + fillStress + '"/>' : '',
      swanArea ? '<path d="' + swanArea + '" fill="' + fillSwan + '"/>' : '',
      // Curve stroke
      '<path d="' + lineD + '" fill="none" stroke="' + strokeMain + '" stroke-width="2.1" stroke-linejoin="round"/>',
      // Sampled point drop-line & pulsing ring
      '<line x1="' + sampleSx.toFixed(1) + '" y1="' + sampleSy.toFixed(1) + '" x2="' + sampleSx.toFixed(1) + '" y2="' + baseY + '" stroke="' + markerColor + '" stroke-width="1.6" stroke-dasharray="2 2"/>',
      '<circle cx="' + sampleSx.toFixed(1) + '" cy="' + sampleSy.toFixed(1) + '" r="8" fill="' + markerColor + '" opacity="0.22"/>',
      '<circle cx="' + sampleSx.toFixed(1) + '" cy="' + sampleSy.toFixed(1) + '" r="4.2" fill="' + markerColor + '" stroke="' + (isLight ? '#ffffff' : '#001020') + '" stroke-width="1.5"/>',
      // Quantile axis labels
      '<text x="' + padL + '" y="' + (H - 5) + '" fill="' + labelColor + '" font-size="9.5" font-weight="600">Baseline</text>',
      '<text x="' + Math.min(q75Sx, W - 75).toFixed(1) + '" y="' + (H - 5) + '" fill="' + (isLight ? '#b45309' : '#fbbf24') + '" font-size="9.5" font-weight="700" text-anchor="middle">p75</text>',
      '<text x="' + Math.min(q95Sx, W - 24).toFixed(1) + '" y="' + (H - 5) + '" fill="' + (isLight ? '#dc2626' : '#f87171') + '" font-size="9.5" font-weight="800" text-anchor="middle">p95+</text>',
      // Floating sampled badge near top
      '<text x="' + Math.max(40, Math.min(sampleSx, W - 44)).toFixed(1) + '" y="11" fill="' + markerColor + '" font-size="10" font-weight="800" text-anchor="middle">' +
        'p' + o.percentile + (clippedRight ? ' (Tail ▶)' : '') +
      '</text>'
    ].join('');

    // Update numeric readouts & tier badge
    const tierBadge = $('outlier-tier-badge');
    tierBadge.textContent = o.tierLabel;
    tierBadge.className = 'tier-pill tier-' + o.tier;

    $('outlier-stat-x').textContent = 'x = ' + o.x.toFixed(2);
    $('outlier-stat-pct').textContent = 'p' + o.percentile;
    $('outlier-stat-params').textContent = o.paramsLabel;

    $('outlier-shock-preview').innerHTML =
      '<strong>' + escapeHtml(o.shock.title) + '</strong>' +
      escapeHtml(o.shockNarrative);
  }

  /* ==========================================================================
   * RIGHT PANEL: LIVE TELEMETRY & EASI PAIRING CARD
   * ========================================================================== */
  function renderTelemetry() {
    const s = state.session;
    if (!s) return;

    const comp = s.scores.composite;
    const compDelta = s.lastDeltas.composite || 0;

    // SVG Ring progress (r=48 => circumference = 2 * pi * 48 = 301.59)
    const circumference = 301.59;
    const offset = circumference - (comp / 100) * circumference;
    const ringEl = $('ring-progress');
    if (ringEl) {
      ringEl.style.strokeDashoffset = offset.toFixed(1);
      let strokeColor = 'var(--hv-accent)';
      if (comp >= 80) strokeColor = 'var(--hv-green)';
      else if (comp < 52) strokeColor = 'var(--hv-red)';
      else if (comp < 65) strokeColor = 'var(--hv-amber)';
      ringEl.style.stroke = strokeColor;
    }

    $('composite-score-val').textContent = comp;
    const compDeltaEl = $('composite-delta');
    compDeltaEl.textContent = s.turnLog.length === 0 ? 'Init' : formatDelta(compDelta);
    compDeltaEl.className = s.turnLog.length === 0 ? 'delta-badge delta-neutral' : deltaClass(compDelta);

    const grade = Engine.gradeFromScore(comp);
    let tierText = 'Baseline Calibrated';
    let microText = 'Execute Challenger reframes & EASI alignment to lift readiness.';
    if (s.turnLog.length > 0) {
      if (comp >= 82) {
        tierText = 'Grade ' + grade + ' · Executive Challenger';
        microText = 'High commercial tension with disciplined buyer empathy and value protection.';
      } else if (comp >= 68) {
        tierText = 'Grade ' + grade + ' · Solid Commercial Control';
        microText = 'Good foundation — sharpen quantified ROI or stakeholder commitments to break 80+.';
      } else {
        tierText = 'Grade ' + grade + ' · Deal Control at Risk';
        microText = 'Watch for EASI friction traps, premature concessions, or missed discovery.';
      }
    }
    $('composite-tier-label').textContent = tierText;
    $('composite-micro-note').textContent = microText;

    const statusPill = $('telemetry-status-pill');
    statusPill.textContent = s.completed ? 'Complete' : 'Turn ' + s.turn + '/4';
    statusPill.className = s.completed ? 'pill pill-accent' : 'pill pill-green';

    // Update 4 live bars
    const metrics = ['empathy', 'confidence', 'listening', 'valueFraming'];
    for (let i = 0; i < metrics.length; i++) {
      const m = metrics[i];
      const val = s.scores[m];
      const d = s.lastDeltas[m] || 0;
      $('val-' + m).textContent = val;
      $('bar-' + m).style.width = val + '%';
      const dEl = $('delta-' + m);
      dEl.textContent = s.turnLog.length === 0 ? '0' : formatDelta(d);
      dEl.className = s.turnLog.length === 0 ? 'delta-badge delta-neutral' : deltaClass(d);
    }
  }

  function renderEasiPairingCard() {
    const repColor = state.session ? state.session.repColor : state.config.repColor;
    const buyerColor = state.session ? state.session.buyerColor : state.config.buyerColor;
    const pairing = Engine.getEasiPairing(repColor, buyerColor);

    $('pairing-pill').textContent = pairing.rep.name + ' × ' + pairing.buyer.name;
    $('easi-pairing-body').innerHTML = [
      '<div class="easi-block easi-golden">',
      '  <div class="easi-block-title">Golden Pairing Rule</div>',
      '  <div>' + escapeHtml(pairing.cue) + '</div>',
      '</div>',
      '<div class="easi-block">',
      '  <div class="easi-block-title">Your ' + escapeHtml(pairing.rep.name) + ' Strengths</div>',
      '  <ul>' + pairing.rep.strengths.slice(0, 2).map(function (st) { return '<li>' + escapeHtml(st) + '</li>'; }).join('') + '</ul>',
      '</div>',
      '<div class="easi-block">',
      '  <div class="easi-block-title">Growth Watch-Out vs ' + escapeHtml(pairing.buyer.name) + ' Buyer</div>',
      '  <div>' + escapeHtml(pairing.watchOut) + '</div>',
      '</div>'
    ].join('');
  }

  /* ==========================================================================
   * CENTER PANEL: LIVE ROLEPLAY ARENA
   * ========================================================================== */
  function renderLiveArena() {
    const s = state.session;
    if (!s) return;

    const deal = Engine.getDeal(s.dealId);
    const arch = Engine.getArchetype(s.archetypeId);
    const pairing = Engine.getEasiPairing(s.repColor, s.buyerColor);

    // Header badges
    $('composer-turn-pill').textContent = s.completed ? 'Done · 4/4' : 'Turn ' + s.turn + ' / 4';
    $('badge-live-turn').textContent = s.completed ? 'Done' : s.turn + '/4';
    $('badge-replay-state').textContent = s.turnLog.length === 4 ? 'Full Debrief' : (s.turnLog.length + ' turn' + (s.turnLog.length === 1 ? '' : 's'));

    const avatar = $('persona-avatar');
    avatar.textContent = arch.initials;
    avatar.className = 'persona-avatar easi-bg-' + s.buyerColor;

    $('persona-title').textContent = deal.buyerTitleByRole[arch.id];
    const archBadge = $('persona-archetype-badge');
    archBadge.textContent = arch.shortName;
    archBadge.className = 'pill ' + arch.badgeClass;

    const buyerBadge = $('persona-easi-badge');
    buyerBadge.textContent = pairing.buyer.name + ' Buyer';
    buyerBadge.className = 'pill easi-pill-' + s.buyerColor;

    $('persona-deal-sub').textContent = deal.value + ' · ' + deal.stage + ' · ' + deal.closeWindow;

    $('pairing-cue-bar').innerHTML =
      '<strong>EASI Coaching Cue:</strong> ' + escapeHtml(pairing.cue);

    const shockBanner = $('shock-banner');
    shockBanner.className = 'shock-banner tier-' + s.outlier.tier;
    shockBanner.innerHTML =
      '<span><strong>' + escapeHtml(s.outlier.tierLabel) + ' (' + escapeHtml(s.outlier.distLabel) + ' · p' + s.outlier.percentile + '):</strong> ' +
      escapeHtml(s.outlier.shock.title) + ' — ' + escapeHtml(s.outlier.shockNarrative) + '</span>';

    // 4-Turn Stepper
    const steps = $('turn-stepper').querySelectorAll('.step');
    for (let i = 0; i < steps.length; i++) {
      const stepNum = i + 1;
      steps[i].classList.remove('active', 'done');
      if (s.completed || stepNum < s.turn) {
        steps[i].classList.add('done');
      } else if (stepNum === s.turn) {
        steps[i].classList.add('active');
      }
    }

    // Transcript
    renderTranscript();

    // Completion banner vs Response dock
    const completeBanner = $('sim-complete-banner');
    const responseDock = $('response-dock');
    if (s.completed) {
      completeBanner.classList.remove('hidden');
      responseDock.classList.add('hidden');
      const grade = Engine.gradeFromScore(s.scores.composite);
      $('complete-banner-summary').textContent =
        'Final Readiness: ' + s.scores.composite + '/100 (Grade ' + grade + '). Saved locally — open FIFA Replay for Turning Point & printable debrief.';
    } else {
      completeBanner.classList.add('hidden');
      responseDock.classList.remove('hidden');
      const turnHints = [
        'Turn 1 · Reframe Status Quo & Diagnose',
        'Turn 2 · Uncover Authority & Cost of Inaction',
        'Turn 3 · Absorb ' + s.outlier.tierLabel + ' Shock Without Panic',
        'Turn 4 · Lock Mutual Action Plan (Owners + Dates)'
      ];
      $('dock-turn-hint').textContent = turnHints[s.turn - 1] || 'Select or speak your response';
      renderTacticalCards();
    }
  }

  function renderTranscript() {
    const panel = $('transcript-panel');
    const s = state.session;
    if (!panel || !s) return;

    const arch = Engine.getArchetype(s.archetypeId);
    const html = s.messages.map(function (m) {
      if (m.role === 'system') {
        return '<div class="system-event-pill' + (m.isBlackSwan ? ' blackswan' : '') + '">' +
          escapeHtml(m.text) + '</div>';
      }

      const isRep = m.role === 'rep';
      const avatarClass = isRep ? ('easi-bg-' + s.repColor) : ('easi-bg-' + s.buyerColor);
      const avatarLetters = isRep ? 'YOU' : arch.initials;
      const tagClass = m.isShock ? 'msg-tag msg-tag-shock' : 'msg-tag';

      let coachBlock = '';
      if (isRep && m.chips && m.chips.length > 0) {
        const chipsHtml = m.chips.map(function (c) {
          const cls = c.type === 'pos' ? 'chip-pos' : (c.type === 'neg' ? 'chip-neg' : 'chip-warn');
          return '<span class="coach-chip ' + cls + '">' + escapeHtml(c.text) + '</span>';
        }).join('');
        coachBlock =
          '<div class="inline-coach-strip">' +
          '  <div class="coach-chips">' + chipsHtml + '</div>' +
          '  <div class="coach-note">' + escapeHtml(m.coachNote) + '</div>' +
          '</div>';
      }

      const speakBtn = !isRep
        ? '<button type="button" class="btn-speak-msg" data-speak-id="' + escapeHtml(m.id) + '" title="Read buyer line aloud" aria-label="Read buyer line aloud">' +
          '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg></button>'
        : '';

      return [
        '<div class="msg-row ' + (isRep ? 'msg-rep' : 'msg-buyer') + '">',
        '  <div class="msg-avatar ' + avatarClass + '">' + escapeHtml(avatarLetters) + '</div>',
        '  <div class="msg-bubble">',
        '    <div class="msg-meta">',
        '      <span class="msg-speaker">' + escapeHtml(m.speaker) + '</span>',
        '      <span style="display:inline-flex;align-items:center;gap:5px;">' +
               '<span class="' + tagClass + '">' + escapeHtml(m.tag) + '</span>' + speakBtn +
        '      </span>',
        '    </div>',
        '    <p class="msg-text">' + escapeHtml(m.text) + '</p>',
             coachBlock,
        '  </div>',
        '</div>'
      ].join('');
    }).join('');

    panel.innerHTML = html;
    panel.scrollTop = panel.scrollHeight;
  }

  function renderTacticalCards() {
    const container = $('tactical-cards');
    const options = Engine.getTacticalOptions(state.session);
    const letters = ['Option A', 'Option B', 'Option C'];

    container.innerHTML = options.map(function (opt, idx) {
      return [
        '<button type="button" class="tactical-card" data-opt-idx="' + idx + '">',
        '  <div>',
        '    <div class="tactical-kicker"><span>' + letters[idx] + '</span><span>1-Click Move</span></div>',
        '    <div class="tactical-quote">“' + escapeHtml(opt.text) + '”</div>',
        '  </div>',
        '  <div class="tactical-foot">Play move → live telemetry updates immediately</div>',
        '</button>'
      ].join('');
    }).join('');

    // Store current rendered options on element for clean click resolution
    container._currentOptions = options;
  }

  /* ==========================================================================
   * FIFA-STYLE TURN-BY-TURN REPLAY & PRINTABLE DEBRIEF
   * ========================================================================== */
  function openReplayForSession(sess) {
    state.replaySession = sess;
    state.replayTurnIdx = sess && sess.turnLog.length > 0 ? sess.turnLog.length - 1 : 0;
    stopReplayAuto();
    renderReplayView();
  }

  function renderReplayView() {
    const sess = state.replaySession || state.session;
    const emptyEl = $('replay-empty-state');
    const contentEl = $('replay-content');

    if (!sess || !sess.turnLog || sess.turnLog.length === 0) {
      emptyEl.classList.remove('hidden');
      contentEl.classList.add('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    contentEl.classList.remove('hidden');

    const debrief = Engine.buildFifaDebrief(sess);
    if (!debrief) return;

    $('replay-grade').textContent = debrief.grade;
    $('replay-score-num').textContent = debrief.finalScore + '/100';
    $('replay-title').textContent =
      debrief.deal.account + ' (' + debrief.deal.value + ') — ' +
      debrief.pairing.rep.name + ' Rep × ' + debrief.pairing.buyer.name + ' ' + debrief.archetype.shortName;
    $('replay-subtitle').textContent =
      sess.outlier.distLabel + ' · ' + sess.outlier.tierLabel + ' (p' + sess.outlier.percentile + ') · ' +
      sess.turnLog.length + '/' + sess.maxTurns + ' Turns Logged';

    // Clamp selected turn index
    if (state.replayTurnIdx >= sess.turnLog.length) {
      state.replayTurnIdx = sess.turnLog.length - 1;
    }
    if (state.replayTurnIdx < 0) state.replayTurnIdx = 0;

    renderReplayChart();
    renderReplayScrubberPills();
    renderReplayTurnDetail();

    // 4 Highlight Reel Cards
    $('hl-turning-title').textContent = debrief.turningPoint.title;
    $('hl-turning-body').textContent = debrief.turningPoint.body;
    $('hl-best-title').textContent = debrief.bestMoment.title;
    $('hl-best-body').textContent = debrief.bestMoment.body;
    $('hl-missed-title').textContent = debrief.missedCue.title;
    $('hl-missed-body').textContent = debrief.missedCue.body;
    $('hl-next-title').textContent = debrief.recommendedDrill.title;
    $('hl-next-body').textContent = debrief.recommendedDrill.body;
    $('btn-load-recommended')._preset = debrief.recommendedDrill.preset;

    // Printable full transcript appendix
    renderPrintAppendix(sess, debrief);
  }

  function renderReplayChart() {
    const svg = $('replay-chart-svg');
    const sess = state.replaySession || state.session;
    if (!svg || !sess || !sess.turnLog.length) return;

    const W = 640;
    const H = 150;
    const padL = 36;
    const padR = 24;
    const padT = 18;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const isLight = state.theme === 'light';
    const gridColor = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.18)';
    const textColor = isLight ? '#475569' : '#94a3b8';
    const accent = isLight ? '#1e5096' : '#00b8c8';

    // Points: index 0 = Baseline (62), then turns 1..N
    const pts = [{ label: 'Start', composite: 62, empathy: 62, confidence: 62, listening: 62, valueFraming: 62 }];
    for (let i = 0; i < sess.turnLog.length; i++) {
      const t = sess.turnLog[i];
      pts.push({
        label: 'T' + t.turn,
        turnIdx: i,
        composite: t.scoresAfter.composite,
        empathy: t.scoresAfter.empathy,
        confidence: t.scoresAfter.confidence,
        listening: t.scoresAfter.listening,
        valueFraming: t.scoresAfter.valueFraming
      });
    }

    const totalSlots = 4; // Start + T1..T4
    const mapX = function (slot) { return padL + (slot / totalSlots) * plotW; };
    const mapY = function (score) { return padT + plotH - ((score - 20) / 80) * plotH; };

    const gridLines = [40, 60, 80, 100].map(function (val) {
      const y = mapY(val).toFixed(1);
      return '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="' + gridColor + '" stroke-dasharray="3 3"/>' +
        '<text x="' + (padL - 7) + '" y="' + (+y + 3) + '" fill="' + textColor + '" font-size="9.5" text-anchor="end">' + val + '</text>';
    }).join('');

    function polylineFor(key, color, width, dash) {
      const d = pts.map(function (p, idx) {
        return (idx === 0 ? 'M' : 'L') + mapX(idx).toFixed(1) + ',' + mapY(p[key]).toFixed(1);
      }).join(' ');
      return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linecap="round" stroke-linejoin="round"/>';
    }

    const nodes = pts.map(function (p, idx) {
      const cx = mapX(idx).toFixed(1);
      const cy = mapY(p.composite).toFixed(1);
      const isSelected = idx > 0 && (idx - 1) === state.replayTurnIdx;
      const fill = isSelected ? '#10b981' : accent;
      const r = isSelected ? 6.5 : 4.5;
      const clickAttr = idx > 0 ? ' data-turn-idx="' + (idx - 1) + '" style="cursor:pointer"' : '';
      return '<g' + clickAttr + '>' +
        (isSelected ? '<circle cx="' + cx + '" cy="' + cy + '" r="12" fill="#10b981" opacity="0.22"/>' : '') +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + (isLight ? '#ffffff' : '#001020') + '" stroke-width="1.8"/>' +
        '<text x="' + cx + '" y="' + (+cy - 10) + '" fill="' + (isSelected ? '#10b981' : (isLight ? '#0f172a' : '#f8fafc')) + '" font-size="10.5" font-weight="800" text-anchor="middle">' + p.composite + '</text>' +
        '<text x="' + cx + '" y="' + (H - 6) + '" fill="' + textColor + '" font-size="10" font-weight="700" text-anchor="middle">' + p.label + '</text>' +
        '</g>';
    }).join('');

    svg.innerHTML = [
      gridLines,
      polylineFor('empathy', '#10b981', 1.4, '3 3'),
      polylineFor('valueFraming', '#f59e0b', 1.4, '3 3'),
      polylineFor('composite', accent, 2.8, ''),
      nodes
    ].join('');
  }

  function renderReplayScrubberPills() {
    const sess = state.replaySession || state.session;
    const container = $('scrubber-pills');
    if (!container || !sess) return;

    container.innerHTML = sess.turnLog.map(function (t, idx) {
      const active = idx === state.replayTurnIdx ? ' active' : '';
      const dStr = formatDelta(t.deltas.composite);
      const dCls = deltaClass(t.deltas.composite);
      return [
        '<button type="button" class="scrub-pill' + active + '" data-turn-idx="' + idx + '">',
        '  <div class="scrub-pill-top"><span>Turn ' + t.turn + '</span><span class="' + dCls + '">' + dStr + '</span></div>',
        '  <div class="scrub-pill-sub">' + escapeHtml(t.phaseLabel) + '</div>',
        '</button>'
      ].join('');
    }).join('');
  }

  function renderReplayTurnDetail() {
    const sess = state.replaySession || state.session;
    const container = $('replay-turn-detail');
    if (!container || !sess || !sess.turnLog.length) return;

    const t = sess.turnLog[state.replayTurnIdx] || sess.turnLog[0];
    const chipsHtml = (t.chips || []).map(function (c) {
      const cls = c.type === 'pos' ? 'chip-pos' : (c.type === 'neg' ? 'chip-neg' : 'chip-warn');
      return '<span class="coach-chip ' + cls + '">' + escapeHtml(c.text) + '</span>';
    }).join('');

    container.innerHTML = [
      '<div class="field-label-row">',
      '  <span class="field-label">Turn ' + t.turn + ' Replay · ' + escapeHtml(t.phaseLabel) + '</span>',
      '  <span class="field-hint">' + escapeHtml(t.sourceMode) + ' · Composite ' + t.scoresAfter.composite + ' (' + formatDelta(t.deltas.composite) + ')</span>',
      '</div>',
      '<div class="replay-quote-grid">',
      '  <div class="replay-quote-box"><div class="q-label">Buyer Prompt</div>' + escapeHtml(t.buyerPrompt) + '</div>',
      '  <div class="replay-quote-box"><div class="q-label">Your Response</div>' + escapeHtml(t.repResponse) + '</div>',
      '</div>',
      '<div class="coach-chips">' +
        chipsHtml +
        '<span class="' + deltaClass(t.deltas.empathy) + '">Emp ' + formatDelta(t.deltas.empathy) + '</span>' +
        '<span class="' + deltaClass(t.deltas.confidence) + '">Conf ' + formatDelta(t.deltas.confidence) + '</span>' +
        '<span class="' + deltaClass(t.deltas.listening) + '">List ' + formatDelta(t.deltas.listening) + '</span>' +
        '<span class="' + deltaClass(t.deltas.valueFraming) + '">Val ' + formatDelta(t.deltas.valueFraming) + '</span>' +
      '</div>',
      '<div class="coach-note"><strong>Coach Evaluation:</strong> ' + escapeHtml(t.coachNote) + '</div>',
      '<div class="model-reframe-box"><strong>Top-10% Challenger Benchmark:</strong> ' + escapeHtml(t.modelReframe) + '</div>'
    ].join('');
  }

  function renderPrintAppendix(sess, debrief) {
    const el = $('print-appendix');
    if (!el) return;
    const rows = sess.turnLog.map(function (t) {
      return '<div style="margin-bottom:10px;">' +
        '<strong>Turn ' + t.turn + ' — ' + escapeHtml(t.phaseLabel) + ' (Composite: ' + t.scoresAfter.composite + ', Δ ' + formatDelta(t.deltas.composite) + ')</strong><br>' +
        '<em>Buyer:</em> ' + escapeHtml(t.buyerPrompt) + '<br>' +
        '<em>Rep:</em> ' + escapeHtml(t.repResponse) + '<br>' +
        '<em>Coaching Note:</em> ' + escapeHtml(t.coachNote) +
        '</div>';
    }).join('');

    el.innerHTML =
      '<h3 style="margin:0 0 8px;">Full Turn-by-Turn Coaching Transcript</h3>' +
      rows +
      '<p style="margin-top:12px;font-size:10pt;color:#475569;">' +
      '<strong>Helmsman Vision EU AI Act &amp; GDPR Guardrail:</strong> Advisory Coaching Only — never used for automated HR, compensation, ranking, or disciplinary scoring. 100% anonymised simulation (' + escapeHtml(debrief.deal.account) + ').' +
      '</p>';
  }

  function stopReplayAuto() {
    if (state.replayAutoTimer) {
      clearInterval(state.replayAutoTimer);
      state.replayAutoTimer = null;
    }
    const btn = $('btn-replay-auto');
    if (btn) btn.textContent = '▶ Play';
  }

  function toggleReplayAuto() {
    const sess = state.replaySession || state.session;
    if (!sess || sess.turnLog.length <= 1) return;
    if (state.replayAutoTimer) {
      stopReplayAuto();
      return;
    }
    state.replayTurnIdx = 0;
    renderReplayChart();
    renderReplayScrubberPills();
    renderReplayTurnDetail();
    const btn = $('btn-replay-auto');
    if (btn) btn.textContent = '⏸ Pause';

    state.replayAutoTimer = setInterval(function () {
      if (state.replayTurnIdx + 1 >= sess.turnLog.length) {
        stopReplayAuto();
        return;
      }
      state.replayTurnIdx++;
      renderReplayChart();
      renderReplayScrubberPills();
      renderReplayTurnDetail();
    }, 2200);
  }

  /* ==========================================================================
   * SAVED SESSIONS HISTORY VIEW
   * ========================================================================== */
  function renderHistoryView() {
    const sessions = Engine.loadSavedSessions();
    $('badge-history-count').textContent = String(sessions.length);

    const listEl = $('history-list');
    if (!sessions.length) {
      listEl.innerHTML =
        '<div class="empty-state-card">' +
        '  <h3>No Saved Sessions Yet</h3>' +
        '  <p>Complete a 4-turn simulation in the Live Roleplay Arena and it will automatically appear here for FIFA Replay &amp; printable debriefing.</p>' +
        '</div>';
      return;
    }

    listEl.innerHTML = sessions.map(function (s) {
      const deal = Engine.getDeal(s.dealId);
      const arch = Engine.getArchetype(s.archetypeId);
      const repName = (Engine.EASI_PROFILES[s.repColor] || Engine.EASI_PROFILES.yellow).name;
      const buyerName = (Engine.EASI_PROFILES[s.buyerColor] || Engine.EASI_PROFILES.blue).name;
      const grade = Engine.gradeFromScore(s.scores.composite);

      return [
        '<article class="history-item">',
        '  <div class="history-item-main">',
        '    <div class="history-score-pill">' + s.scores.composite + '<span>Grade ' + grade + '</span></div>',
        '    <div>',
        '      <div class="history-title">' + escapeHtml(deal.account) + ' (' + escapeHtml(deal.value) + ') · ' + escapeHtml(repName) + ' × ' + escapeHtml(buyerName) + ' ' + escapeHtml(arch.shortName) + '</div>',
        '      <div class="history-sub">' + escapeHtml(s.outlier.distLabel) + ' · ' + escapeHtml(s.outlier.tierLabel) + ' (p' + s.outlier.percentile + ') · ' + escapeHtml(formatTimestamp(s.completedAt || s.createdAt)) + '</div>',
        '    </div>',
        '  </div>',
        '  <div class="history-actions">',
        '    <button type="button" class="btn btn-primary btn-xs" data-open-history="' + escapeHtml(s.id) + '">Open FIFA Replay</button>',
        '    <button type="button" class="btn btn-secondary btn-xs" data-del-history="' + escapeHtml(s.id) + '">Delete</button>',
        '  </div>',
        '</article>'
      ].join('');
    }).join('');
  }

  /* ==========================================================================
   * 3D GAUSSIAN OUTLIER LAB & SCIKIT-LEARN ESTIMATOR MAP (VIEW 4)
   * ========================================================================== */
  function formatSigned(num) {
    const n = Number(num) || 0;
    return (n >= 0 ? '+' : '') + n.toFixed(2);
  }

  function initGaussian3DDataset() {
    const lab = state.lab3d;
    lab.dataset = Engine.generateGaussian3DDataset({
      numPoints: lab.numPoints,
      numOutliers: lab.numOutliers,
      outlierDist: lab.outlierDist
    });
    lab.selectedIdx = lab.dataset.defaultSelectedIdx || 0;
    lab.hoveredIdx = -1;
    const badge = $('badge-outlier3d-count');
    if (badge) badge.textContent = lab.dataset.outliers.length + '×';
    renderOutlier3DInspector();
    if (state.activeView === 'outlier3d') {
      renderGaussian3DFrame();
    }
  }

  function syncGaussian3DCanvasSize() {
    const canvas = $('gaussian3dCanvas');
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(280, Math.round(rect.width || 720));
    const cssH = Math.max(260, Math.round(rect.height || 410));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return { canvas: canvas, cssW: cssW, cssH: cssH, dpr: dpr };
  }

  function project3DPoint(x, y, z, yaw, pitch, cx, cy, focal, camDist) {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;

    const denom = Math.max(2.2, camDist - z2);
    const scale = focal / denom;
    return {
      sx: cx + x1 * scale,
      sy: cy - y2 * scale,
      z: z2,
      scale: scale
    };
  }

  function draw3DWireframeEllipsoid(ctx, radius, yaw, pitch, cx, cy, focal, camDist, strokeRgb, baseAlpha) {
    const latDegs = [-60, -30, 0, 30, 60];
    const lonCount = 6;
    const segs = 40;

    // Latitude rings
    for (let i = 0; i < latDegs.length; i++) {
      const phi = (latDegs[i] * Math.PI) / 180;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);
      const isEquator = latDegs[i] === 0;
      let prev = null;
      for (let s = 0; s <= segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const px = radius * cosPhi * Math.cos(theta);
        const py = radius * sinPhi;
        const pz = radius * cosPhi * Math.sin(theta);
        const p = project3DPoint(px, py, pz, yaw, pitch, cx, cy, focal, camDist);
        if (prev) {
          const midZ = (prev.z + p.z) * 0.5;
          const depthFactor = Math.max(0.24, Math.min(1.0, (midZ + radius) / (2 * radius)));
          ctx.beginPath();
          ctx.moveTo(prev.sx, prev.sy);
          ctx.lineTo(p.sx, p.sy);
          ctx.strokeStyle = 'rgba(' + strokeRgb + ',' + (baseAlpha * (isEquator ? 1.15 : 0.78) * depthFactor).toFixed(3) + ')';
          ctx.lineWidth = isEquator ? 1.35 : 0.9;
          ctx.stroke();
        }
        prev = p;
      }
    }

    // Longitude meridians
    for (let m = 0; m < lonCount; m++) {
      const theta = (m / lonCount) * Math.PI;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      let prev = null;
      for (let s = 0; s <= segs; s++) {
        const phi = (s / segs) * Math.PI * 2;
        const px = radius * Math.cos(phi) * cosT;
        const py = radius * Math.sin(phi);
        const pz = radius * Math.cos(phi) * sinT;
        const p = project3DPoint(px, py, pz, yaw, pitch, cx, cy, focal, camDist);
        if (prev) {
          const midZ = (prev.z + p.z) * 0.5;
          const depthFactor = Math.max(0.22, Math.min(1.0, (midZ + radius) / (2 * radius)));
          ctx.beginPath();
          ctx.moveTo(prev.sx, prev.sy);
          ctx.lineTo(p.sx, p.sy);
          ctx.strokeStyle = 'rgba(' + strokeRgb + ',' + (baseAlpha * 0.72 * depthFactor).toFixed(3) + ')';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
        prev = p;
      }
    }
  }

  function draw3DAxes(ctx, yaw, pitch, cx, cy, focal, camDist, isLight) {
    const axisLen = 4.9;
    const defs = [
      { key: 'x', label: 'Deal Velocity', neg: [-axisLen, 0, 0], pos: [axisLen, 0, 0], color: isLight ? 'rgba(30,80,150,0.65)' : 'rgba(64,200,224,0.62)' },
      { key: 'y', label: 'Stage-Prob Alignment', neg: [0, -axisLen, 0], pos: [0, axisLen, 0], color: isLight ? 'rgba(5,150,105,0.65)' : 'rgba(52,211,153,0.62)' },
      { key: 'z', label: 'Value Exposure', neg: [0, 0, -axisLen], pos: [0, 0, axisLen], color: isLight ? 'rgba(180,83,9,0.68)' : 'rgba(251,191,36,0.68)' }
    ];

    const textColor = isLight ? '#0f172a' : '#e2e8f0';
    const pillBg = isLight ? 'rgba(255,255,255,0.86)' : 'rgba(0,16,32,0.78)';
    const pillBorder = isLight ? 'rgba(15,23,42,0.16)' : 'rgba(148,163,184,0.28)';

    for (let i = 0; i < defs.length; i++) {
      const a = defs[i];
      const pNeg = project3DPoint(a.neg[0], a.neg[1], a.neg[2], yaw, pitch, cx, cy, focal, camDist);
      const pPos = project3DPoint(a.pos[0], a.pos[1], a.pos[2], yaw, pitch, cx, cy, focal, camDist);

      // Axis line
      ctx.beginPath();
      ctx.moveTo(pNeg.sx, pNeg.sy);
      ctx.lineTo(pPos.sx, pPos.sy);
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Arrowhead at positive tip
      const angle = Math.atan2(pPos.sy - pNeg.sy, pPos.sx - pNeg.sx);
      const headLen = 7;
      ctx.beginPath();
      ctx.moveTo(pPos.sx, pPos.sy);
      ctx.lineTo(pPos.sx - headLen * Math.cos(angle - 0.42), pPos.sy - headLen * Math.sin(angle - 0.42));
      ctx.lineTo(pPos.sx - headLen * Math.cos(angle + 0.42), pPos.sy - headLen * Math.sin(angle + 0.42));
      ctx.closePath();
      ctx.fillStyle = a.color;
      ctx.fill();

      // Axis floating label pill
      const lx = pPos.sx + Math.cos(angle) * 14;
      const ly = pPos.sy + Math.sin(angle) * 14;
      ctx.font = '700 10.5px Inter, -apple-system, sans-serif';
      const tw = ctx.measureText(a.label).width;
      const bw = tw + 12;
      const bh = 18;
      const clampedX = Math.max(bw * 0.5 + 8, Math.min(cx * 2 - bw * 0.5 - 8, lx));
      const clampedY = Math.max(36, Math.min(cy * 2 - 34, ly));

      ctx.fillStyle = pillBg;
      ctx.strokeStyle = pillBorder;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(clampedX - bw * 0.5, clampedY - bh * 0.5, bw, bh, 5);
      } else {
        ctx.rect(clampedX - bw * 0.5, clampedY - bh * 0.5, bw, bh);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(a.label, clampedX, clampedY + 0.5);
    }
  }

  function renderGaussian3DFrame() {
    const lab = state.lab3d;
    if (!lab.dataset) return;
    const dims = syncGaussian3DCanvasSize();
    if (!dims) return;

    const canvas = dims.canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = dims.cssW;
    const H = dims.cssH;
    const dpr = dims.dpr;
    const isLight = state.theme === 'light';

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    const cx = W * 0.5;
    const cy = H * 0.52;
    const focal = Math.min(W, H) * 0.94 * lab.zoom;
    const camDist = 12.8;

    // 1. Soft translucent volumetric Gaussian core glow
    const originP = project3DPoint(0, 0, 0, lab.yaw, lab.pitch, cx, cy, focal, camDist);
    const shellRadiusPx = Math.max(32, 2.05 * originP.scale);
    const coreGrad = ctx.createRadialGradient(originP.sx, originP.sy, 4, originP.sx, originP.sy, shellRadiusPx * 1.15);
    if (isLight) {
      coreGrad.addColorStop(0, 'rgba(30, 80, 150,' + (lab.cloudAlpha * 0.34).toFixed(3) + ')');
      coreGrad.addColorStop(0.55, 'rgba(0, 137, 155,' + (lab.cloudAlpha * 0.16).toFixed(3) + ')');
      coreGrad.addColorStop(1, 'rgba(0, 137, 155, 0)');
    } else {
      coreGrad.addColorStop(0, 'rgba(0, 184, 200,' + (lab.cloudAlpha * 0.38).toFixed(3) + ')');
      coreGrad.addColorStop(0.58, 'rgba(56, 189, 248,' + (lab.cloudAlpha * 0.16).toFixed(3) + ')');
      coreGrad.addColorStop(1, 'rgba(0, 184, 200, 0)');
    }
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(originP.sx, originP.sy, shellRadiusPx * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // 2. 3D Axes (Deal Velocity, Stage-Prob Alignment, Value Exposure)
    draw3DAxes(ctx, lab.yaw, lab.pitch, cx, cy, focal, camDist, isLight);

    // 3. Semitransparent wireframe 2σ ellipsoid
    const shellRgb = isLight ? '30, 80, 150' : '64, 200, 224';
    const shellAlpha = Math.max(0.16, Math.min(0.68, lab.cloudAlpha * 0.85));
    draw3DWireframeEllipsoid(ctx, 2.0, lab.yaw, lab.pitch, cx, cy, focal, camDist, shellRgb, shellAlpha);

    // 4. Project & depth-sort Gaussian cloud points + Red X Outliers together
    const items = [];
    const gPts = lab.dataset.gaussianPoints;
    for (let i = 0; i < gPts.length; i++) {
      const gp = gPts[i];
      const pr = project3DPoint(gp.x, gp.y, gp.z, lab.yaw, lab.pitch, cx, cy, focal, camDist);
      items.push({ kind: 'gauss', p: pr, rNorm: gp.r });
    }

    const projectedOutliers = [];
    const outs = lab.dataset.outliers;
    for (let j = 0; j < outs.length; j++) {
      const op = outs[j];
      const pr = project3DPoint(op.x, op.y, op.z, lab.yaw, lab.pitch, cx, cy, focal, camDist);
      projectedOutliers.push({ idx: j, sx: pr.sx, sy: pr.sy, z: pr.z });
      items.push({ kind: 'outlier', p: pr, idx: j, data: op });
    }
    lab.projectedOutliers = projectedOutliers;

    // Sort back-to-front (smaller z2 = farther from viewer)
    items.sort(function (a, b) { return a.p.z - b.p.z; });

    // Draw dashed vector tether to currently hovered or selected outlier
    const focusIdx = lab.hoveredIdx >= 0 ? lab.hoveredIdx : lab.selectedIdx;
    if (focusIdx >= 0 && outs[focusIdx]) {
      const fo = outs[focusIdx];
      const fp = project3DPoint(fo.x, fo.y, fo.z, lab.yaw, lab.pitch, cx, cy, focal, camDist);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(originP.sx, originP.sy);
      ctx.lineTo(fp.sx, fp.sy);
      ctx.strokeStyle = isLight ? 'rgba(220, 38, 38, 0.55)' : 'rgba(248, 113, 113, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    // Draw all sorted 3D points & red X outliers
    for (let k = 0; k < items.length; k++) {
      const it = items[k];
      const p = it.p;
      if (it.kind === 'gauss') {
        const depthNorm = Math.max(0.28, Math.min(1.0, (p.z + 3.2) / 6.4));
        const radialFade = Math.max(0.32, 1 - (it.rNorm / 2.75) * 0.6);
        const alpha = Math.min(0.92, lab.cloudAlpha * depthNorm * radialFade * 1.12);
        const rad = Math.max(1.7, Math.min(4.8, (p.scale / 34) * (0.75 + depthNorm * 0.45)));

        ctx.beginPath();
        ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = isLight
          ? 'rgba(30, 80, 150,' + alpha.toFixed(3) + ')'
          : 'rgba(56, 189, 248,' + alpha.toFixed(3) + ')';
        ctx.fill();
      } else {
        const isSelected = it.idx === lab.selectedIdx;
        const isHovered = it.idx === lab.hoveredIdx;
        const depthNorm = Math.max(0.55, Math.min(1.15, (p.z + 5.0) / 9.2));
        const arm = (isSelected || isHovered ? 7.2 : 5.2) * Math.max(0.78, Math.min(1.22, depthNorm));

        // Pulsing selection / hover halo
        if (isSelected || isHovered) {
          const pulse = 1 + Math.sin(lab.pulsePhase) * 0.16;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, (arm + 5.5) * pulse, 0, Math.PI * 2);
          ctx.fillStyle = isLight ? 'rgba(220, 38, 38, 0.18)' : 'rgba(239, 68, 68, 0.25)';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = isLight ? '#dc2626' : '#f87171';
          ctx.stroke();
        }

        // Crisp high-contrast outline behind red X
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.sx - arm, p.sy - arm);
        ctx.lineTo(p.sx + arm, p.sy + arm);
        ctx.moveTo(p.sx + arm, p.sy - arm);
        ctx.lineTo(p.sx - arm, p.sy + arm);
        ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.88)' : 'rgba(0,16,32,0.85)';
        ctx.lineWidth = isSelected || isHovered ? 5.2 : 4.0;
        ctx.stroke();

        // Bold Red X Outlier stroke
        ctx.beginPath();
        ctx.moveTo(p.sx - arm, p.sy - arm);
        ctx.lineTo(p.sx + arm, p.sy + arm);
        ctx.moveTo(p.sx + arm, p.sy - arm);
        ctx.lineTo(p.sx - arm, p.sy + arm);
        ctx.strokeStyle = isLight ? '#dc2626' : '#ef4444';
        ctx.lineWidth = isSelected || isHovered ? 3.0 : 2.3;
        ctx.stroke();

        // Compact sigma tag on focused outlier
        if (isSelected || isHovered) {
          const tagText = it.data.sigma.toFixed(1) + 'σ';
          ctx.font = '800 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          const tw = ctx.measureText(tagText).width + 10;
          const tx = Math.min(W - tw - 8, p.sx + arm + 7);
          const ty = Math.max(24, p.sy - 10);
          ctx.fillStyle = isLight ? '#dc2626' : '#ef4444';
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(tx, ty - 9, tw, 17, 4);
          } else {
            ctx.rect(tx, ty - 9, tw, 17);
          }
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(tagText, tx + 5, ty);
        }
      }
    }

    ctx.restore();
  }

  function startGaussian3DLoop() {
    const lab = state.lab3d;
    if (lab.rafId) return;
    lab.lastFrameTs = performance.now();

    function tick(now) {
      if (state.activeView !== 'outlier3d') {
        lab.rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lab.lastFrameTs) / 1000));
      lab.lastFrameTs = now;
      lab.pulsePhase += dt * 4.2;
      if (lab.autoOrbit && !lab.dragging) {
        lab.yaw += dt * 0.34;
      }
      renderGaussian3DFrame();
      lab.rafId = window.requestAnimationFrame(tick);
    }

    lab.rafId = window.requestAnimationFrame(tick);
  }

  function stopGaussian3DLoop() {
    const lab = state.lab3d;
    if (lab.rafId) {
      window.cancelAnimationFrame(lab.rafId);
      lab.rafId = null;
    }
  }

  function hitTest3DOutlier(clientX, clientY) {
    const canvas = $('gaussian3dCanvas');
    const lab = state.lab3d;
    if (!canvas || !lab.projectedOutliers.length) return -1;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;

    let bestIdx = -1;
    let bestScore = Infinity;
    for (let i = 0; i < lab.projectedOutliers.length; i++) {
      const po = lab.projectedOutliers[i];
      const dx = po.sx - mx;
      const dy = po.sy - my;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 18) {
        // Prefer closest pointer distance with slight tie-break toward front-most depth
        const score = dist - po.z * 0.4;
        if (score < bestScore) {
          bestScore = score;
          bestIdx = po.idx;
        }
      }
    }
    return bestIdx;
  }

  function renderOutlier3DInspector() {
    const lab = state.lab3d;
    if (!lab.dataset || !lab.dataset.outliers.length) return;
    const activeIdx = lab.hoveredIdx >= 0 ? lab.hoveredIdx : lab.selectedIdx;
    const o = lab.dataset.outliers[activeIdx] || lab.dataset.outliers[0];

    const hud = $('gaussian3d-hud-hint');
    if (hud) {
      hud.textContent =
        o.label + ' · ' + o.sigma.toFixed(2) + 'σ (' + o.tierLabel + ') · ' +
        '(' + formatSigned(o.x) + ', ' + formatSigned(o.y) + ', ' + formatSigned(o.z) + ') · ' +
        o.shock.shortTag;
    }

    $('outlier3d-sel-title').textContent = o.label + ' · ' + o.shock.title;
    const badge = $('outlier3d-sel-badge');
    badge.textContent = o.sigma.toFixed(2) + 'σ Outlier · ' + o.tierLabel;
    badge.className = 'tier-pill tier-' + o.tier;

    $('outlier3d-sel-coords').textContent =
      '(x: ' + formatSigned(o.x) + ', y: ' + formatSigned(o.y) + ', z: ' + formatSigned(o.z) + ')';

    $('outlier3d-sel-axes').innerHTML = [
      '<div class="axis-metric-pill' + (o.dominantAxis === 'Deal Velocity' ? ' dominant' : '') + '">',
      '  <span class="axis-metric-label">X · Deal Velocity</span>',
      '  <span class="axis-metric-val">' + formatSigned(o.x) + 'σ</span>',
      '</div>',
      '<div class="axis-metric-pill' + (o.dominantAxis === 'Stage-Prob Alignment' ? ' dominant' : '') + '">',
      '  <span class="axis-metric-label">Y · Stage-Prob Alignment</span>',
      '  <span class="axis-metric-val">' + formatSigned(o.y) + 'σ</span>',
      '</div>',
      '<div class="axis-metric-pill' + (o.dominantAxis === 'Value Exposure' ? ' dominant' : '') + '">',
      '  <span class="axis-metric-label">Z · Value Exposure</span>',
      '  <span class="axis-metric-val">' + formatSigned(o.z) + 'σ</span>',
      '</div>'
    ].join('');

    const arch = Engine.getArchetype(o.archetypeId);
    const buyer = Engine.EASI_PROFILES[o.buyerColor] || Engine.EASI_PROFILES.blue;
    $('outlier3d-sel-shock').innerHTML =
      '<strong>Mapped Helmsman Shock (' + escapeHtml(o.dealAccount) + ' · ' + escapeHtml(o.dealValue) + ' · ' +
      escapeHtml(buyer.name) + ' ' + escapeHtml(arch.shortName) + ' · Kappa p' + o.percentile + '):</strong> ' +
      escapeHtml(o.narrative);
  }

  function trainSelected3DOutlierInRoleplay() {
    const lab = state.lab3d;
    if (!lab.dataset || !lab.dataset.outliers.length) return;
    const o = lab.dataset.outliers[lab.selectedIdx] || lab.dataset.outliers[0];

    state.config.dealId = o.dealId;
    state.config.archetypeId = o.archetypeId;
    state.config.buyerColor = o.buyerColor;
    state.config.distKey = 'kappa';

    populateComposerSelects();
    state.outlier = Engine.sampleOutlier('kappa', o.dealId, o.mappedU, o.shockId);
    renderOutlierCurve();
    startOrResetSimulation();
  }

  /* ==========================================================================
   * SCIKIT-LEARN "CHOOSING THE RIGHT ESTIMATOR" CONTROLLER
   * ========================================================================== */
  function renderEstimatorSelector() {
    const est = state.estimator;
    const result = Engine.resolveSklearnEstimator({
      sampleSize: est.sampleSize,
      taskType: est.taskType,
      isLabeled: est.isLabeled,
      fewFeatures: est.fewFeatures,
      presetKey: est.presetKey
    });

    // Sync select values
    $('est-samples').value = est.sampleSize;
    $('est-task').value = est.taskType;
    $('est-labeled').value = est.isLabeled ? 'yes' : 'no';
    $('est-few-features').value = est.fewFeatures ? 'yes' : 'no';

    // Sync preset chips
    const chips = $('estimator-presets').querySelectorAll('.preset-chip');
    for (let i = 0; i < chips.length; i++) {
      const isMatch = chips[i].getAttribute('data-preset') === est.presetKey;
      chips[i].classList.toggle('active', isMatch);
    }

    $('estimator-quadrant-badge').textContent = result.quadrantLabel;
    $('estimator-complexity-badge').textContent = result.complexityBadge;

    // Render live decision path breadcrumb
    $('estimator-path').innerHTML = result.pathSteps.map(function (step, idx) {
      let cls = 'path-node';
      if (idx === 0) cls += ' node-start';
      else if (result.quadrant === 'data_gate' && idx === result.pathSteps.length - 1) cls += ' node-gate';
      else if (idx === result.pathSteps.length - 1) cls += ' node-terminal';
      const arrow = idx < result.pathSteps.length - 1 ? '<span class="path-arrow" aria-hidden="true">→</span>' : '';
      return '<span class="' + cls + '">' + escapeHtml(step) + '</span>' + arrow;
    }).join('');

    // Highlight active quadrant pill
    const quads = $('estimator-quadrant-map').querySelectorAll('.quad-pill');
    for (let q = 0; q < quads.length; q++) {
      quads[q].classList.toggle('active', quads[q].getAttribute('data-quad') === result.quadrant);
    }

    $('estimator-primary').textContent = result.primary;
    $('estimator-module').textContent = result.sklearnModule;
    $('estimator-fallback').textContent = result.fallback;
    $('estimator-helmsman-use').textContent = result.helmsmanUse;
  }

  function applyEstimatorPreset(presetKey) {
    const preset = Engine.ML_ESTIMATOR_PRESETS[presetKey];
    if (!preset) return;
    state.estimator.presetKey = presetKey;
    state.estimator.sampleSize = preset.sampleSize;
    state.estimator.taskType = preset.taskType;
    state.estimator.isLabeled = preset.isLabeled;
    state.estimator.fewFeatures = preset.fewFeatures;
    renderEstimatorSelector();
  }

  /* ==========================================================================
   * SIMULATION ACTIONS & VIEW SWITCHING
   * ========================================================================== */
  function switchView(viewName) {
    state.activeView = viewName;
    stopReplayAuto();
    if (viewName !== 'outlier3d') {
      stopGaussian3DLoop();
    }

    const tabs = document.querySelectorAll('.arena-tab');
    for (let i = 0; i < tabs.length; i++) {
      const isMatch = tabs[i].getAttribute('data-view') === viewName;
      tabs[i].classList.toggle('active', isMatch);
      tabs[i].setAttribute('aria-selected', isMatch ? 'true' : 'false');
    }

    ['live', 'replay', 'history', 'outlier3d'].forEach(function (v) {
      const panel = $('view-' + v);
      if (panel) panel.classList.toggle('active', v === viewName);
    });

    if (viewName === 'replay') {
      if (!state.replaySession) state.replaySession = state.session;
      renderReplayView();
    } else if (viewName === 'history') {
      renderHistoryView();
    } else if (viewName === 'outlier3d') {
      if (!state.lab3d.dataset) initGaussian3DDataset();
      renderOutlier3DInspector();
      renderEstimatorSelector();
      renderGaussian3DFrame();
      startGaussian3DLoop();
    }
  }

  function rollNewOutlier(forcedU) {
    state.outlier = Engine.sampleOutlier(state.config.distKey, state.config.dealId, forcedU);
    renderOutlierCurve();
    // If still on Turn 1 before user has responded, live-sync the active session's shock seamlessly!
    if (state.session && state.session.turnLog.length === 0) {
      state.session.outlier = state.outlier;
      state.session.distKey = state.outlier.distKey;
      renderLiveArena();
    }
  }

  function startOrResetSimulation() {
    stopSpeaking();
    stopReplayAuto();
    if (!state.outlier || state.outlier.distKey !== state.config.distKey) {
      state.outlier = Engine.sampleOutlier(state.config.distKey, state.config.dealId);
      renderOutlierCurve();
    }

    state.session = Engine.createSession({
      dealId: state.config.dealId,
      repColor: state.config.repColor,
      buyerColor: state.config.buyerColor,
      archetypeId: state.config.archetypeId,
      distKey: state.config.distKey,
      outlier: state.outlier
    });
    state.replaySession = state.session;
    state.replayTurnIdx = 0;
    state.usedVoiceForDraft = false;

    const input = $('custom-response-input');
    if (input) input.value = '';
    setVoiceStatus('', '');

    renderComposerMetadata();
    renderLiveArena();
    renderTelemetry();
    renderHistoryView();
    switchView('live');

    if (state.ttsEnabled && state.session.messages[0]) {
      speakBuyerText(state.session.messages[0].text, false);
    }
  }

  function handleTurnSubmission(submission) {
    if (!state.session || state.session.completed) return;
    stopSpeaking();

    const result = Engine.submitTurn(state.session, submission);
    state.replaySession = state.session;
    state.replayTurnIdx = state.session.turnLog.length - 1;

    renderLiveArena();
    renderTelemetry();
    renderHistoryView();

    if (result.buyerReply && state.ttsEnabled) {
      speakBuyerText(result.buyerReply.text, false);
    }
  }

  /* ==========================================================================
   * EVENT WIRING
   * ========================================================================== */
  function bindEvents() {
    // Theme toggle
    $('btn-theme-toggle').addEventListener('click', function () {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    // Guardrail pill highlights & scrolls to guardrail card
    $('btn-guardrail-pill').addEventListener('click', function () {
      const card = $('guardrail-card');
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('highlight-pulse');
      setTimeout(function () { card.classList.remove('highlight-pulse'); }, 1500);
    });

    // Composer inputs
    $('select-deal').addEventListener('change', function (e) {
      state.config.dealId = e.target.value;
      renderComposerMetadata();
      rollNewOutlier();
      startOrResetSimulation();
    });

    $('select-archetype').addEventListener('change', function (e) {
      state.config.archetypeId = e.target.value;
      startOrResetSimulation();
    });

    $('rep-easi-chips').addEventListener('click', function (e) {
      const btn = e.target.closest('.easi-chip');
      if (!btn) return;
      state.config.repColor = btn.getAttribute('data-color');
      if (state.session && state.session.turnLog.length === 0) {
        state.session.repColor = state.config.repColor;
        renderLiveArena();
      }
      renderComposerMetadata();
    });

    $('buyer-easi-chips').addEventListener('click', function (e) {
      const btn = e.target.closest('.easi-chip');
      if (!btn) return;
      state.config.buyerColor = btn.getAttribute('data-color');
      renderComposerMetadata();
      startOrResetSimulation();
    });

    $('select-distribution').addEventListener('change', function (e) {
      state.config.distKey = e.target.value;
      rollNewOutlier();
    });

    $('btn-roll-outlier').addEventListener('click', function () {
      rollNewOutlier();
    });

    // Clicking the SVG curve rolls a new outlier point directly!
    $('outlier-svg').addEventListener('click', function () {
      rollNewOutlier();
    });

    $('btn-start-sim').addEventListener('click', function () {
      startOrResetSimulation();
    });

    // Center Arena Tabs
    document.querySelector('.arena-tabs').addEventListener('click', function (e) {
      const tab = e.target.closest('.arena-tab');
      if (!tab) return;
      switchView(tab.getAttribute('data-view'));
    });

    // TTS Toggle
    $('btn-tts-toggle').addEventListener('click', function () {
      state.ttsEnabled = !state.ttsEnabled;
      const btn = $('btn-tts-toggle');
      btn.setAttribute('aria-pressed', state.ttsEnabled ? 'true' : 'false');
      $('tts-toggle-label').textContent = state.ttsEnabled ? 'Voice: On' : 'Voice: Off';
      if (!state.ttsEnabled) {
        stopSpeaking();
      } else if (state.session) {
        // Speak latest buyer message immediately
        for (let i = state.session.messages.length - 1; i >= 0; i--) {
          if (state.session.messages[i].role === 'buyer') {
            speakBuyerText(state.session.messages[i].text, true);
            break;
          }
        }
      }
    });

    // Per-message speaker replay button
    $('transcript-panel').addEventListener('click', function (e) {
      const btn = e.target.closest('.btn-speak-msg');
      if (!btn || !state.session) return;
      const id = btn.getAttribute('data-speak-id');
      const msg = state.session.messages.find(function (m) { return m.id === id; });
      if (msg) speakBuyerText(msg.text, true);
    });

    // Tactical Card 1-click response
    $('tactical-cards').addEventListener('click', function (e) {
      const cardEl = e.target.closest('.tactical-card');
      if (!cardEl) return;
      const idx = parseInt(cardEl.getAttribute('data-opt-idx'), 10);
      const opts = $('tactical-cards')._currentOptions || [];
      const chosen = opts[idx];
      if (chosen) {
        handleTurnSubmission({ type: 'card', card: chosen });
      }
    });

    // Custom free-text / voice response submit
    $('custom-response-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const input = $('custom-response-input');
      const text = (input.value || '').trim();
      if (!text) {
        setVoiceStatus('Type or dictate a response first, or pick one of the 3 tactical cards above.', 'warn');
        input.focus();
        return;
      }
      if (state.isListening && state.recognition) {
        try { state.recognition.stop(); } catch (err) {}
      }
      const viaVoice = state.usedVoiceForDraft;
      input.value = '';
      state.usedVoiceForDraft = false;
      setVoiceStatus('', '');
      handleTurnSubmission({ type: 'custom', text: text, viaVoice: viaVoice });
    });

    $('custom-response-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        $('custom-response-form').dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });

    $('btn-mic').addEventListener('click', toggleMicrophone);

    // Post-completion buttons
    $('btn-open-replay').addEventListener('click', function () {
      openReplayForSession(state.session);
      switchView('replay');
    });

    $('btn-run-again').addEventListener('click', function () {
      rollNewOutlier();
      startOrResetSimulation();
    });

    $('btn-return-live').addEventListener('click', function () {
      switchView('live');
    });

    // FIFA Replay scrubber controls
    $('scrubber-pills').addEventListener('click', function (e) {
      const btn = e.target.closest('.scrub-pill');
      if (!btn) return;
      stopReplayAuto();
      state.replayTurnIdx = parseInt(btn.getAttribute('data-turn-idx'), 10) || 0;
      renderReplayChart();
      renderReplayScrubberPills();
      renderReplayTurnDetail();
    });

    $('replay-chart-svg').addEventListener('click', function (e) {
      const g = e.target.closest('[data-turn-idx]');
      if (!g) return;
      stopReplayAuto();
      state.replayTurnIdx = parseInt(g.getAttribute('data-turn-idx'), 10) || 0;
      renderReplayChart();
      renderReplayScrubberPills();
      renderReplayTurnDetail();
    });

    $('btn-replay-prev').addEventListener('click', function () {
      stopReplayAuto();
      if (state.replayTurnIdx > 0) {
        state.replayTurnIdx--;
        renderReplayChart();
        renderReplayScrubberPills();
        renderReplayTurnDetail();
      }
    });

    $('btn-replay-next').addEventListener('click', function () {
      const sess = state.replaySession || state.session;
      stopReplayAuto();
      if (sess && state.replayTurnIdx + 1 < sess.turnLog.length) {
        state.replayTurnIdx++;
        renderReplayChart();
        renderReplayScrubberPills();
        renderReplayTurnDetail();
      }
    });

    $('btn-replay-auto').addEventListener('click', toggleReplayAuto);

    $('btn-print-debrief').addEventListener('click', function () {
      window.print();
    });

    $('btn-load-recommended').addEventListener('click', function (e) {
      const preset = e.currentTarget._preset;
      if (!preset) return;
      state.config = Object.assign({}, preset);
      populateComposerSelects();
      rollNewOutlier();
      startOrResetSimulation();
    });

    // Saved Sessions History actions
    $('history-list').addEventListener('click', function (e) {
      const openBtn = e.target.closest('[data-open-history]');
      if (openBtn) {
        const id = openBtn.getAttribute('data-open-history');
        const found = Engine.loadSavedSessions().find(function (s) { return s.id === id; });
        if (found) {
          openReplayForSession(found);
          switchView('replay');
        }
        return;
      }
      const delBtn = e.target.closest('[data-del-history]');
      if (delBtn) {
        const id = delBtn.getAttribute('data-del-history');
        Engine.deleteSavedSession(id);
        renderHistoryView();
      }
    });

    $('btn-clear-history').addEventListener('click', function () {
      Engine.clearSavedSessions();
      renderHistoryView();
    });

    // ==================== VIEW 4: 3D GAUSSIAN OUTLIERS & ML MAP EVENTS ====================
    const canvas3d = $('gaussian3dCanvas');
    if (canvas3d) {
      // Mouse & Touch 360° Drag Rotation + Hover/Click Outlier Hit-Testing
      canvas3d.addEventListener('pointerdown', function (e) {
        state.lab3d.dragging = true;
        state.lab3d.dragMoved = false;
        state.lab3d.lastX = e.clientX;
        state.lab3d.lastY = e.clientY;
        if (canvas3d.setPointerCapture) {
          try { canvas3d.setPointerCapture(e.pointerId); } catch (err) {}
        }
      });

      canvas3d.addEventListener('pointermove', function (e) {
        const lab = state.lab3d;
        if (lab.dragging) {
          const dx = e.clientX - lab.lastX;
          const dy = e.clientY - lab.lastY;
          if (Math.abs(dx) > 2 || Math.abs(dy) > 2) lab.dragMoved = true;
          lab.yaw += dx * 0.0085;
          lab.pitch = Math.max(-1.35, Math.min(1.35, lab.pitch + dy * 0.0085));
          lab.lastX = e.clientX;
          lab.lastY = e.clientY;
          renderGaussian3DFrame();
          return;
        }
        const hit = hitTest3DOutlier(e.clientX, e.clientY);
        if (hit !== lab.hoveredIdx) {
          lab.hoveredIdx = hit;
          canvas3d.style.cursor = hit >= 0 ? 'pointer' : 'grab';
          renderOutlier3DInspector();
          renderGaussian3DFrame();
        }
      });

      canvas3d.addEventListener('pointerup', function (e) {
        const lab = state.lab3d;
        const wasClick = !lab.dragMoved;
        lab.dragging = false;
        if (wasClick) {
          const hit = hitTest3DOutlier(e.clientX, e.clientY);
          if (hit >= 0) {
            lab.selectedIdx = hit;
            renderOutlier3DInspector();
            renderGaussian3DFrame();
          }
        }
      });

      canvas3d.addEventListener('pointerleave', function () {
        const lab = state.lab3d;
        if (!lab.dragging && lab.hoveredIdx !== -1) {
          lab.hoveredIdx = -1;
          canvas3d.style.cursor = 'grab';
          renderOutlier3DInspector();
          renderGaussian3DFrame();
        }
      });

      canvas3d.addEventListener('wheel', function (e) {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 0.92 : 1.09;
        state.lab3d.zoom = Math.max(0.55, Math.min(2.15, state.lab3d.zoom * factor));
        renderGaussian3DFrame();
      }, { passive: false });
    }

    // 3D Viewport Camera Controls
    $('btn-3d-orbit').addEventListener('click', function () {
      state.lab3d.autoOrbit = !state.lab3d.autoOrbit;
      const btn = $('btn-3d-orbit');
      btn.setAttribute('aria-pressed', state.lab3d.autoOrbit ? 'true' : 'false');
      btn.classList.toggle('active-toggle', state.lab3d.autoOrbit);
      btn.innerHTML = '<span>⟳ Auto-Orbit: ' + (state.lab3d.autoOrbit ? 'On' : 'Off') + '</span>';
    });

    $('btn-3d-zoom-in').addEventListener('click', function () {
      state.lab3d.zoom = Math.min(2.15, state.lab3d.zoom * 1.16);
      renderGaussian3DFrame();
    });

    $('btn-3d-zoom-out').addEventListener('click', function () {
      state.lab3d.zoom = Math.max(0.55, state.lab3d.zoom * 0.86);
      renderGaussian3DFrame();
    });

    $('btn-3d-reset').addEventListener('click', function () {
      state.lab3d.yaw = 0.64;
      state.lab3d.pitch = 0.36;
      state.lab3d.zoom = 1.0;
      renderGaussian3DFrame();
    });

    // 3D Live Sliders
    $('slider-gauss-points').addEventListener('input', function (e) {
      const val = parseInt(e.target.value, 10) || 280;
      state.lab3d.numPoints = val;
      $('val-gauss-points').textContent = String(val);
      initGaussian3DDataset();
    });

    $('slider-outlier-count').addEventListener('input', function (e) {
      const val = parseInt(e.target.value, 10) || 18;
      state.lab3d.numOutliers = val;
      $('val-outlier-count').textContent = String(val);
      initGaussian3DDataset();
    });

    $('slider-outlier-dist').addEventListener('input', function (e) {
      const val = parseFloat(e.target.value) || 3.6;
      state.lab3d.outlierDist = val;
      $('val-outlier-dist').textContent = val.toFixed(1) + 'σ';
      initGaussian3DDataset();
    });

    $('slider-cloud-alpha').addEventListener('input', function (e) {
      const val = parseFloat(e.target.value) || 0.45;
      state.lab3d.cloudAlpha = val;
      $('val-cloud-alpha').textContent = Math.round(val * 100) + '%';
      renderGaussian3DFrame();
    });

    $('btn-roll-3d-outliers').addEventListener('click', function () {
      initGaussian3DDataset();
    });

    $('btn-train-3d-outlier').addEventListener('click', function () {
      trainSelected3DOutlierInRoleplay();
    });

    // Responsive 3D canvas resize
    window.addEventListener('resize', function () {
      if (state.activeView === 'outlier3d') {
        renderGaussian3DFrame();
      }
    });

    // Choosing the Right Estimator (scikit-learn) Presets & Controls
    $('estimator-presets').addEventListener('click', function (e) {
      const chip = e.target.closest('.preset-chip');
      if (!chip) return;
      applyEstimatorPreset(chip.getAttribute('data-preset'));
    });

    function onEstimatorControlChange() {
      state.estimator.presetKey = null;
      state.estimator.sampleSize = $('est-samples').value;
      state.estimator.taskType = $('est-task').value;
      state.estimator.isLabeled = $('est-labeled').value === 'yes';
      state.estimator.fewFeatures = $('est-few-features').value === 'yes';
      renderEstimatorSelector();
    }

    $('est-samples').addEventListener('change', onEstimatorControlChange);
    $('est-task').addEventListener('change', onEstimatorControlChange);
    $('est-labeled').addEventListener('change', onEstimatorControlChange);
    $('est-few-features').addEventListener('change', onEstimatorControlChange);
  }

  /* ==========================================================================
   * BOOTSTRAP
   * ========================================================================== */
  function init() {
    initTheme();
    populateComposerSelects();
    initSpeechRecognition();
    bindEvents();

    // Pre-seed 3D Gaussian Outlier Lab & scikit-learn Estimator Map
    initGaussian3DDataset();
    renderEstimatorSelector();

    // Start with an illustrative Stress Tail sample on Kappa so the heavy-tail curve shines immediately
    state.outlier = Engine.sampleOutlier(state.config.distKey, state.config.dealId, 0.87);
    renderOutlierCurve();
    startOrResetSimulation();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
