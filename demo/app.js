// ============================================================================
// Helmsman Vision — Interactive Product Demonstration Engine
// Zero-dependency modular UI powered by canonical 1,024-row CRM fixture
// ============================================================================

(function () {
  const CRM = window.HELMSMAN_CRM;
  const SCEN = window.HELMSMAN_SCENARIOS;

  // Application State
  const state = {
    tab: 'cockpit',
    persona: 'cso',
    region: 'ALL',
    bu: 'ALL',
    grain: 1,
    theme: 'dark',
    tourActive: false,
    tourStep: 0,
    blackSwanOverride: false,
    painGainFilter: 'ALL',
    hygieneFixed: false,
    selectedMatrixCode: 'G', // Default highlight: Rowland Flight Risk cell
    actionStatus: {}, // actionId -> 'approved' | 'dismissed'
    checklistDone: {},
    channels: SCEN.externalChannels.map((c) => ({ ...c })),
    campaignsReallocated: false,
    // Skills Gym state
    gymScenarioId: 'nordic-cfo',
    gymBlackSwan: true,
    gymTurn: 0,
    gymMessages: [],
    gymScores: { empathy: 68, confidence: 71, listening: 66, tension: 64 },
    gymCoachNote: 'Select a strategic response or type your own reply to rehearse against Anders (Skeptic CFO).',
    // What-If Simulator sliders
    simCoverage: 4.5, // x target
    simWinRate: 21,   // %
    simCallMultiplier: 1.0, // 1.0x weighted quality -> 3.0x raw call blitz
    simReallocateMkt: true,
    // Live HITL Audit Log & Pilot ROI counters
    auditLog: [
      { time: '08:12', actor: 'Validation Gate', type: 'Auto-Clean', detail: 'Quarantined 5 Closed-Lost lines carrying Prob > 0 (£79,240 phantom weighted removed).' },
      { time: '08:14', actor: 'Signal Agent', type: 'External', detail: 'Ingested Reuters DACH Freight Index (-4.2%) with 96% validity score; flagged Macro Override.' }
    ],
    roi: {
      hoursSaved: 42.5,
      dealsProtectedValue: 2310000,
      hygieneIssuesFixed: 5,
      actionsApproved: 0
    },
    activeModalActionId: null,
    selectedFeedback: 'Spot-on timing'
  };

  // Initialize checklist states
  Object.values(SCEN.personas).forEach((p) => {
    p.checklist.forEach((item) => {
      state.checklistDone[item.id] = !!item.done;
    });
  });

  // ==========================================================================
  // Formatting & CRM Computation Helpers
  // ==========================================================================

  function fmtGBP(val, compact = true) {
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (compact) {
      if (abs >= 1e6) return `${sign}£${(abs / 1e6).toFixed(2)}M`;
      if (abs >= 1e3) return `${sign}£${(abs / 1e3).toFixed(0)}k`;
    }
    return `${sign}£${Math.round(abs).toLocaleString('en-GB')}`;
  }

  function trafficClass(pct) {
    if (pct >= 95) return 'green';
    if (pct >= 80) return 'amber';
    return 'red';
  }

  function trafficLabel(pct) {
    if (pct >= 95) return 'On Track';
    if (pct >= 80) return 'Watch / Amber';
    return 'Intervention';
  }

  function computeCRM() {
    const meta = CRM.meta;
    const regIdxFilter = state.region === 'ALL' ? -1 : meta.regions.indexOf(state.region);
    const buIdxFilter = state.bu === 'ALL' ? -1 : meta.bus.indexOf(state.bu);
    const closedLostIdx = meta.stages.indexOf('Closed Lost');
    const grain = state.grain;

    let openTotal = 0;
    let weightedTotal = 0;
    let openCount = 0;
    let lostCount = 0;
    let phantomWeighted = 0;

    const byRegion = meta.regions.map((name) => ({
      name,
      open: 0,
      weighted: 0,
      count: 0,
      target: (meta.regionTargets[name] || 10000000) * grain
    }));

    const byStage = meta.stages.slice(0, 6).map((name) => ({
      name,
      open: 0,
      weighted: 0,
      count: 0
    }));

    const byStream = meta.streams.map((name) => ({
      name,
      open: 0,
      weighted: 0,
      count: 0
    }));

    const oppMap = new Map();

    for (let i = 0; i < CRM.rows.length; i++) {
      const r = CRM.rows[i];
      // [regIdx, areaIdx, buIdx, streamIdx, stageIdx, amt, prob, rep, opp, acct, crmId, closeDt]
      const regIdx = r[0], areaIdx = r[1], buIdx = r[2], streamIdx = r[3], stageIdx = r[4];
      const amt = r[5] * grain;
      const prob = r[6];

      if (regIdxFilter !== -1 && regIdx !== regIdxFilter) continue;
      if (buIdxFilter !== -1 && buIdx !== buIdxFilter) continue;

      if (stageIdx === closedLostIdx) {
        lostCount++;
        if (prob > 0) phantomWeighted += amt * prob;
        continue;
      }

      const w = amt * prob;
      openTotal += amt;
      weightedTotal += w;
      openCount++;

      byRegion[regIdx].open += amt;
      byRegion[regIdx].weighted += w;
      byRegion[regIdx].count++;

      if (stageIdx < 6) {
        byStage[stageIdx].open += amt;
        byStage[stageIdx].weighted += w;
        byStage[stageIdx].count++;
      }

      byStream[streamIdx].open += amt;
      byStream[streamIdx].weighted += w;
      byStream[streamIdx].count++;

      const crmId = r[10];
      if (!oppMap.has(crmId)) {
        oppMap.set(crmId, {
          crmId,
          opp: r[8],
          account: r[9],
          rep: r[7],
          region: meta.regions[regIdx],
          area: meta.areas[areaIdx],
          bu: meta.bus[buIdx],
          stage: meta.stages[stageIdx],
          prob: Math.round(prob * 100),
          amount: 0,
          weighted: 0,
          closeDate: r[11]
        });
      }
      const o = oppMap.get(crmId);
      o.amount += amt;
      o.weighted += w;
    }

    // Compute target cleanly for active filter
    let target = 0;
    if (state.region === 'ALL' && state.bu === 'ALL') {
      target = Object.values(meta.regionTargets).reduce((a, b) => a + b, 0) * grain;
    } else if (state.region !== 'ALL' && state.bu === 'ALL') {
      target = (meta.regionTargets[state.region] || 15000000) * grain;
    } else if (state.region === 'ALL' && state.bu !== 'ALL') {
      target = (meta.buTargets[state.bu] || 10000000) * grain;
    } else {
      const regShare = (meta.regionTargets[state.region] || 15000000) / 47100000;
      target = (meta.buTargets[state.bu] || 10000000) * regShare * grain;
    }

    // Apply Black Swan Macro recalibration if active (reduces EUROPE short-term target by 12% during capex freeze)
    let macroAdjusted = false;
    if (state.blackSwanOverride && (state.region === 'ALL' || state.region === 'EUROPE')) {
      const euReduction = 15200000 * 0.12 * grain * (state.bu === 'ALL' ? 1 : 0.25);
      target -= euReduction;
      byRegion[1].target -= 15200000 * 0.12 * grain;
      macroAdjusted = true;
    }

    const gap = weightedTotal - target;
    const attainment = target > 0 ? (weightedTotal / target) * 100 : 0;
    const coverage = target > 0 ? openTotal / target : 0;

    const topDeals = Array.from(oppMap.values())
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8);

    return {
      openTotal,
      weightedTotal,
      target,
      gap,
      attainment,
      coverage,
      openCount,
      lostCount,
      phantomWeighted,
      macroAdjusted,
      byRegion: state.region === 'ALL' ? byRegion : byRegion.filter((r) => r.name === state.region),
      byStage,
      byStream,
      topDeals
    };
  }

  function showToast(title, detail) {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<div style="font-weight:700;margin-bottom:2px;">${title}</div><div style="color:var(--text-secondary);font-size:11.5px;">${detail}</div>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3800);
  }

  function logAudit(actor, type, detail) {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    state.auditLog.unshift({ time, actor, type, detail });
  }

  // ==========================================================================
  // SVG Micro-Charts (Zero External Dependencies)
  // ==========================================================================

  function svgSparkline(points, color) {
    const w = 112, h = 32;
    const max = Math.max(...points), min = Math.min(...points);
    const range = Math.max(max - min, 1);
    const coords = points.map((p, i) => {
      const x = (i / (points.length - 1)) * (w - 6) + 3;
      const y = h - 4 - ((p - min) / range) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const areaPath = `M 3,${h} L ${coords.join(' L ')} L ${w - 3},${h} Z`;
    return `
      <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" aria-hidden="true">
        <path d="${areaPath}" fill="${color}" fill-opacity="0.14"/>
        <polyline points="${coords.join(' ')}" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
  }

  function svgStageFunnel(stages) {
    const maxOpen = Math.max(...stages.map((s) => s.open), 1);
    return stages
      .map((s, idx) => {
        const pct = Math.max((s.open / maxOpen) * 100, 5);
        const wPct = Math.max((s.weighted / maxOpen) * 100, 2);
        const colors = ['#38bdf8', '#22d3ee', '#00c2d4', '#0ea5e9', '#10b981', '#34d399'];
        return `
          <div style="margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
              <span style="font-weight:600;color:var(--text-primary);">${s.name} <span style="color:var(--text-muted);font-weight:500;">(${s.count})</span></span>
              <span class="num" style="color:var(--text-secondary);"><strong>${fmtGBP(s.open)}</strong> <span style="color:var(--text-muted);">• w: ${fmtGBP(s.weighted)}</span></span>
            </div>
            <div style="height:12px;background:var(--bg-input);border-radius:6px;overflow:hidden;position:relative;border:1px solid var(--border-subtle);">
              <div style="width:${pct.toFixed(1)}%;height:100%;background:${colors[idx]};opacity:0.28;border-radius:6px;"></div>
              <div style="position:absolute;top:0;left:0;width:${wPct.toFixed(1)}%;height:100%;background:${colors[idx]};border-radius:6px;"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function svgProjectionChart(baselineArr, projectedArr, targetVal) {
    const w = 520, h = 190, padL = 48, padR = 16, padT = 16, padB = 28;
    const cw = w - padL - padR, ch = h - padT - padB;
    const maxV = Math.max(targetVal * 1.18, ...projectedArr, ...baselineArr);
    const months = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6'];

    const xAt = (i) => padL + (i / (months.length - 1)) * cw;
    const yAt = (v) => padT + ch - (v / maxV) * ch;

    const baseLine = baselineArr.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
    const projLine = projectedArr.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
    const projArea = `M ${xAt(0).toFixed(1)},${(padT + ch).toFixed(1)} L ${projLine} L ${xAt(months.length - 1).toFixed(1)},${(padT + ch).toFixed(1)} Z`;
    const targetY = yAt(targetVal).toFixed(1);

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;">
        <!-- Horizontal grid -->
        ${[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = (padT + ch * (1 - t)).toFixed(1);
          const lbl = fmtGBP(maxV * t);
          return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1"/>
                  <text x="${padL - 6}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="var(--text-muted)">${lbl}</text>`;
        }).join('')}

        <!-- Target line -->
        <line x1="${padL}" y1="${targetY}" x2="${w - padR}" y2="${targetY}" stroke="var(--amber)" stroke-width="1.5" stroke-dasharray="5 4"/>
        <text x="${w - padR}" y="${Number(targetY) - 5}" text-anchor="end" font-size="10" font-weight="700" fill="var(--amber)">Target ${fmtGBP(targetVal)}</text>

        <!-- Baseline dashed -->
        <polyline points="${baseLine}" fill="none" stroke="var(--text-muted)" stroke-width="2" stroke-dasharray="4 4"/>

        <!-- Projected area & line -->
        <path d="${projArea}" fill="var(--accent)" fill-opacity="0.14"/>
        <polyline points="${projLine}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Dots & X labels -->
        ${months.map((m, i) => `
          <circle cx="${xAt(i).toFixed(1)}" cy="${yAt(projectedArr[i]).toFixed(1)}" r="4" fill="var(--accent)" stroke="var(--bg-surface)" stroke-width="2"/>
          <text x="${xAt(i).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">${m}</text>
        `).join('')}
      </svg>
    `;
  }

  // ==========================================================================
  // View 1: Morning Cockpit & Action Engine (Phase 1 MVP)
  // ==========================================================================

  function renderCockpit() {
    const data = computeCRM();
    const persona = SCEN.personas[state.persona];
    const tClass = trafficClass(data.attainment);
    const tLabel = trafficLabel(data.attainment);

    const visibleActions = SCEN.actions.filter((a) => a.personas.includes(state.persona));
    const pendingCount = visibleActions.filter((a) => !state.actionStatus[a.id]).length;
    document.getElementById('navPendingBadge').textContent = pendingCount;

    const anom = CRM.anomalies;

    const dynamicGreeting = state.persona === 'cso'
      ? `Good morning. ${state.region === 'ALL' ? 'Global' : state.region} weighted pipeline is at ${data.attainment.toFixed(1)}% of target (${data.gap >= 0 ? '+' : ''}${fmtGBP(data.gap)} GAP)${data.macroAdjusted ? ' with Black Swan macro recalibration active' : ''}. ${pendingCount} forced decision${pendingCount === 1 ? '' : 's'} ${pendingCount === 1 ? 'is' : 'are'} ready for your sign-off.`
      : persona.greeting;

    return `
      <div class="page-header">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span class="badge cyan">Phase 1 Core MVP</span>
            <span class="badge neutral">Active View: ${persona.name}</span>
            ${data.macroAdjusted ? '<span class="badge green">✓ Black Swan Macro Recalibration Active</span>' : ''}
          </div>
          <h1 class="page-title">Morning Steering Cockpit &amp; Action Engine</h1>
          <p class="page-subtitle">${dynamicGreeting}</p>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm" id="jumpGymBtn">Launch Skills Gym →</button>
          <button class="btn btn-primary btn-sm" id="autoHygieneBtn">${state.hygieneFixed ? '✓ CRM Hygiene Drafted' : '⚡ Clean CRM Anomalies'}</button>
        </div>
      </div>

      <!-- KPI Strip -->
      <section class="grid-4">
        <div class="kpi-card ${tClass}">
          <div class="kpi-top">
            <span class="kpi-label">Weighted Pipeline vs Target</span>
            <span class="badge ${tClass}"><span class="traffic-dot ${tClass}"></span> ${tLabel}</span>
          </div>
          <div class="kpi-value num">${fmtGBP(data.weightedTotal)}</div>
          <div class="kpi-meta">
            <span>Target: <strong class="num">${fmtGBP(data.target)}</strong></span>
            <span class="num" style="font-weight:800;color:var(--${tClass});">${data.attainment.toFixed(1)}%</span>
          </div>
        </div>

        <div class="kpi-card ${data.gap >= 0 ? 'green' : 'red'}">
          <div class="kpi-top">
            <span class="kpi-label">Revenue GAP (Current − Target)</span>
            <span class="badge ${data.gap >= 0 ? 'green' : 'red'}">${data.gap >= 0 ? 'Surplus' : 'Action Needed'}</span>
          </div>
          <div class="kpi-value num" style="color:var(--${data.gap >= 0 ? 'green' : 'red'});">${data.gap >= 0 ? '+' : ''}${fmtGBP(data.gap)}</div>
          <div class="kpi-meta">
            <span>Open Pipeline: <strong class="num">${fmtGBP(data.openTotal)}</strong></span>
            <span class="num">${data.openCount} active lines</span>
          </div>
        </div>

        <div class="kpi-card ${data.coverage >= 3.5 ? 'green' : 'amber'}">
          <div class="kpi-top">
            <span class="kpi-label">Pipeline Coverage Ratio</span>
            <span class="badge cyan">Target ≥ 3.5×</span>
          </div>
          <div class="kpi-value num">${data.coverage.toFixed(2)}×</div>
          <div class="kpi-meta">
            <span>Phantom Lost Stripped</span>
            <span class="num" style="color:var(--green);font-weight:700;">-${fmtGBP(data.phantomWeighted, false)}</span>
          </div>
        </div>

        <div class="kpi-card ${pendingCount === 0 ? 'green' : 'amber'}">
          <div class="kpi-top">
            <span class="kpi-label">HITL Forced Decisions Today</span>
            <span class="badge ${pendingCount === 0 ? 'green' : 'amber'}">${pendingCount} Pending</span>
          </div>
          <div class="kpi-value num">${state.roi.actionsApproved} <span style="font-size:14px;font-weight:600;color:var(--text-muted);">approved</span></div>
          <div class="kpi-meta">
            <span>Every insight ends in a draft</span>
            <span style="color:var(--accent);font-weight:700;">HITL Verified</span>
          </div>
        </div>
      </section>

      <!-- Main Grid: Forced Binary Decisions + Right Rail -->
      <section class="grid-main-side">
        <!-- Left: Forced Binary Action Engine -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">⚡ Morning Action Engine — Forced Binary Choices (No Passive Dashboards)</h2>
              <p class="card-sub">Synthesized across CRM, M365, Support, Finance &amp; External News • Click any action to edit &amp; sign off</p>
            </div>
            <span class="badge cyan">${visibleActions.length} Cards</span>
          </div>

          <div class="action-stack">
            ${visibleActions.map((act) => {
              const status = state.actionStatus[act.id];
              const isResolved = !!status;
              return `
                <article class="action-card ${act.urgency} ${isResolved ? 'resolved' : ''}">
                  <div class="action-card-top">
                    <div class="action-tags">
                      <span class="badge ${act.urgency === 'urgent' ? 'red' : act.urgency === 'warning' ? 'amber' : 'green'}">${act.ruleTag}</span>
                      ${status === 'approved' ? '<span class="badge green">✓ Approved &amp; Logged</span>' : ''}
                      ${status === 'dismissed' ? '<span class="badge neutral">Route Kept / Snoozed</span>' : ''}
                    </div>
                    <span class="action-impact num">${act.impact}</span>
                  </div>
                  <h3 class="action-title">${act.title}</h3>
                  <p class="action-body">${act.body}</p>
                  <div class="evidence-row">
                    ${act.evidence.map((e) => `<span class="evidence-chip"><strong>${e.src}:</strong> ${e.ref}</span>`).join('')}
                  </div>
                  <div class="binary-bar">
                    <div class="binary-choices">
                      <button class="btn btn-primary btn-sm open-draft-btn" data-id="${act.id}">
                        ${status === 'approved' ? 'View Executed Draft' : `Option A: ${act.optionA}`}
                      </button>
                      ${!isResolved ? `<button class="btn btn-ghost btn-sm dismiss-act-btn" data-id="${act.id}">Option B: ${act.optionB}</button>` : ''}
                    </div>
                    <span style="font-size:11px;color:var(--text-muted);">Human Approval Gate</span>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Right Rail: Ducks in a Line Checklist + Data Validation Gate -->
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">📋 ${persona.checklistTitle}</h2>
                <p class="card-sub">AI pre-sniffed CRM &amp; M365 so you walk into every meeting prepared</p>
              </div>
            </div>
            <div>
              ${persona.checklist.map((item) => {
                const checked = !!state.checklistDone[item.id];
                return `
                  <label class="checklist-item ${checked ? 'done' : ''}">
                    <input type="checkbox" class="chk-toggle" data-id="${item.id}" ${checked ? 'checked' : ''} />
                    <div>
                      <div class="chk-title">${item.title}</div>
                      <div class="chk-sub">${item.sub}</div>
                    </div>
                  </label>
                `;
              }).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">🛡️ Data Validation Gate (Live Fixture Audit)</h2>
                <p class="card-sub">Source: <code>Customer Test 20250304.xlsx</code> (1,024 rows)</p>
              </div>
              <span class="badge ${state.hygieneFixed ? 'green' : 'amber'}">${state.hygieneFixed ? 'Clean' : '5 Rules Flagged'}</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;">
              <div style="display:flex;justify-content:space-between;padding:7px 9px;background:var(--bg-surface-2);border-radius:8px;">
                <span><strong>Closed Lost</strong> with Prob &gt; 0 (auto-excluded)</span>
                <span class="badge green num">5 rows • -£79,240</span>
              </div>
              <div style="display:flex;justify-content:space-between;padding:7px 9px;background:var(--bg-surface-2);border-radius:8px;">
                <span><strong>ProbAnomaly</strong> (Qualified ≥ 60%)</span>
                <span class="badge ${state.hygieneFixed ? 'green' : 'amber'} num">${anom.probAnomalies.length} deals</span>
              </div>
              <div style="display:flex;justify-content:space-between;padding:7px 9px;background:var(--bg-surface-2);border-radius:8px;">
                <span>Missing <strong>FY Qtr</strong> / <strong>Country</strong></span>
                <span class="badge ${state.hygieneFixed ? 'green' : 'amber'} num">${anom.missingFyQtr} / ${anom.missingCountry}</span>
              </div>
              <div style="display:flex;justify-content:space-between;padding:7px 9px;background:var(--bg-surface-2);border-radius:8px;">
                <span>Improbable Close Dates (out to 2036)</span>
                <span class="badge ${state.hygieneFixed ? 'green' : 'red'} num">${anom.farCloseDates.length} lines</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Bottom Row: Regional GAP Breakdown + Stage Funnel -->
      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🌍 Regional GAP &amp; Traffic Light Drill-Down</h2>
              <p class="card-sub">Click any region row to filter the entire cockpit live</p>
            </div>
            ${state.region !== 'ALL' ? '<button class="btn btn-ghost btn-sm" id="resetRegionBtn">Show Global</button>' : ''}
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Region</th>
                <th>Weighted</th>
                <th>Target</th>
                <th>GAP</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${data.byRegion.map((r) => {
                const pct = r.target > 0 ? (r.weighted / r.target) * 100 : 0;
                const tc = trafficClass(pct);
                const g = r.weighted - r.target;
                return `
                  <tr class="region-drill-row" data-region="${r.name}" style="cursor:pointer;">
                    <td>
                      <strong>${r.name}</strong>
                      <div class="progress-track" style="margin-top:5px;width:110px;">
                        <div class="progress-fill ${tc}" style="width:${Math.min(pct, 100).toFixed(1)}%;"></div>
                      </div>
                    </td>
                    <td class="num"><strong>${fmtGBP(r.weighted)}</strong></td>
                    <td class="num">${fmtGBP(r.target)}</td>
                    <td class="num" style="color:var(--${g >= 0 ? 'green' : 'red'});font-weight:700;">${g >= 0 ? '+' : ''}${fmtGBP(g)}</td>
                    <td><span class="badge ${tc}"><span class="traffic-dot ${tc}"></span> ${pct.toFixed(1)}%</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📊 Pipeline Progression Funnel (Open vs. Weighted)</h2>
              <p class="card-sub">Real stage distribution from canonical CRM fixture (Closed Lost excluded)</p>
            </div>
          </div>
          ${svgStageFunnel(data.byStage)}
        </div>
      </section>

      <!-- Top Active Deals Table -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🎯 Top Priority Deals in Current Scope</h2>
            <p class="card-sub">Direct from <code>Customer Test 20250304.xlsx</code> • Launch a deal directly into the Skills Gym</p>
          </div>
          <span class="badge neutral">${data.topDeals.length} Highest Value</span>
        </div>
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Opportunity</th>
                <th>Account</th>
                <th>Owner</th>
                <th>Region / Area</th>
                <th>Stage</th>
                <th>Amount</th>
                <th>Prob</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${data.topDeals.map((d) => `
                <tr>
                  <td><strong>${d.opp}</strong><div style="font-size:10.5px;color:var(--text-muted);">${d.crmId}</div></td>
                  <td>${d.account}</td>
                  <td>${d.rep}</td>
                  <td>${d.region} <span style="color:var(--text-muted);">• ${d.area}</span></td>
                  <td><span class="badge ${d.stage === 'Negotiate to Win' ? 'green' : d.stage === 'Prepare & Bid' ? 'cyan' : 'neutral'}">${d.stage}</span></td>
                  <td class="num"><strong>${fmtGBP(d.amount)}</strong></td>
                  <td class="num">${d.prob}%</td>
                  <td><button class="btn btn-ghost btn-sm rehearse-deal-btn" data-opp="${d.opp}">Rehearse</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // View 2: External Intelligence, Black Swan & Pain/Gain Radar (Phase 2)
  // ==========================================================================

  function renderIntelligence() {
    const filteredAccounts = SCEN.painGainAccounts.filter(
      (a) => state.painGainFilter === 'ALL' || a.classification === state.painGainFilter
    );

    return `
      <div class="page-header">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span class="badge cyan">Phase 2 Differentiator</span>
            <span class="badge purple">Self-Validating Signal Loop</span>
          </div>
          <h1 class="page-title">External Intelligence, Black Swan Override &amp; Pain/Gain Radar</h1>
          <p class="page-subtitle">Anticipatory market signals validated for reliability — separating external macro shocks from seller performance</p>
        </div>
      </div>

      <!-- Black Swan Override Banner -->
      <section class="blackswan-banner ${state.blackSwanOverride ? 'override-active' : ''}">
        <div style="max-width:780px;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
            <span class="badge ${state.blackSwanOverride ? 'green' : 'amber'}">${state.blackSwanOverride ? '✓ OVERRIDE ACTIVE — EXPECTATIONS RECALIBRATED' : '⚠ BLACK SWAN MACRO SIGNAL DETECTED'}</span>
            <span class="badge neutral">Reuters • Freight Index • Validity 96%</span>
          </div>
          <h2 style="margin:0 0 6px;font-size:17px;">DACH &amp; Nordic Industrial Capex Pause — Early Cycle Hesitancy Across Shipping &amp; Manufacturing</h2>
          <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">
            ${state.blackSwanOverride
              ? 'Helmsman has recalibrated EUROPE short-term Q4 expectations (-12% macro buffer) across the Cockpit, suppressed automated "underperformance" pressure alerts, and shifted rep talk-tracks to Pain ("Save Money / Fast Payback"). Team burnout risk dropped from High to Low.'
              : 'Your EUROPE team is at 78.0% of plan, but external Reuters & freight data show an industry-wide 6-week capex pause — NOT a seller effort failure. Standard CRM dashboards would punish your reps and trigger disengagement. Toggle Macro Override to recalibrate expectations.'}
          </p>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;">
          <button class="switch-pill ${state.blackSwanOverride ? 'on' : ''}" id="blackSwanToggleBtn">
            <span class="switch-track"></span>
            <span>${state.blackSwanOverride ? 'Macro Override ON' : 'Activate Macro Override'}</span>
          </button>
          <span style="font-size:11px;color:var(--text-muted);">Live-updates Cockpit GAP &amp; Traffic Lights</span>
        </div>
      </section>

      <!-- Pain vs Gain Customer Intelligence -->
      <section class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">🧭 Customer Intelligence — Pain (Save Money) vs. Gain (Gain Money) Classifier</h2>
            <p class="card-sub">Just-in-time external signal classification mapped directly onto your active CRM opportunities</p>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-sm ${state.painGainFilter === 'ALL' ? 'btn-primary' : 'btn-ghost'} pg-filter" data-pg="ALL">All (6)</button>
            <button class="btn btn-sm ${state.painGainFilter === 'PAIN' ? 'btn-primary' : 'btn-ghost'} pg-filter" data-pg="PAIN">Pain: Save Money</button>
            <button class="btn btn-sm ${state.painGainFilter === 'GAIN' ? 'btn-primary' : 'btn-ghost'} pg-filter" data-pg="GAIN">Gain: Expansion</button>
          </div>
        </div>
        <div class="grid-3" style="margin-bottom:0;">
          ${filteredAccounts.map((acc) => {
            const isPain = acc.classification === 'PAIN';
            const color = isPain ? 'var(--amber)' : 'var(--accent)';
            return `
              <div class="signal-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                  <div>
                    <span class="badge ${isPain ? 'amber' : 'cyan'}" style="margin-bottom:4px;">${acc.tag}</span>
                    <div style="font-weight:700;font-size:14px;">${acc.account} <span style="color:var(--text-muted);font-weight:500;">(${acc.opp})</span></div>
                    <div style="font-size:11px;color:var(--text-muted);">${acc.region} • <strong class="num" style="color:var(--text-primary);">${fmtGBP(acc.value)}</strong></div>
                  </div>
                  <div>${svgSparkline(acc.sparkline, color)}</div>
                </div>
                <p style="margin:2px 0;font-size:12px;color:var(--text-secondary);">${acc.headline}</p>
                <div style="margin-top:auto;padding-top:8px;border-top:1px dashed var(--border-subtle);font-size:11.5px;">
                  <strong style="color:var(--accent);">Helmsman Play:</strong> ${acc.action}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Bottom Split: Cross-Dept Early Warning + Jazz Channel Filter -->
      <section class="grid-main-side">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔔 Cross-Department Early Warning Feed (Rules #10–#18)</h2>
              <p class="card-sub">Catches Finance cancellations, Support P1 bugs, Fulfillment shipments &amp; Competitor web campaigns</p>
            </div>
            <span class="badge red">2 Urgent ($$$)</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:9px;">
            ${SCEN.crossDeptAlerts.map((al) => `
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:11px 12px;background:var(--bg-surface-2);border:1px solid var(--border-subtle);border-left:3px solid var(--${al.severity});border-radius:10px;">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
                    <span class="badge ${al.severity}">${al.rule}</span>
                    <span class="badge neutral">${al.dept}</span>
                    <strong style="font-size:12.5px;">${al.account}</strong>
                  </div>
                  <div style="font-size:12.5px;color:var(--text-secondary);">${al.msg}</div>
                </div>
                <span class="badge ${al.severity}" style="flex-shrink:0;">${al.score}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🎷 Personal Signal Channels ("Jazz Channel" Filter)</h2>
              <p class="card-sub">Grammarly-style relevance gate: keeps Competitive Edge, blocks Noise overload</p>
            </div>
          </div>
          <p style="font-size:12px;color:var(--text-secondary);margin-top:0;">
            Every user curates their own intelligence feed. Helmsman scores each source on whether it gives a <strong>competitive edge</strong> for your specific territory or creates noise.
          </p>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${state.channels.map((ch, idx) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;background:var(--bg-surface-2);border:1px solid var(--border-subtle);border-radius:10px;">
                <div>
                  <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);">${ch.label}</div>
                  <div style="font-size:11px;color:var(--text-muted);">Edge Score: <strong class="num">${ch.edgeScore}/100</strong> • ${ch.status}</div>
                </div>
                <button class="channel-pill ${ch.active ? 'active' : ''} toggle-channel-btn" data-idx="${idx}">
                  ${ch.active ? '✓ Subscribed' : '+ Enable'}
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // View 3: People Stewardship — 3x3 Matrix & Drive vs. Drag (Phase 2)
  // ==========================================================================

  function renderStewardship() {
    const selectedCell = SCEN.matrix3x3.find((c) => c.code === state.selectedMatrixCode) || SCEN.matrix3x3[6];

    return `
      <div class="page-header">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span class="badge cyan">Human-Centric Moat</span>
            <span class="badge green">EU AI Act &amp; GDPR Human-Review Guardrail</span>
          </div>
          <h1 class="page-title">People Stewardship — 3×3 Matrix &amp; Drive vs. Drag</h1>
          <p class="page-subtitle">Separates seller skill from manager quality, burnout &amp; ramp — inspired by Gartner Q3 2022 (1.7× quota / 10× lower attrition)</p>
        </div>
      </div>

      <!-- Gartner Benchmark Strip -->
      <section class="grid-3">
        <div class="kpi-card green">
          <div class="kpi-top"><span class="kpi-label">Low-Drag Sellers (Gartner Benchmark)</span><span class="badge green">Drive &gt; Drag</span></div>
          <div class="kpi-value num">1.7× Quota</div>
          <div class="kpi-meta"><span>57% of org currently Low-Drag</span><span style="color:var(--green);font-weight:700;">7% job hunting</span></div>
        </div>
        <div class="kpi-card red">
          <div class="kpi-top"><span class="kpi-label">High-Drag Sellers (Manager / Tool Friction)</span><span class="badge red">Attrition Risk</span></div>
          <div class="kpi-value num">10× Attrition</div>
          <div class="kpi-meta"><span>16 reps flagged under Weak-Manager drag</span><span style="color:var(--red);font-weight:700;">70% job hunting</span></div>
        </div>
        <div class="kpi-card amber">
          <div class="kpi-top"><span class="kpi-label">Cost of Losing vs. Reassigning Manager</span><span class="badge amber">CFO Math</span></div>
          <div class="kpi-value num">£185k vs £0</div>
          <div class="kpi-meta"><span>Avg enterprise rep replacement cost</span><span style="color:var(--accent);font-weight:700;">Save 50%+ via coaching</span></div>
        </div>
      </section>

      <!-- 3x3 Interactive Matrix + Selected Cell Playbook -->
      <section class="grid-main-side">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🧩 Interactive 3×3 Manager × Seller Matrix (111 Active Reps)</h2>
              <p class="card-sub">Direct from <code>USE CASE SPECIFICATION.xlsx</code> Row 52 • Click any cell (A–I) to inspect playbook</p>
            </div>
            <span class="badge cyan">Click Cells A–I</span>
          </div>

          <div class="matrix-grid">
            <div></div>
            <div class="matrix-head">High Performer</div>
            <div class="matrix-head">Medium Performer</div>
            <div class="matrix-head">Low Performer</div>

            ${['Strong Manager', 'Medium Manager', 'Weak Manager'].map((mgrLabel, rIdx) => {
              const rowCells = SCEN.matrix3x3.slice(rIdx * 3, rIdx * 3 + 3);
              return `
                <div class="matrix-row-label">${mgrLabel}</div>
                ${rowCells.map((c) => `
                  <button class="matrix-cell tone-${c.tone} ${c.code === selectedCell.code ? 'selected' : ''}" data-code="${c.code}">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <span class="matrix-code">CELL ${c.code}</span>
                      <span class="traffic-dot ${c.tone}"></span>
                    </div>
                    <div class="matrix-count num">${c.count} <span style="font-size:11px;font-weight:500;color:var(--text-muted);">reps</span></div>
                    <div class="matrix-tag">${c.label}</div>
                  </button>
                `).join('')}
              `;
            }).join('')}
          </div>
        </div>

        <!-- Selected Cell Diagnostic & Prescriptive Playbook -->
        <div class="card" style="display:flex;flex-direction:column;gap:12px;">
          <div class="card-header" style="margin-bottom:0;">
            <div>
              <span class="badge ${selectedCell.tone}" style="margin-bottom:5px;">CELL ${selectedCell.code} • ${selectedCell.mgr} × ${selectedCell.rep}</span>
              <h2 class="card-title">${selectedCell.label}</h2>
            </div>
            <span class="kpi-value num" style="font-size:22px;">${selectedCell.count}</span>
          </div>
          <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">${selectedCell.summary}</p>

          <div style="background:var(--bg-surface-2);border:1px solid var(--border-subtle);border-radius:10px;padding:12px;">
            <div style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--accent);margin-bottom:6px;">Sample Reps in This Cohort (Real CRM Fixture)</div>
            <div style="display:flex;flex-direction:column;gap:5px;font-size:12px;">
              ${selectedCell.reps.map((r) => `<div>• <strong>${r}</strong></div>`).join('')}
            </div>
          </div>

          <div style="background:var(--accent-soft);border:1px solid var(--border-strong);border-radius:10px;padding:12px;">
            <div style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--accent);margin-bottom:4px;">Prescriptive Helmsman Playbook</div>
            <div style="font-size:12.5px;color:var(--text-primary);">${selectedCell.playbook}</div>
          </div>

          <div style="margin-top:auto;display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="matrixAssignGymBtn">Assign Skills Gym Drill</button>
            <button class="btn btn-secondary btn-sm" id="matrixDraftBtn">Generate HR-Safe Review Draft</button>
          </div>
        </div>
      </section>

      <!-- Quartile Decomposition & EU AI Act Guardrail -->
      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔬 Top &amp; Bottom Quartile Root-Cause Split</h2>
              <p class="card-sub">Why generic CRM leaderboards fail — identical quota numbers hide completely different root causes</p>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;font-size:12.5px;">
            <div style="padding:11px;border-radius:10px;background:var(--bg-surface-2);border-left:3px solid var(--green);">
              <strong>Top Quartile (28 reps):</strong> 14 Exceeding BAU • <strong>8 Comfort Selling</strong> (redeploy to complex whales) • <strong style="color:var(--red);">6 Effortless Flight Risk</strong> (switch line manager now).
            </div>
            <div style="padding:11px;border-radius:10px;background:var(--bg-surface-2);border-left:3px solid var(--amber);">
              <strong>Bottom Quartile (21 reps):</strong> <strong>8 Hard Territory / Ramping</strong> (enroll in Skills Gym) • <strong>7 Demotivated by Manager Drag</strong> (reassign manager — 50%+ saved) • <strong>6 Habitual Low Effort</strong> (evidence-backed HR review).
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔒 Subordinate-Signal Diagnostics ("Black Folder" — GDPR Mode)</h2>
              <p class="card-sub">Detects leadership drag from team-level behavior — strictly explainable, zero automated HR actions</p>
            </div>
            <span class="badge green">HITL Mandatory</span>
          </div>
          <p style="margin:0 0 10px;font-size:12.5px;color:var(--text-secondary);">
            Instead of grading a manager solely on what they self-report upward, Helmsman aggregates pseudonymized team signals: co-visit frequency, 1:1 follow-through, and pod-wide disengagement clusters.
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <span class="evidence-chip"><strong>EU AI Act:</strong> Advisory Only</span>
            <span class="evidence-chip"><strong>Privacy:</strong> Pseudonymized Aggregates</span>
            <span class="evidence-chip"><strong>Execution:</strong> Human CSO + HR Sign-Off</span>
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // View 4: Interactive "Skills Gym" — Web AI Roleplay (Phase 3 -> Phase 4 VR)
  // ==========================================================================

  function initGymScenario(scenarioId) {
    state.gymScenarioId = scenarioId;
    const sc = SCEN.gymScenarios.find((s) => s.id === scenarioId) || SCEN.gymScenarios[0];
    state.gymTurn = 0;
    state.gymScores = { empathy: 68, confidence: 71, listening: 66, tension: 64 };
    state.gymMessages = [];
    if (state.gymBlackSwan) {
      state.gymMessages.push({ role: 'system', text: sc.blackSwanEvent });
    }
    state.gymMessages.push({ role: 'customer', sender: `${sc.personaName} (${sc.challengerType})`, text: sc.opening });
    state.gymCoachNote = `Focus: ${sc.neuroFocus}. Pick a Challenger tactic below or type your own response.`;
  }

  function renderGym() {
    const sc = SCEN.gymScenarios.find((s) => s.id === state.gymScenarioId) || SCEN.gymScenarios[0];
    if (state.gymMessages.length === 0) initGymScenario(sc.id);
    const activeTurn = sc.turns[state.gymTurn];
    const completed = !activeTurn;
    const avgScore = Math.round((state.gymScores.empathy + state.gymScores.confidence + state.gymScores.listening + state.gymScores.tension) / 4);

    return `
      <div class="page-header">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span class="badge green">Phase 3 Web AI Roleplay (Zero Headset Friction)</span>
            <span class="badge neutral">Phase 4: Optional VR Edition</span>
          </div>
          <h1 class="page-title">Interactive "Skills Gym" — Challenger &amp; Black Swan Simulator</h1>
          <p class="page-subtitle">FIFA-style tactical replay of your real stalled CRM deals with live NeuroSales behavioral scoring (Data → Training → Performance)</p>
        </div>
      </div>

      <section class="gym-layout">
        <!-- Left: Scenario Picker & Modifiers -->
        <div class="card" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <h2 class="card-title" style="margin-bottom:4px;">🎮 Select Replay Scenario</h2>
            <p class="card-sub">Linked directly to live CRM deals &amp; 3×3 coaching gaps</p>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${SCEN.gymScenarios.map((item) => `
              <button class="matrix-cell ${item.id === sc.id ? 'selected' : ''}" data-gym-id="${item.id}" style="padding:10px 12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
                  <span class="badge cyan" style="font-size:9.5px;padding:1px 6px;">${item.role}</span>
                  <span style="font-size:10px;color:var(--text-muted);">${item.challengerType}</span>
                </div>
                <div style="font-size:12.5px;font-weight:700;color:var(--text-primary);">${item.title}</div>
                <div style="font-size:11px;color:var(--text-muted);">${item.dealRef}</div>
              </button>
            `).join('')}
          </div>

          <div style="padding-top:10px;border-top:1px solid var(--border-subtle);">
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:8px;">Unknown Factor / Stress Modifier</div>
            <button class="switch-pill ${state.gymBlackSwan ? 'on' : ''}" id="gymBlackSwanToggle" style="width:100%;justify-content:space-between;">
              <span>Inject Black Swan Curveball</span>
              <span class="switch-track"></span>
            </button>
          </div>

          <div style="margin-top:auto;background:var(--bg-surface-2);border:1px solid var(--border-subtle);border-radius:10px;padding:10px;font-size:11.5px;color:var(--text-secondary);">
            <strong>Behavioral ROI Loop:</strong> Completing this drill logs telemetry directly onto <code>${sc.dealRef}</code> and tracks win-rate lift across your 30-seat pilot.
          </div>
        </div>

        <!-- Center: Live Roleplay Conversation Stage -->
        <div class="chat-stage">
          <div class="chat-header">
            <div>
              <div style="font-size:13.5px;font-weight:700;">${sc.personaName}</div>
              <div style="font-size:11px;color:var(--text-muted);">${sc.challengerType} • ${sc.dealRef}</div>
            </div>
            <div style="display:flex;gap:6px;">
              <span class="badge ${completed ? 'green' : 'cyan'}">${completed ? 'Session Complete' : `Turn ${state.gymTurn + 1} of ${sc.turns.length}`}</span>
              <button class="btn btn-ghost btn-sm" id="gymResetBtn">↺ Replay</button>
            </div>
          </div>

          <div class="chat-messages" id="gymMessagesBox">
            ${state.gymMessages.map((m) => {
              if (m.role === 'system') return `<div class="msg system">${m.text}</div>`;
              return `
                <div class="msg ${m.role}">
                  <div class="msg-sender">${m.role === 'rep' ? 'You (Helmsman Trainee)' : m.sender}</div>
                  <div>${m.text}</div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="chat-controls">
            ${!completed ? `
              <div style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:var(--text-muted);">Choose a Tactical Response (or type custom below):</div>
              <div class="tactic-choices">
                ${activeTurn.options.map((opt, idx) => `
                  <button class="tactic-btn" data-opt-idx="${idx}">
                    <span class="tactic-key">${opt.key}</span>
                    <div>
                      <div style="font-weight:700;font-size:11.5px;color:var(--accent);margin-bottom:2px;">${opt.style}</div>
                      <div style="font-size:12px;color:var(--text-primary);">${opt.text}</div>
                    </div>
                  </button>
                `).join('')}
              </div>
              <form class="chat-input-row" id="gymCustomForm">
                <input type="text" id="gymCustomInput" class="chat-input" placeholder="Or type your own spoken/written counter-move..." />
                <button type="submit" class="btn btn-primary btn-sm">Send</button>
              </form>
            ` : `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 4px;">
                <div>
                  <strong style="color:var(--green);">✓ Tactical Replay Logged — Overall Readiness: ${avgScore}%</strong>
                  <div style="font-size:11.5px;color:var(--text-secondary);">Telemetry linked to CRM deal &amp; manager coaching matrix.</div>
                </div>
                <button class="btn btn-primary btn-sm" id="gymResetBtn2">Replay Another Angle</button>
              </div>
            `}
          </div>
        </div>

        <!-- Right: Live Behavioral Telemetry -->
        <div class="card" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <h2 class="card-title" style="margin-bottom:2px;">📈 Live Behavioral Telemetry</h2>
            <p class="card-sub">NeuroSales &amp; Challenger real-time scoring</p>
          </div>

          <div style="text-align:center;padding:12px;background:var(--bg-surface-2);border-radius:12px;border:1px solid var(--border-subtle);">
            <div style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:var(--text-muted);">Composite Call Score</div>
            <div class="kpi-value num" style="color:var(--${avgScore >= 80 ? 'green' : avgScore >= 65 ? 'accent' : 'amber'});margin-top:2px;">${avgScore}%</div>
          </div>

          <div>
            ${[
              { label: 'Empathy', val: state.gymScores.empathy },
              { label: 'Confidence', val: state.gymScores.confidence },
              { label: 'Active Listening', val: state.gymScores.listening },
              { label: 'Challenger Tension', val: state.gymScores.tension }
            ].map((g) => {
              const c = g.val >= 80 ? 'green' : g.val >= 60 ? '' : 'red';
              return `
                <div class="gauge-row">
                  <div class="gauge-label-row">
                    <span>${g.label}</span>
                    <span class="num" style="color:var(--${c || 'accent'});">${g.val}%</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill ${c}" style="width:${g.val}%;"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div style="background:var(--accent-soft);border:1px solid var(--border-strong);border-radius:10px;padding:12px;margin-top:auto;">
            <div style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--accent);margin-bottom:4px;">AI Coach Whisper</div>
            <div style="font-size:12px;color:var(--text-primary);line-height:1.48;">${state.gymCoachNote}</div>
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // View 5: What-If Simulator, Marketing & Pilot ROI Tracker
  // ==========================================================================

  function renderSimulator() {
    const data = computeCRM();
    const target = 47100000;

    // Diminishing returns & drag model when pushing coverage > 5.0x or call volume > 1.8x
    const coveragePenalty = state.simCoverage > 5.0 ? (state.simCoverage - 5.0) * 0.06 : 0;
    const callDragPenalty = state.simCallMultiplier > 1.6 ? (state.simCallMultiplier - 1.6) * 0.14 : 0;
    const mktLift = state.simReallocateMkt ? 3800000 : 0;
    const effectiveWinRate = Math.max(8, state.simWinRate * (1 - coveragePenalty - callDragPenalty));
    const projectedWeighted = (target * state.simCoverage * (effectiveWinRate / 100)) * 0.56 + mktLift;
    const baselineWeighted = data.weightedTotal;
    const delta = projectedWeighted - baselineWeighted;

    const baselineCurve = [0.62, 0.70, 0.77, 0.83, 0.88, 0.90].map((m) => target * m);
    const ratio = projectedWeighted / Math.max(baselineWeighted, 1);
    const projectedCurve = baselineCurve.map((v, i) => v * (1 + (ratio - 1) * ((i + 1) / 6)));

    let aiVerdict = 'Balanced high-velocity trajectory. Healthy pipeline coverage and weighted quality activities hit FY target cleanly.';
    let verdictTone = 'green';
    if (state.simCallMultiplier >= 2.0) {
      aiVerdict = '⚠ AI Warning (Ideation Rule): Forcing 2×–3× raw call volume inside the same hours spikes seller Drag, drops effective win rate to ' + effectiveWinRate.toFixed(1) + '%, and increases attrition risk. Switch to Weighted Activity focus.';
      verdictTone = 'red';
    } else if (state.simCoverage >= 5.2) {
      aiVerdict = '⚠ AI Warning (3× vs 6× Pipeline Question): Pushing coverage past 5.2× bloats early-stage junk leads, slows stage progression, and erodes win rate (-' + (coveragePenalty * 100).toFixed(1) + '% quality drag). Focus on qualification & conversion instead.';
      verdictTone = 'amber';
    } else if (projectedWeighted < target) {
      aiVerdict = 'Projected revenue remains ' + fmtGBP(projectedWeighted - target) + ' below target. Try reallocating the 5 underperforming marketing campaigns or lifting conversion +3% via Skills Gym.';
      verdictTone = 'amber';
    }

    return `
      <div class="page-header">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span class="badge cyan">What-If Decision Lab</span>
            <span class="badge green">4–8 Week Nordic Pilot ROI</span>
          </div>
          <h1 class="page-title">What-If Scenario Simulator, Campaign Audit &amp; Pilot ROI</h1>
          <p class="page-subtitle">Test strategic trade-offs before imposing quotas — and quantify Time Saved, Capacity &amp; Revenue Quality for your CFO</p>
        </div>
      </div>

      <!-- What-If Simulator -->
      <section class="grid-main-side">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🎛️ Interactive What-If Controls</h2>
              <p class="card-sub">Answers <code>USE CASE SPECIFICATION.xlsx</code> ("What if we raise pipeline target 3× → 6× or demand 3× calls?")</p>
            </div>
          </div>

          <div class="slider-group">
            <div class="slider-top">
              <span class="slider-label">Pipeline Coverage Target (3× vs 6×)</span>
              <span class="slider-val num">${state.simCoverage.toFixed(1)}×</span>
            </div>
            <input type="range" id="simCoverage" min="2.5" max="6.0" step="0.1" value="${state.simCoverage}" />
          </div>

          <div class="slider-group">
            <div class="slider-top">
              <span class="slider-label">Target Win / Conversion Rate (Skills Gym Lift)</span>
              <span class="slider-val num">${state.simWinRate}% <span style="font-size:11px;color:var(--text-muted);font-weight:500;">(effective: ${effectiveWinRate.toFixed(1)}%)</span></span>
            </div>
            <input type="range" id="simWinRate" min="14" max="32" step="1" value="${state.simWinRate}" />
          </div>

          <div class="slider-group">
            <div class="slider-top">
              <span class="slider-label">Raw Call Quota Pressure (1.0× Weighted Quality → 3.0× Blitz)</span>
              <span class="slider-val num">${state.simCallMultiplier.toFixed(1)}×</span>
            </div>
            <input type="range" id="simCallMult" min="1.0" max="3.0" step="0.2" value="${state.simCallMultiplier}" />
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:var(--bg-surface-2);border-radius:10px;border:1px solid var(--border-subtle);margin-bottom:14px;">
            <div>
              <div style="font-size:12.5px;font-weight:700;">Stop 5 Failing Campaigns &amp; Reallocate £142k</div>
              <div style="font-size:11px;color:var(--text-muted);">Adds +£3.80M projected weighted pipeline over 8 weeks</div>
            </div>
            <button class="switch-pill ${state.simReallocateMkt ? 'on' : ''}" id="simMktToggle" style="padding:5px 10px;">
              <span class="switch-track"></span>
            </button>
          </div>

          <div style="padding:12px 14px;border-radius:10px;background:var(--${verdictTone}-soft);border:1px solid var(--${verdictTone});font-size:12.5px;color:var(--text-primary);">
            ${aiVerdict}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📈 Projected 6-Month Target Trajectory</h2>
              <p class="card-sub">Solid cyan = What-If Scenario • Dashed gray = Current CRM Trajectory</p>
            </div>
            <span class="badge ${projectedWeighted >= target ? 'green' : 'amber'} num">${fmtGBP(projectedWeighted)}</span>
          </div>
          ${svgProjectionChart(baselineCurve, projectedCurve, target)}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px;">
            <div style="padding:10px 12px;background:var(--bg-surface-2);border-radius:10px;border:1px solid var(--border-subtle);">
              <div style="font-size:10.5px;color:var(--text-muted);text-transform:uppercase;font-weight:700;">Net Lift vs Baseline</div>
              <div class="num" style="font-size:18px;font-weight:800;color:var(--${delta >= 0 ? 'green' : 'red'});">${delta >= 0 ? '+' : ''}${fmtGBP(delta)}</div>
            </div>
            <div style="padding:10px 12px;background:var(--bg-surface-2);border-radius:10px;border:1px solid var(--border-subtle);">
              <div style="font-size:10.5px;color:var(--text-muted);text-transform:uppercase;font-weight:700;">Projected Attainment</div>
              <div class="num" style="font-size:18px;font-weight:800;color:var(--${trafficClass((projectedWeighted / target) * 100)});">${((projectedWeighted / target) * 100).toFixed(1)}%</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Marketing "8 Campaigns, 5 Not Working" -->
      <section class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">📣 Marketing ↔ Sales "One Unit" Audit: 8 Campaigns, 5 Not Working</h2>
            <p class="card-sub">Direct from <code>Ideation for Dashboard Story.xmind</code> — flags vanity spend &amp; dormant MQLs untouched by Sales</p>
          </div>
          <button class="btn btn-primary btn-sm" id="applyMktBtn">${state.campaignsReallocated ? '✓ £142k Reallocated to Top 3' : 'Apply AI Stop/Scale Recommendation'}</button>
        </div>
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Spend</th>
                <th>MQLs</th>
                <th>Qualified Opps</th>
                <th>Weighted Pipeline</th>
                <th>ROI</th>
                <th>Dormant Leads</th>
                <th>AI Decision</th>
              </tr>
            </thead>
            <tbody>
              ${SCEN.campaigns.map((c) => {
                const isScale = c.status === 'Scale';
                const paused = !isScale && state.campaignsReallocated;
                return `
                  <tr style="${paused ? 'opacity:0.45;text-decoration:line-through;' : ''}">
                    <td><strong>${c.name}</strong></td>
                    <td class="num">${fmtGBP(c.spend)}</td>
                    <td class="num">${c.leads}</td>
                    <td class="num">${c.qualified}</td>
                    <td class="num"><strong>${fmtGBP(c.weightedPipe)}</strong></td>
                    <td class="num" style="font-weight:700;color:var(--${isScale ? 'green' : 'red'});">${c.roi.toFixed(1)}×</td>
                    <td class="num">${c.dormant > 5 ? `<span class="badge red">${c.dormant} stale</span>` : c.dormant}</td>
                    <td><span class="badge ${isScale ? 'green' : paused ? 'neutral' : 'red'}">${isScale ? '▲ Scale' : paused ? 'Paused' : '■ Stop / Reallocate'}</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>

      <!-- Pilot ROI Tracker & Live HITL Audit Log -->
      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">💼 4–8 Week Nordic Pilot ROI Scorecard (30 Seats)</h2>
              <p class="card-sub">Quantifies Time Savings + Capacity Expansion + Quality Improvement</p>
            </div>
            <span class="badge green">Live Session Tally</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div style="padding:12px;background:var(--bg-surface-2);border-radius:10px;border:1px solid var(--border-subtle);">
              <div style="font-size:11px;color:var(--text-muted);font-weight:700;">ADMIN TIME SAVED</div>
              <div class="kpi-value num" style="font-size:22px;color:var(--accent);">${state.roi.hoursSaved.toFixed(1)} hrs/wk</div>
              <div style="font-size:11px;color:var(--text-secondary);">Auto CRM hygiene &amp; brief prep</div>
            </div>
            <div style="padding:12px;background:var(--bg-surface-2);border-radius:10px;border:1px solid var(--border-subtle);">
              <div style="font-size:11px;color:var(--text-muted);font-weight:700;">PIPELINE PROTECTED</div>
              <div class="kpi-value num" style="font-size:22px;color:var(--green);">${fmtGBP(state.roi.dealsProtectedValue)}</div>
              <div style="font-size:11px;color:var(--text-secondary);">Cross-dept bug &amp; slip shields</div>
            </div>
            <div style="padding:12px;background:var(--bg-surface-2);border-radius:10px;border:1px solid var(--border-subtle);">
              <div style="font-size:11px;color:var(--text-muted);font-weight:700;">HYGIENE ANOMALIES CLEANED</div>
              <div class="kpi-value num" style="font-size:22px;">${state.roi.hygieneIssuesFixed}</div>
              <div style="font-size:11px;color:var(--text-secondary);">Closed-Lost &amp; ProbAnomalies</div>
            </div>
            <div style="padding:12px;background:var(--bg-surface-2);border-radius:10px;border:1px solid var(--border-subtle);">
              <div style="font-size:11px;color:var(--text-muted);font-weight:700;">HITL ACTIONS EXECUTED</div>
              <div class="kpi-value num" style="font-size:22px;color:var(--purple);">${state.roi.actionsApproved}</div>
              <div style="font-size:11px;color:var(--text-secondary);">100% human-approved &amp; audited</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📜 Live EU Azure Governance &amp; HITL Audit Trail</h2>
              <p class="card-sub">Every AI draft, human approval, and CRM writeback recorded immutably</p>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;max-height:220px;overflow-y:auto;">
            ${state.auditLog.map((entry) => `
              <div style="display:flex;gap:10px;padding:8px 10px;background:var(--bg-surface-2);border-radius:8px;border:1px solid var(--border-subtle);font-size:11.5px;">
                <span class="num" style="color:var(--accent);font-weight:700;flex-shrink:0;">${entry.time}</span>
                <div>
                  <span class="badge neutral" style="font-size:9.5px;padding:1px 5px;margin-right:4px;">${entry.type}</span>
                  <strong>${entry.actor}:</strong> <span style="color:var(--text-secondary);">${entry.detail}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // Master Render & Event Wiring
  // ==========================================================================

  function renderTour() {
    const banner = document.getElementById('tourBanner');
    const labelBtn = document.getElementById('tourBtnLabel');
    if (!state.tourActive) {
      banner.classList.remove('visible');
      labelBtn.textContent = 'Start 6-Step Demo Tour';
      return;
    }
    const step = SCEN.tourSteps[state.tourStep];
    banner.classList.add('visible');
    labelBtn.textContent = `Demo Tour (${state.tourStep + 1}/${SCEN.tourSteps.length})`;
    document.getElementById('tourStepTag').textContent = `PRESENTER STORY MODE • BEAT ${state.tourStep + 1} OF ${SCEN.tourSteps.length}`;
    document.getElementById('tourTitle').textContent = step.title;
    document.getElementById('tourDesc').textContent = step.desc;
    document.getElementById('tourPrevBtn').disabled = state.tourStep === 0;
    document.getElementById('tourNextBtn').textContent = state.tourStep === SCEN.tourSteps.length - 1 ? 'Finish Tour ✓' : 'Next Beat →';
  }

  function render() {
    // Sync sidebar nav & persona pills
    document.querySelectorAll('#mainNav .nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === state.tab);
    });
    document.querySelectorAll('#personaSwitcher .persona-pill').forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.persona === state.persona);
    });

    const root = document.getElementById('appContent');
    if (state.tab === 'cockpit') root.innerHTML = renderCockpit();
    else if (state.tab === 'intelligence') root.innerHTML = renderIntelligence();
    else if (state.tab === 'stewardship') root.innerHTML = renderStewardship();
    else if (state.tab === 'gym') root.innerHTML = renderGym();
    else if (state.tab === 'simulator') root.innerHTML = renderSimulator();

    renderTour();
    bindViewEvents();
  }

  function openDraftModal(actionId) {
    const act = SCEN.actions.find((a) => a.id === actionId);
    if (!act) return;
    state.activeModalActionId = actionId;
    document.getElementById('modalRuleTag').textContent = act.ruleTag;
    document.getElementById('modalTitle').textContent = act.title;
    document.getElementById('modalTo').textContent = act.draftTo;
    document.getElementById('modalImpact').textContent = act.impact;
    document.getElementById('modalSubject').value = act.draftSubject;
    document.getElementById('modalBody').value = act.draftBody;
    document.getElementById('draftModalBackdrop').classList.add('open');
  }

  function closeDraftModal() {
    document.getElementById('draftModalBackdrop').classList.remove('open');
    state.activeModalActionId = null;
  }

  function bindViewEvents() {
    // Cockpit events
    document.querySelectorAll('.open-draft-btn').forEach((btn) => {
      btn.addEventListener('click', () => openDraftModal(btn.dataset.id));
    });

    document.querySelectorAll('.dismiss-act-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        state.actionStatus[id] = 'dismissed';
        logAudit(SCEN.personas[state.persona].label, 'HITL Route Kept', `Chose Option B (Keep Current Route) on ${id}.`);
        showToast('Decision Logged', 'Current route kept. Helmsman updated its self-learning weights.');
        render();
      });
    });

    document.querySelectorAll('.chk-toggle').forEach((cb) => {
      cb.addEventListener('change', () => {
        state.checklistDone[cb.dataset.id] = cb.checked;
        render();
      });
    });

    document.querySelectorAll('.region-drill-row').forEach((row) => {
      row.addEventListener('click', () => {
        state.region = row.dataset.region;
        document.getElementById('regionFilter').value = state.region;
        showToast('Scope Filtered', `Cockpit recalculated live for ${state.region}.`);
        render();
      });
    });

    const resetReg = document.getElementById('resetRegionBtn');
    if (resetReg) {
      resetReg.addEventListener('click', () => {
        state.region = 'ALL';
        document.getElementById('regionFilter').value = 'ALL';
        render();
      });
    }

    const autoHyg = document.getElementById('autoHygieneBtn');
    if (autoHyg) {
      autoHyg.addEventListener('click', () => {
        if (!state.hygieneFixed) {
          state.hygieneFixed = true;
          state.roi.hygieneIssuesFixed += 65;
          state.roi.hoursSaved += 4.5;
          logAudit(SCEN.personas[state.persona].label, 'CRM Writeback', 'Drafted & queued 65 CRM hygiene fixes (ProbAnomalies, missing FY Qtr, 2036 close dates).');
          showToast('CRM Hygiene Tasks Queued', '65 anomalies cleaned across 1,024 lines (+4.5 hrs/wk saved).');
          render();
        }
      });
    }

    const jumpGym = document.getElementById('jumpGymBtn');
    if (jumpGym) {
      jumpGym.addEventListener('click', () => {
        state.tab = 'gym';
        render();
      });
    }

    document.querySelectorAll('.rehearse-deal-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const opp = btn.dataset.opp;
        const targetScen = opp.includes('7772') ? 'dach-blocker' : 'nordic-cfo';
        initGymScenario(targetScen);
        state.tab = 'gym';
        showToast('Skills Gym Loaded', `Loaded tactical replay scenario for ${opp}.`);
        render();
      });
    });

    // External Intelligence events
    const bsToggle = document.getElementById('blackSwanToggleBtn');
    if (bsToggle) {
      bsToggle.addEventListener('click', () => {
        state.blackSwanOverride = !state.blackSwanOverride;
        logAudit('CRO / CSO', 'Macro Override', state.blackSwanOverride ? 'Activated DACH/Nordic Black Swan capex recalibration (-12% buffer).' : 'Deactivated Black Swan macro override.');
        showToast(state.blackSwanOverride ? 'Black Swan Override Active' : 'Macro Override Cleared', state.blackSwanOverride ? 'EUROPE Q4 target recalibrated; team burnout protection enabled.' : 'Restored baseline Q4 regional targets.');
        render();
      });
    }

    document.querySelectorAll('.pg-filter').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.painGainFilter = btn.dataset.pg;
        render();
      });
    });

    document.querySelectorAll('.toggle-channel-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        state.channels[idx].active = !state.channels[idx].active;
        render();
      });
    });

    // 3x3 Matrix events
    document.querySelectorAll('.matrix-cell[data-code]').forEach((cell) => {
      cell.addEventListener('click', () => {
        state.selectedMatrixCode = cell.dataset.code;
        render();
      });
    });

    const mGym = document.getElementById('matrixAssignGymBtn');
    if (mGym) {
      mGym.addEventListener('click', () => {
        initGymScenario(state.selectedMatrixCode === 'G' || state.selectedMatrixCode === 'H' ? 'mgr-coaching' : 'nordic-cfo');
        state.tab = 'gym';
        showToast('Coaching Drill Assigned', `Launched matched Skills Gym drill for Matrix Cell ${state.selectedMatrixCode}.`);
        render();
      });
    }

    const mDraft = document.getElementById('matrixDraftBtn');
    if (mDraft) {
      mDraft.addEventListener('click', () => openDraftModal('act-cso-2'));
    }

    // Skills Gym events
    document.querySelectorAll('[data-gym-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        initGymScenario(btn.dataset.gymId);
        render();
      });
    });

    const gBs = document.getElementById('gymBlackSwanToggle');
    if (gBs) {
      gBs.addEventListener('click', () => {
        state.gymBlackSwan = !state.gymBlackSwan;
        initGymScenario(state.gymScenarioId);
        render();
      });
    }

    ['gymResetBtn', 'gymResetBtn2'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => {
        initGymScenario(state.gymScenarioId);
        render();
      });
    });

    document.querySelectorAll('.tactic-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = SCEN.gymScenarios.find((s) => s.id === state.gymScenarioId);
        const opt = sc.turns[state.gymTurn].options[Number(btn.dataset.optIdx)];
        state.gymMessages.push({ role: 'rep', text: opt.text });
        state.gymMessages.push({ role: 'customer', sender: `${sc.personaName}`, text: opt.reply });
        ['empathy', 'confidence', 'listening', 'tension'].forEach((k) => {
          state.gymScores[k] = Math.max(20, Math.min(99, state.gymScores[k] + opt.deltas[k]));
        });
        state.gymCoachNote = opt.coach;
        state.gymTurn++;
        if (state.gymTurn >= sc.turns.length) {
          logAudit('Sales Rep', 'Skills Gym', `Completed "${sc.title}" — Empathy ${state.gymScores.empathy}%, Confidence ${state.gymScores.confidence}%.`);
        }
        render();
        const box = document.getElementById('gymMessagesBox');
        if (box) box.scrollTop = box.scrollHeight;
      });
    });

    const customForm = document.getElementById('gymCustomForm');
    if (customForm) {
      customForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('gymCustomInput');
        const txt = input.value.trim();
        if (!txt) return;
        const sc = SCEN.gymScenarios.find((s) => s.id === state.gymScenarioId);
        const mentionsPilotOrValue = /pilot|roi|save|bug|patch|cto|cost|opex|phased|roadblock|autonomy/i.test(txt);
        state.gymMessages.push({ role: 'rep', text: txt });
        state.gymMessages.push({
          role: 'customer',
          sender: sc.personaName,
          text: mentionsPilotOrValue
            ? 'That directly addresses my biggest concern. Put the 6-week KPI-gated proposal in writing and let\'s review with Finance tomorrow.'
            : 'I hear you, though I still need concrete numbers on how this protects our Q4 budget and resolves our immediate risk.'
        });
        const bump = mentionsPilotOrValue ? 9 : 2;
        state.gymScores.empathy = Math.min(98, state.gymScores.empathy + bump);
        state.gymScores.confidence = Math.min(98, state.gymScores.confidence + bump);
        state.gymScores.listening = Math.min(98, state.gymScores.listening + bump);
        state.gymScores.tension = Math.min(98, state.gymScores.tension + (mentionsPilotOrValue ? 8 : -2));
        state.gymCoachNote = mentionsPilotOrValue
          ? 'Strong custom Challenger response! You anchored on value/risk reversal instead of reactive discounting.'
          : 'Good engagement — try explicitly quantifying cost-of-inaction or offering a low-risk 6-week OpEx pilot wedge.';
        state.gymTurn++;
        render();
        const box = document.getElementById('gymMessagesBox');
        if (box) box.scrollTop = box.scrollHeight;
      });
    }

    // What-If Simulator events
    const sCov = document.getElementById('simCoverage');
    if (sCov) sCov.addEventListener('input', (e) => { state.simCoverage = parseFloat(e.target.value); render(); });
    const sWin = document.getElementById('simWinRate');
    if (sWin) sWin.addEventListener('input', (e) => { state.simWinRate = parseInt(e.target.value, 10); render(); });
    const sCall = document.getElementById('simCallMult');
    if (sCall) sCall.addEventListener('input', (e) => { state.simCallMultiplier = parseFloat(e.target.value); render(); });
    const sMkt = document.getElementById('simMktToggle');
    if (sMkt) sMkt.addEventListener('click', () => { state.simReallocateMkt = !state.simReallocateMkt; render(); });

    const applyMkt = document.getElementById('applyMktBtn');
    if (applyMkt) {
      applyMkt.addEventListener('click', () => {
        state.campaignsReallocated = !state.campaignsReallocated;
        state.simReallocateMkt = state.campaignsReallocated;
        if (state.campaignsReallocated) {
          logAudit('CMO / Marketing', 'Campaign Realloc', 'Paused 5 low-ROI campaigns; reallocated £142k to Top 3 revenue drivers.');
          showToast('Campaign Reallocation Approved', '£142k shifted to top 3 campaigns (+£3.8M projected weighted pipeline).');
        }
        render();
      });
    }
  }

  // ==========================================================================
  // Persistent Shell Controls
  // ==========================================================================

  document.querySelectorAll('#mainNav .nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tab = btn.dataset.tab;
      render();
    });
  });

  document.querySelectorAll('#personaSwitcher .persona-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.persona = pill.dataset.persona;
      showToast('Persona Switched', `Now viewing Helmsman as ${SCEN.personas[state.persona].name}.`);
      render();
    });
  });

  document.getElementById('regionFilter').addEventListener('change', (e) => {
    state.region = e.target.value;
    render();
  });

  document.getElementById('buFilter').addEventListener('change', (e) => {
    state.bu = e.target.value;
    render();
  });

  document.getElementById('grainFilter').addEventListener('change', (e) => {
    state.grain = parseFloat(e.target.value);
    render();
  });

  // Theme Toggle: Helmsman Vision Dark Navy/Cyan <-> K-Vision Light Corporate Blue
  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    const isLight = state.theme === 'light';
    document.getElementById('themeIcon').textContent = isLight ? '🌙' : '☀️';
    document.getElementById('themeLabel').textContent = isLight ? 'Helmsman Dark' : 'K-Vision Light';
    document.getElementById('brandWordmark').textContent = isLight ? 'K-VISION • HELMSMAN' : 'HELMSMAN VISION';
    document.getElementById('brandTagline').textContent = isLight ? 'Corporate Blue Palette' : 'Guided by Data • Driven by AI';
    showToast('Brand Theme Switched', isLight ? 'Previewing K-Vision Corporate Blue (#1E5096) Light Theme.' : 'Previewing Helmsman Vision Dark Navy/Cyan Theme.');
  });

  // Guided 6-Step Demo Tour Controls
  function applyTourStep(idx) {
    state.tourStep = idx;
    const step = SCEN.tourSteps[idx];
    state.tab = step.tab;
    state.persona = step.persona;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.getElementById('startTourBtn').addEventListener('click', () => {
    state.tourActive = !state.tourActive;
    if (state.tourActive) applyTourStep(0);
    else render();
  });

  document.getElementById('tourPrevBtn').addEventListener('click', () => {
    if (state.tourStep > 0) applyTourStep(state.tourStep - 1);
  });

  document.getElementById('tourNextBtn').addEventListener('click', () => {
    if (state.tourStep < SCEN.tourSteps.length - 1) applyTourStep(state.tourStep + 1);
    else {
      state.tourActive = false;
      showToast('Demo Tour Complete', 'All 6 Helmsman Vision product pillars showcased!');
      render();
    }
  });

  document.getElementById('tourCloseBtn').addEventListener('click', () => {
    state.tourActive = false;
    render();
  });

  // Modal Controls
  document.getElementById('closeModalBtn').addEventListener('click', closeDraftModal);
  document.getElementById('cancelModalBtn').addEventListener('click', closeDraftModal);
  document.getElementById('draftModalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'draftModalBackdrop') closeDraftModal();
  });

  document.querySelectorAll('#feedbackChips .channel-pill').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#feedbackChips .channel-pill').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      state.selectedFeedback = chip.dataset.fb;
    });
  });

  document.getElementById('confirmApproveBtn').addEventListener('click', () => {
    const id = state.activeModalActionId;
    if (id) {
      const act = SCEN.actions.find((a) => a.id === id);
      state.actionStatus[id] = 'approved';
      state.roi.actionsApproved += 1;
      state.roi.hoursSaved += 1.5;
      logAudit(SCEN.personas[state.persona].label, 'HITL Approved', `Executed "${act.draftSubject}" (Feedback: ${state.selectedFeedback}).`);
      showToast('Action Approved & Executed', `Sent via M365/CRM writeback • Logged to EU Azure Audit Trail.`);
    }
    closeDraftModal();
    render();
  });

  // Initial Boot
  render();
})();
