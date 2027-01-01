/* Helmsman App (v0.2) — Frontend Controller */
(function () {
  'use strict';

  const DEFAULT_ROLES = [
    { key: 'exec', label: 'Executive / CSO', badge: 'L4', description: 'Global multi-region steering scope' },
    { key: 'country_mgr', label: 'Country Manager', badge: 'L3', description: 'Full commercial & product mix for assigned country' },
    { key: 'mgr_2nd', label: '2nd-Line Manager', badge: 'L2', description: 'Regional / multi-team manager rollup' },
    { key: 'mgr_1st', label: '1st-Line Manager', badge: 'L1', description: 'Direct reports deal triage & coaching' },
    { key: 'rep', label: 'Sales Rep', badge: 'L0', description: 'Personal opportunities & Pre-1:1 prep' }
  ];

  const CANONICAL_STAGES = [
    'Opportunity Identified',
    'Opportunity Qualified',
    'Influence & Develop',
    'Prepare & Bid',
    'Negotiate to Win',
    'Closed Won',
    'Closed Lost'
  ];

  const SAMPLE_NORDIC_CSV = [
    'DealRef,CustomerName,SalesOwner,Territory,BusinessUnit,StageName,WinProb,DealValueGBP,ExpectedClose,HoldingCompany,FiscalQtr,CountryName',
    'DK-1001,Nordic Wind Systems A/S,Mads Lind,Nordics,BU 1,Negotiate to Win,25,1850000,2026-06-18,, ,Denmark',
    'DK-1002,Copenhagen MedTech A/S,Mads Lind,Nordics,BU 1,Influence & Develop,78,1240000,2026-07-22,Nordic Health Group,,Denmark',
    'SE-1003,Stockholm Robotics AB,Astrid Holm,Nordics,BU 2,Negotiate to Win,80,2100000,2026-05-29,,,Sweden',
    'NO-1004,Fjord Marine Logistics AS,Astrid Holm,Nordics,BU 2,Prepare & Bid,50,1450000,2026-08-14,,,Norway',
    'DE-1005,Rhein Precision GmbH,Lukas Weber,DACH,BU 3,Negotiate to Win,70,1920000,2026-06-30,Rhein Holding AG,,Germany',
    'DE-1006,Bavaria Energy Systems,Lukas Weber,DACH,BU 3,Closed Lost,25,480000,2026-04-12,,,Germany',
    'UK-1007,Thames Cloud Financial,Emma Clarke,UK & IE,BU 1,Opportunity Qualified,20,960000,2026-09-10,,,United Kingdom',
    'UK-1008,Albion Rail Automation,Emma Clarke,UK & IE,BU 2,Closed Lost,15,310000,2026-04-02,,,United Kingdom',
    'DK-1009,Aarhus Green Grid A/S,Mads Lind,Nordics,BU 1,Opportunity Identified,0,1650000,2032-11-15,,,Denmark'
  ].join('\n');

  const state = {
    tab: 'dashboard',
    role: 'exec',
    personId: '',
    asOfDate: '',
    region: 'ALL',
    bu: 'ALL',
    macro: false,
    trajectoryMode: 'daily',
    rollupView: 'team',
    changesDateFrom: '',
    changesDateTo: '',
    reportRole: 'exec',
    reportPersonId: '',
    reportCustomSelected: false,
    orgRoles: { roles: DEFAULT_ROLES, people_by_role: {} },
    latestCockpit: null,
    latestActions: [],
    latestTimeline: null,
    latestSnapshots: null,
    latestChanges: null,
    latestTargets: {},
    latestProducts: [],
    latestSalesPeople: [],
    latestHealthRules: {},
    modalAction: null,
    modalOption: '',
    editingDeal: null,
    pendingCsvText: '',
    pendingFilename: '',
    pendingMapping: {}
  };

  /* ================= Formatting & Safety Helpers ================= */
  const fmtM = (v) => {
    const n = Number(v || 0);
    return (n < 0 ? '-£' : '£') + (Math.abs(n) / 1e6).toFixed(2) + 'M';
  };
  const fmtSignedM = (v) => {
    const n = Number(v || 0);
    return (n >= 0 ? '+£' : '-£') + (Math.abs(n) / 1e6).toFixed(2) + 'M';
  };
  const fmtGBP = (v) => {
    const n = Number(v || 0);
    return (n < 0 ? '-£' : '£') + Math.round(Math.abs(n)).toLocaleString('en-GB');
  };
  const fmtSignedGBP = (v) => {
    const n = Number(v || 0);
    return (n >= 0 ? '+£' : '-£') + Math.round(Math.abs(n)).toLocaleString('en-GB');
  };
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  function safeBand(band) {
    const b = String(band || 'INFO').trim().toLowerCase();
    if (b === 'green' || b === 'healthy' || b === 'good') return 'Green';
    if (b === 'amber' || b === 'yellow' || b === 'warning' || b === 'watch') return 'Amber';
    if (b === 'red' || b === 'critical' || b === 'at_risk' || b === 'at risk') return 'Red';
    return 'INFO';
  }

  function normalizeDateStr(v) {
    if (!v) return '';
    const s = String(v).trim();
    const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : '';
  }

  function getDealProbPct(d) {
    if (!d) return 0;
    if (d.prob_pct != null && d.prob_pct !== '') {
      const p = Number(d.prob_pct);
      return Number.isFinite(p) ? Math.round(p <= 1 && p > 0 ? p * 100 : p) : 0;
    }
    if (d.clean_prob != null && d.clean_prob !== '') {
      const p = Number(d.clean_prob);
      return Number.isFinite(p) ? Math.round(p <= 1 ? p * 100 : p) : 0;
    }
    return 0;
  }

  function formatRespList(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.map(v => String(v)).filter(Boolean);
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed) return [];
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try { return formatRespList(JSON.parse(trimmed)); } catch (_) { /* fall through */ }
      }
      return trimmed.split(/[·,|;]+/).map(s => s.trim()).filter(Boolean);
    }
    if (typeof val === 'object') {
      const out = [];
      for (const [k, v] of Object.entries(val)) {
        if (Array.isArray(v) && v.length) out.push(`${k}: ${v.join(', ')}`);
        else if (v != null && String(v).trim() !== '') out.push(`${k}: ${v}`);
      }
      return out;
    }
    return [];
  }

  function getCurrentPersonObj(roleKey, personId) {
    const list = (state.orgRoles.people_by_role && state.orgRoles.people_by_role[roleKey]) || [];
    if (!list.length) return null;
    return list.find(p => String(p.person_id) === String(personId)) || list[0];
  }

  function actorLabel() {
    const person = getCurrentPersonObj(state.role, state.personId);
    const roleObj = (state.orgRoles.roles || DEFAULT_ROLES).find(r => r.key === state.role);
    const badge = roleObj ? roleObj.badge : state.role.toUpperCase();
    return person ? `${badge} · ${person.name}` : badge;
  }

  function showToast(msg, isError) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.style.borderColor = isError ? 'var(--hv-red)' : 'var(--hv-accent)';
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 3800);
  }

  async function api(path, opts) {
    const resp = await fetch(path, opts);
    const text = await resp.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch (_) {
      if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${text.slice(0, 140)}`);
      return { raw: text };
    }
    if (!resp.ok) throw new Error(data.error || data.detail || `Request failed (${resp.status})`);
    return data;
  }

  async function apiSafe(path, opts, fallback) {
    try {
      return await api(path, opts);
    } catch (err) {
      console.warn('API fallback used for', path, err.message);
      return fallback;
    }
  }

  /* ================= Sidebar: 5-Tier Role Switcher & Person Picker ================= */
  function renderRoleSwitcher() {
    const roles = (state.orgRoles && Array.isArray(state.orgRoles.roles) && state.orgRoles.roles.length)
      ? state.orgRoles.roles
      : DEFAULT_ROLES;
    const container = document.getElementById('role-switcher');
    if (!container) return;

    container.innerHTML = roles.map(r => `
      <button class="role-btn ${r.key === state.role ? 'active' : ''}" data-role="${esc(r.key)}" title="${esc(r.description || '')}">
        <span>${esc(r.label)}</span>
        <span class="nav-badge tier-badge">${esc(r.badge || '')}</span>
      </button>
    `).join('');

    container.querySelectorAll('.role-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextRole = btn.dataset.role;
        if (!nextRole) return;
        state.role = nextRole;
        state.region = 'ALL';
        state.bu = 'ALL';
        const people = (state.orgRoles.people_by_role && state.orgRoles.people_by_role[state.role]) || [];
        state.personId = people.length ? String(people[0].person_id || '') : '';
        if (!state.reportCustomSelected) {
          state.reportRole = state.role;
          state.reportPersonId = state.personId;
        }
        renderRoleSwitcher();
        populatePersonPicker();
        populateReportSelectors();
        loadAll();
      });
    });
  }

  function populatePersonPicker() {
    const sel = document.getElementById('select-person');
    const hint = document.getElementById('person-scope-hint');
    if (!sel) return;

    const people = (state.orgRoles.people_by_role && state.orgRoles.people_by_role[state.role]) || [];
    if (!people.length) {
      sel.innerHTML = '<option value="">Default Scope</option>';
      state.personId = '';
      if (hint) hint.textContent = 'Default responsibility scope';
      return;
    }

    if (!people.some(p => String(p.person_id) === String(state.personId))) {
      state.personId = String(people[0].person_id || '');
    }

    sel.innerHTML = people.map(p => {
      const label = p.scope_label ? `${p.name} — ${p.scope_label}` : p.name;
      return `<option value="${esc(p.person_id)}">${esc(label)}</option>`;
    }).join('');
    sel.value = state.personId;

    const active = people.find(p => String(p.person_id) === String(state.personId)) || people[0];
    if (hint) {
      const resp = formatRespList(active.responsibilities);
      hint.textContent = resp.length ? resp.slice(0, 3).join(' · ') : (active.scope_label || 'Active persona scope');
    }
  }

  function populateReportSelectors() {
    const roleSel = document.getElementById('report-role-select');
    const personSel = document.getElementById('report-person-select');
    if (!roleSel || !personSel) return;

    roleSel.value = state.reportRole;
    const people = (state.orgRoles.people_by_role && state.orgRoles.people_by_role[state.reportRole]) || [];
    if (!people.length) {
      personSel.innerHTML = '<option value="">Default Scope</option>';
      state.reportPersonId = '';
      return;
    }
    if (!people.some(p => String(p.person_id) === String(state.reportPersonId))) {
      state.reportPersonId = String(people[0].person_id || '');
    }
    personSel.innerHTML = people.map(p => {
      const lbl = p.scope_label ? `${p.name} (${p.scope_label})` : p.name;
      return `<option value="${esc(p.person_id)}">${esc(lbl)}</option>`;
    }).join('');
    personSel.value = state.reportPersonId;
  }

  async function loadOrgRoles() {
    const data = await apiSafe('/api/org/roles', undefined, null);
    if (data && (data.roles || data.people_by_role)) {
      state.orgRoles = {
        roles: (Array.isArray(data.roles) && data.roles.length) ? data.roles : DEFAULT_ROLES,
        people_by_role: data.people_by_role || {}
      };
    }
    renderRoleSwitcher();
    populatePersonPicker();
    populateReportSelectors();
  }

  /* ================= Top Time-Travel & Scope Chrome ================= */
  function renderTimeTravelBar(timeline, cockpit) {
    const activeDate = (cockpit && cockpit.active_date)
      || (timeline && timeline.active_date)
      || state.asOfDate
      || 'Day 0';
    state.asOfDate = activeDate;

    const activeEl = document.getElementById('tt-active-date');
    if (activeEl) activeEl.textContent = activeDate;

    const bridge = (cockpit && cockpit.baseline_bridge) || (timeline && timeline.bridge) || null;
    const checkpoints = (timeline && Array.isArray(timeline.checkpoints)) ? timeline.checkpoints : [];
    const baselineEl = document.getElementById('tt-baseline-pill');
    if (baselineEl) {
      if (bridge && bridge.baseline_date) {
        const lbl = bridge.baseline_label || `Baseline ${bridge.baseline_date}`;
        baselineEl.textContent = `Baseline: ${lbl} (${bridge.baseline_date})`;
      } else if (checkpoints.length) {
        const cp = checkpoints[0];
        baselineEl.textContent = `Baseline: ${cp.label || cp.checkpoint_date} (${cp.checkpoint_date || ''})`;
      } else if (timeline && timeline.base_date) {
        baselineEl.textContent = `Base Date: ${timeline.base_date}`;
      } else {
        baselineEl.textContent = 'Baseline: Canonical Start';
      }
    }

    const sel = document.getElementById('select-as-of-date');
    if (sel) {
      const avail = (timeline && Array.isArray(timeline.available_dates)) ? [...timeline.available_dates] : [];
      if (activeDate && activeDate !== 'Day 0' && !avail.includes(activeDate)) {
        avail.push(activeDate);
        avail.sort();
      }
      if (!avail.length) {
        sel.innerHTML = `<option value="${esc(activeDate)}">${esc(activeDate)}</option>`;
      } else {
        sel.innerHTML = avail.map(d => `<option value="${esc(d)}">Jump: ${esc(d)}</option>`).join('');
        sel.value = activeDate;
      }
    }

    const cpDate = document.getElementById('cp-date-input');
    if (cpDate && normalizeDateStr(activeDate)) {
      cpDate.value = normalizeDateStr(activeDate);
    }
    const cpLabel = document.getElementById('cp-label-input');
    if (cpLabel && !cpLabel.value && normalizeDateStr(activeDate)) {
      cpLabel.placeholder = `${normalizeDateStr(activeDate)} · Locked Baseline`;
    }
  }

  function renderScopeBanner(cockpit) {
    const scope = (cockpit && cockpit.scope) || {};
    const roleObj = (state.orgRoles.roles || DEFAULT_ROLES).find(r => r.key === state.role);
    const personObj = getCurrentPersonObj(state.role, state.personId);

    const badgeText = `${roleObj ? roleObj.badge : state.role.toUpperCase()} · ${scope.role_label || (roleObj ? roleObj.label : state.role)}`;
    const personName = scope.person_name || (personObj ? personObj.name : 'Global Executive');
    const visibleSummary = scope.visible_summary || 'Active responsibility scope loaded from Helmsman Need-to-Know policy.';
    const hiddenSummary = scope.hidden_summary || 'Peer territories, unrelated teams, and private 1:1 coaching notes are masked.';
    const respTags = formatRespList(scope.responsibilities || (personObj && personObj.responsibilities));

    const badgeEl = document.getElementById('scope-role-badge');
    const nameEl = document.getElementById('scope-person-name');
    const visEl = document.getElementById('scope-visible-text');
    const hidEl = document.getElementById('scope-hidden-text');
    const tagsEl = document.getElementById('scope-resp-tags');

    if (badgeEl) badgeEl.textContent = badgeText;
    if (nameEl) nameEl.textContent = personName;
    if (visEl) visEl.textContent = visibleSummary;
    if (hidEl) hidEl.textContent = hiddenSummary;
    if (tagsEl) {
      tagsEl.innerHTML = respTags.slice(0, 5).map(t => `<span class="scope-tag">${esc(t)}</span>`).join('');
    }
  }

  /* ================= Tab 1: Dashboard Charts & Renderers ================= */
  function renderWaterfallBridge(bridge) {
    const chartEl = document.getElementById('waterfall-chart');
    const stripEl = document.getElementById('bridge-metrics');
    const subEl = document.getElementById('bridge-subtitle');
    const pillEl = document.getElementById('bridge-delta-pill');
    if (!chartEl || !stripEl) return;

    if (!bridge) {
      chartEl.innerHTML = '<p class="kpi-sub">Lock a baseline checkpoint or roll forward to view Baseline vs. Current movements.</p>';
      stripEl.innerHTML = '';
      return;
    }

    const start = Number(bridge.start_weighted_gbp || 0);
    const newD = Math.abs(Number(bridge.new_deals_gbp || 0));
    const upside = Math.abs(Number(bridge.upside_moves_gbp || 0));
    const downside = -Math.abs(Number(bridge.downside_slips_gbp || 0));
    const rawWon = Number(bridge.closed_won_gbp || 0);
    const rawLost = Number(bridge.closed_lost_gbp || 0);
    const current = Number(bridge.current_weighted_gbp != null ? bridge.current_weighted_gbp : start);
    const netDelta = Number(bridge.net_delta_gbp != null ? bridge.net_delta_gbp : (current - start));

    // Align Won / Lost sign with backend bridge arithmetic
    const lost = -Math.abs(rawLost);
    const testSubWon = Math.abs((start + newD + upside + downside - Math.abs(rawWon) + lost) - current);
    const testAddWon = Math.abs((start + newD + upside + downside + Math.abs(rawWon) + lost) - current);
    const wonStep = rawWon < 0 ? rawWon : (testSubWon <= testAddWon ? -Math.abs(rawWon) : Math.abs(rawWon));

    if (subEl) {
      const bLbl = bridge.baseline_label || 'Locked Baseline';
      const bDate = bridge.baseline_date || 'Day 0';
      const aDate = bridge.active_date || state.asOfDate || 'Today';
      subEl.textContent = `${bLbl} (${bDate}) → Active Date (${aDate})`;
    }
    if (pillEl) {
      pillEl.textContent = `Net Delta: ${fmtSignedM(netDelta)}`;
      pillEl.className = `pill ${netDelta >= 0 ? 'Green' : 'Red'}`;
    }

    const steps = [
      { key: 'start', label: 'Baseline Start', val: start, type: 'total', color: 'var(--hv-accent)' },
      { key: 'new', label: '+ New Deals', val: newD, type: 'delta', color: 'var(--hv-green)' },
      { key: 'upside', label: '+ Upside', val: upside, type: 'delta', color: 'var(--hv-green)' },
      { key: 'downside', label: 'Downside/Slips', val: downside, type: 'delta', color: 'var(--hv-amber)' },
      { key: 'won', label: 'Closed Won', val: wonStep, type: 'delta', color: 'var(--hv-accent-bright)' },
      { key: 'lost', label: 'Closed Lost', val: lost, type: 'delta', color: 'var(--hv-red)' },
      { key: 'current', label: 'Current Wtd', val: current, type: 'total', color: 'var(--hv-accent-bright)' }
    ];

    let running = 0;
    const bars = steps.map(st => {
      if (st.type === 'total') {
        const b = { ...st, y0: 0, y1: st.val };
        running = st.val;
        return b;
      }
      const prev = running;
      running += st.val;
      return { ...st, y0: prev, y1: running };
    });

    const allVals = [0, ...bars.flatMap(b => [b.y0, b.y1])];
    const maxY = Math.max(...allVals) * 1.16 || 1;
    const minY = Math.min(0, ...allVals) * 1.1;
    const spanY = Math.max(maxY - minY, 1);

    const W = 820, H = 185, padL = 58, padR = 16, padT = 22, padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const colW = plotW / bars.length;
    const barW = Math.min(72, colW * 0.56);
    const yAt = (v) => padT + (1 - (v - minY) / spanY) * plotH;

    const zeroY = yAt(0);
    const gridTicks = [minY, minY + spanY * 0.5, maxY].map(v => `
      <line x1="${padL}" y1="${yAt(v).toFixed(1)}" x2="${W - padR}" y2="${yAt(v).toFixed(1)}" stroke="var(--hv-border)" stroke-dasharray="3 3" />
      <text x="${padL - 7}" y="${(yAt(v) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--hv-text-muted)">${fmtM(v)}</text>
    `).join('');

    const barSvgs = bars.map((b, i) => {
      const cx = padL + i * colW + colW / 2;
      const x = cx - barW / 2;
      const top = Math.min(yAt(b.y0), yAt(b.y1));
      const bot = Math.max(yAt(b.y0), yAt(b.y1));
      const h = Math.max(3, bot - top);
      const valText = b.type === 'total' ? fmtM(b.val) : fmtSignedM(b.val);
      const nextConn = i < bars.length - 1
        ? `<line x1="${(x + barW).toFixed(1)}" y1="${yAt(b.y1).toFixed(1)}" x2="${(padL + (i + 1) * colW + (colW - barW) / 2).toFixed(1)}" y2="${yAt(b.y1).toFixed(1)}" stroke="var(--hv-border-strong)" stroke-dasharray="3 2" />`
        : '';
      return `
        <rect x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${b.color}" opacity="${b.type === 'total' ? '0.92' : '0.82'}" />
        <text x="${cx.toFixed(1)}" y="${Math.max(12, top - 5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--hv-text-primary)">${esc(valText)}</text>
        <text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="var(--hv-text-secondary)">${esc(b.label)}</text>
        ${nextConn}
      `;
    }).join('');

    chartEl.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;min-width:520px;" role="img" aria-label="Baseline vs Current Waterfall Bridge">
        ${gridTicks}
        <line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${W - padR}" y2="${zeroY.toFixed(1)}" stroke="var(--hv-border-strong)" />
        ${barSvgs}
      </svg>
    `;

    stripEl.innerHTML = [
      { lbl: 'Baseline Start', val: fmtM(start), cls: 'val-accent' },
      { lbl: 'New Deals', val: fmtSignedM(newD), cls: 'val-pos' },
      { lbl: 'Upside Moves', val: fmtSignedM(upside), cls: 'val-pos' },
      { lbl: 'Downside / Slips', val: fmtSignedM(downside), cls: 'val-amber' },
      { lbl: 'Closed Won', val: fmtM(Math.abs(rawWon)), cls: 'val-pos' },
      { lbl: 'Closed Lost', val: fmtSignedM(lost), cls: 'val-neg' },
      { lbl: 'Current Weighted', val: fmtM(current), cls: 'val-accent' }
    ].map(c => `
      <div class="bridge-cell">
        <div class="bridge-cell-lbl">${esc(c.lbl)}</div>
        <div class="bridge-cell-val ${c.cls}">${esc(c.val)}</div>
      </div>
    `).join('');
  }

  function renderTrajectory(timeline, snapshotsRes, cockpit) {
    const container = document.getElementById('trajectory-chart');
    const titleEl = document.getElementById('trajectory-title');
    const subEl = document.getElementById('trajectory-sub');
    const btnDaily = document.getElementById('btn-traj-daily');
    const btnWeekly = document.getElementById('btn-traj-weekly');
    if (!container) return;

    const dailySeries = (timeline && Array.isArray(timeline.daily_series)) ? timeline.daily_series : [];
    const weeklyRows = (snapshotsRes && Array.isArray(snapshotsRes.weekly_trajectory)) ? snapshotsRes.weekly_trajectory : [];
    const useDaily = state.trajectoryMode === 'daily' && dailySeries.length > 0;

    if (btnDaily) btnDaily.classList.toggle('active', useDaily);
    if (btnWeekly) btnWeekly.classList.toggle('active', !useDaily);

    if (useDaily) {
      if (titleEl) titleEl.textContent = 'Daily Time-Travel Trajectory vs. Target';
      if (subEl) subEl.textContent = 'Daily weighted pipeline progression with locked baseline markers';
      renderDailyTrajectorySvg(container, dailySeries, timeline.checkpoints || [], cockpit);
    } else {
      if (titleEl) titleEl.textContent = '12-Week Pipeline Trajectory vs. Target';
      if (subEl) subEl.textContent = 'Immutable weekly snapshots (including Closed-Won progression)';
      renderWeeklyTrajectorySvg(container, weeklyRows);
    }
  }

  function renderDailyTrajectorySvg(container, dailySeries, checkpoints, cockpit) {
    const targetFallback = Number((cockpit && cockpit.kpis && cockpit.kpis.target_gbp) || 0);
    const pts = dailySeries.map(d => ({
      date: d.date || d.snapshot_date || '',
      weighted: Number(d.weighted_pipeline_gbp ?? d.weighted_gbp ?? 0),
      effective: Number(d.effective_forecast_gbp ?? d.weighted_pipeline_gbp ?? d.weighted_gbp ?? 0),
      target: Number(d.target_gbp != null ? d.target_gbp : targetFallback)
    })).filter(p => p.date);

    if (!pts.length) {
      container.innerHTML = '<p class="kpi-sub">No daily trajectory points yet. Use +1 Day or +7 Days to simulate progression.</p>';
      return;
    }

    const cpDates = new Set((checkpoints || []).map(c => normalizeDateStr(c.checkpoint_date)));
    const W = 560, H = 200, padL = 56, padR = 16, padT = 18, padB = 30;
    const vals = pts.flatMap(p => [p.effective, p.weighted, p.target]).filter(v => Number.isFinite(v) && v >= 0);
    const maxY = (Math.max(...vals, 1) * 1.12);
    const minY = Math.min(...vals, maxY) * 0.82;
    const spanY = Math.max(maxY - minY, 1);
    const xAt = (i) => padL + (pts.length === 1 ? (W - padL - padR) / 2 : (i / (pts.length - 1)) * (W - padL - padR));
    const yAt = (v) => padT + (1 - (v - minY) / spanY) * (H - padT - padB);

    const effPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(p.effective).toFixed(1)}`).join(' ');
    const wtdPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(p.weighted).toFixed(1)}`).join(' ');
    const targetVal = pts[pts.length - 1].target;
    const targetY = yAt(targetVal).toFixed(1);

    const yTicks = [minY, minY + spanY * 0.5, maxY].map(v => `
      <line x1="${padL}" y1="${yAt(v).toFixed(1)}" x2="${W - padR}" y2="${yAt(v).toFixed(1)}" stroke="var(--hv-border)" stroke-dasharray="3 3" />
      <text x="${padL - 6}" y="${(yAt(v) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--hv-text-muted)">${fmtM(v)}</text>
    `).join('');

    const step = Math.max(1, Math.ceil(pts.length / 6));
    const xTicks = pts.map((p, i) => {
      if (i !== 0 && i !== pts.length - 1 && i % step !== 0) return '';
      return `<text x="${xAt(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="var(--hv-text-muted)">${esc(p.date.slice(5))}</text>`;
    }).join('');

    const cpLines = pts.map((p, i) => {
      if (!cpDates.has(normalizeDateStr(p.date))) return '';
      const x = xAt(i).toFixed(1);
      return `<line x1="${x}" y1="${padT}" x2="${x}" y2="${H - padB}" stroke="var(--hv-green)" stroke-width="1.3" stroke-dasharray="3 2" />`;
    }).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="Daily Pipeline Trajectory">
        ${yTicks}
        ${cpLines}
        ${targetVal > 0 ? `
          <line x1="${padL}" y1="${targetY}" x2="${W - padR}" y2="${targetY}" stroke="var(--hv-amber)" stroke-width="1.8" stroke-dasharray="6 4" />
          <text x="${W - padR - 4}" y="${Math.max(12, Number(targetY) - 5)}" text-anchor="end" font-size="10" font-weight="700" fill="var(--hv-amber)">Target ${fmtM(targetVal)}</text>
        ` : ''}
        <path d="${wtdPath}" fill="none" stroke="var(--hv-text-muted)" stroke-width="1.6" stroke-dasharray="4 3" />
        <path d="${effPath}" fill="none" stroke="var(--hv-accent-bright)" stroke-width="2.6" />
        ${pts.map((p, i) => {
          const isActive = p.date === state.asOfDate;
          return `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(p.effective).toFixed(1)}" r="${isActive ? '4.8' : '3'}" fill="${isActive ? 'var(--hv-green)' : 'var(--hv-accent-bright)'}" />`;
        }).join('')}
        ${xTicks}
      </svg>
      <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:11px;color:var(--hv-text-muted);margin-top:4px;">
        <span><strong style="color:var(--hv-accent-bright);">━━</strong> Effective / Weighted Forecast</span>
        <span><strong style="color:var(--hv-amber);">- - -</strong> Target</span>
        <span><strong style="color:var(--hv-green);">│</strong> Locked Baseline</span>
      </div>
    `;
  }

  function renderWeeklyTrajectorySvg(container, weeklyRows) {
    if (!weeklyRows || !weeklyRows.length) {
      container.innerHTML = '<p class="kpi-sub">No 12-week trajectory available yet.</p>';
      return;
    }
    const byWeek = new Map();
    for (const r of weeklyRows) {
      if (state.region !== 'ALL' && r.region !== state.region) continue;
      const cur = byWeek.get(r.week_number) || { week: r.week_number, effective: 0, weighted: 0, target: 0 };
      cur.effective += Number(r.effective_forecast_gbp || 0);
      cur.weighted += Number(r.weighted_pipeline_gbp || 0);
      cur.target += Number(r.target_gbp || 0);
      byWeek.set(r.week_number, cur);
    }
    const pts = Array.from(byWeek.values()).sort((a, b) => a.week - b.week);
    if (!pts.length) {
      container.innerHTML = '<p class="kpi-sub">No trajectory points for current filter.</p>';
      return;
    }
    const W = 560, H = 200, padL = 56, padR = 16, padT = 18, padB = 30;
    const maxY = Math.max(...pts.map(p => Math.max(p.effective, p.target))) * 1.12 || 1;
    const minY = Math.min(...pts.map(p => Math.min(p.weighted, p.target))) * 0.82;
    const spanY = Math.max(maxY - minY, 1);
    const xAt = (i) => padL + (i / Math.max(pts.length - 1, 1)) * (W - padL - padR);
    const yAt = (v) => padT + (1 - (v - minY) / spanY) * (H - padT - padB);

    const effPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(p.effective).toFixed(1)}`).join(' ');
    const wtdPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(p.weighted).toFixed(1)}`).join(' ');
    const targetY = yAt(pts[0].target).toFixed(1);

    const yTicks = [minY, minY + spanY * 0.5, maxY].map(v => `
      <line x1="${padL}" y1="${yAt(v).toFixed(1)}" x2="${W - padR}" y2="${yAt(v).toFixed(1)}" stroke="var(--hv-border)" stroke-dasharray="3 3" />
      <text x="${padL - 6}" y="${(yAt(v) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--hv-text-muted)">${fmtM(v)}</text>
    `).join('');

    const xTicks = pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1).map(p => {
      const idx = pts.indexOf(p);
      return `<text x="${xAt(idx).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="var(--hv-text-muted)">W${p.week}</text>`;
    }).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="12-Week Trajectory">
        ${yTicks}
        <line x1="${padL}" y1="${targetY}" x2="${W - padR}" y2="${targetY}" stroke="var(--hv-amber)" stroke-width="1.8" stroke-dasharray="6 4" />
        <text x="${W - padR - 4}" y="${Math.max(12, Number(targetY) - 5)}" text-anchor="end" font-size="10" font-weight="700" fill="var(--hv-amber)">Target ${fmtM(pts[0].target)}</text>
        <path d="${wtdPath}" fill="none" stroke="var(--hv-text-muted)" stroke-width="1.8" stroke-dasharray="4 3" />
        <path d="${effPath}" fill="none" stroke="var(--hv-accent-bright)" stroke-width="2.8" />
        ${pts.map((p, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(p.effective).toFixed(1)}" r="3.2" fill="var(--hv-accent-bright)" />`).join('')}
        ${xTicks}
      </svg>
      <div style="display:flex;gap:16px;font-size:11px;color:var(--hv-text-muted);margin-top:4px;">
        <span><strong style="color:var(--hv-accent-bright);">━━</strong> Effective Forecast (Weighted + Won)</span>
        <span><strong>- - -</strong> Open Weighted Only</span>
        <span><strong style="color:var(--hv-amber);">- - -</strong> Target</span>
      </div>
    `;
  }

  function renderRollupTable(cockpit) {
    const table = document.getElementById('rollup-table');
    if (!table || !cockpit) return;

    document.querySelectorAll('[data-rollup-view]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.rollupView === state.rollupView);
    });

    if (state.rollupView === 'products') {
      const pmix = cockpit.product_mix || [];
      table.innerHTML =
        `<thead><tr><th>Product</th><th>Type</th><th>Deals</th><th>Open</th><th>Weighted</th></tr></thead><tbody>` +
        (pmix.length ? pmix.slice(0, 12).map(p => `
          <tr>
            <td><strong>${esc(p.product_name || p.product_id)}</strong><div class="kpi-sub">${esc(p.product_id || '')}${p.family ? ' · ' + esc(p.family) : ''}</div></td>
            <td><span class="pill ${p.is_inhouse ? 'INHOUSE' : 'PARTNER'}">${p.is_inhouse ? 'In-House' : '3rd-Party'}</span></td>
            <td class="mono">${Number(p.deals || 0)}</td>
            <td class="mono">${fmtM(p.open_gbp)}</td>
            <td class="mono">${fmtM(p.weighted_gbp)}</td>
          </tr>
        `).join('') : '<tr><td colspan="5" class="kpi-sub">No product mix records for this scope.</td></tr>') +
        `</tbody>`;
      return;
    }

    if (state.rollupView === 'regions') {
      const regs = cockpit.regions || [];
      table.innerHTML =
        `<thead><tr><th>Region</th><th>Weighted</th><th>Target</th><th>GAP</th><th>Status</th></tr></thead><tbody>` +
        (regs.length ? regs.map(r => {
          const wtd = r.weighted_pipeline_gbp != null ? r.weighted_pipeline_gbp : r.weighted_gbp;
          const tl = safeBand(r.traffic_light);
          return `
            <tr>
              <td><strong>${esc(r.region)}</strong><div class="kpi-sub">${r.reps || 0} reps · ${r.open_deals || r.deals || 0} deals</div></td>
              <td class="mono">${fmtM(wtd)}</td>
              <td class="mono">${fmtM(r.target_gbp)}</td>
              <td class="mono">${fmtSignedM(r.gap_gbp)}</td>
              <td><span class="pill ${tl}">${r.attainment_pct || 0}% ${tl}</span></td>
            </tr>
          `;
        }).join('') : '<tr><td colspan="5" class="kpi-sub">No regional breakdown for current scope.</td></tr>') +
        `</tbody>`;
      return;
    }

    // Default: Role-Scoped Team / Territory Rollup
    const rollup = (cockpit.team_rollup && cockpit.team_rollup.length) ? cockpit.team_rollup : [];
    if (!rollup.length && cockpit.regions && cockpit.regions.length) {
      state.rollupView = 'regions';
      renderRollupTable(cockpit);
      return;
    }
    table.innerHTML =
      `<thead><tr><th>Scope / Group</th><th>Deals</th><th>Weighted</th><th>Target</th><th>GAP</th><th>Status</th><th>Health</th></tr></thead><tbody>` +
      (rollup.length ? rollup.map(row => {
        const tl = safeBand(row.traffic_light);
        const hs = row.health_score != null ? Math.round(Number(row.health_score)) : null;
        return `
          <tr>
            <td><strong>${esc(row.label || row.group_key)}</strong>${row.owner ? `<div class="kpi-sub">${esc(row.owner)}</div>` : ''}</td>
            <td class="mono">${Number(row.deals || 0)}</td>
            <td class="mono">${fmtM(row.weighted_gbp)}</td>
            <td class="mono">${fmtM(row.target_gbp)}</td>
            <td class="mono">${fmtSignedM(row.gap_gbp)}</td>
            <td><span class="pill ${tl}">${Number(row.attainment_pct || 0).toFixed(1)}%</span></td>
            <td class="mono">${hs != null ? `<strong>${hs}</strong>/100` : '—'}</td>
          </tr>
        `;
      }).join('') : '<tr><td colspan="7" class="kpi-sub">No team rollup rows available for this scope.</td></tr>') +
      `</tbody>`;
  }

  function renderHealthComponents(health) {
    const el = document.getElementById('health-components');
    if (!el) return;
    const comps = health && health.components;
    if (!comps) {
      el.innerHTML = '<div class="kpi-sub">Health component breakdown unavailable.</div>';
      return;
    }

    let items = [];
    if (Array.isArray(comps)) {
      items = comps.map(c => ({
        label: c.label || c.name || c.key || 'Component',
        score: Number(c.score ?? c.value ?? 0),
        weight: c.weight != null ? `${Math.round(c.weight <= 1 ? c.weight * 100 : c.weight)}% wt` : ''
      }));
    } else if (typeof comps === 'object') {
      items = Object.entries(comps).map(([k, v]) => {
        if (v && typeof v === 'object') {
          return {
            label: v.label || k.replace(/_/g, ' '),
            score: Number(v.score ?? v.value ?? 0),
            weight: v.weight != null ? `${Math.round(v.weight <= 1 ? v.weight * 100 : v.weight)}% wt` : ''
          };
        }
        return { label: k.replace(/_/g, ' '), score: Number(v || 0), weight: '' };
      });
    }

    el.innerHTML = items.map(it => {
      const s = Math.max(0, Math.min(100, Math.round(it.score)));
      const cls = s >= 80 ? 'green' : (s >= 60 ? 'amber' : 'red');
      return `
        <div class="health-comp-item">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:5px;text-transform:capitalize;">
            <strong>${esc(it.label)}</strong>
            <span class="mono">${s}/100</span>
          </div>
          <div class="bar-track"><div class="bar-fill ${cls}" style="width:${s}%;"></div></div>
          ${it.weight ? `<div class="kpi-sub" style="margin-top:3px;font-size:10.5px;">${esc(it.weight)}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  function populateFilterDropdowns(cockpit) {
    const regSel = document.getElementById('filter-region');
    const buSel = document.getElementById('filter-bu');
    const availRegions = cockpit.available_regions
      || (cockpit.filters && cockpit.filters.available_regions)
      || (cockpit.regions || []).map(r => r.region);
    const availBus = cockpit.available_bus
      || (cockpit.filters && cockpit.filters.available_bus)
      || [];

    if (regSel) {
      const regs = ['ALL', ...Array.from(new Set(availRegions.filter(Boolean)))];
      if (!regs.includes(state.region)) state.region = 'ALL';
      regSel.innerHTML = regs.map(r => `<option value="${esc(r)}">${r === 'ALL' ? 'All Regions' : esc(r)}</option>`).join('');
      regSel.value = state.region;
    }

    if (buSel) {
      const bus = ['ALL', ...Array.from(new Set(availBus.filter(Boolean)))];
      if (!bus.includes(state.bu)) state.bu = 'ALL';
      buSel.innerHTML = bus.map(b => `<option value="${esc(b)}">${b === 'ALL' ? 'All BUs' : esc(b)}</option>`).join('');
      buSel.value = state.bu;
    }
  }

  function renderDashboard(cockpit, actions, timeline, snapshotsRes) {
    state.latestCockpit = cockpit;
    state.latestActions = actions || [];
    state.latestTimeline = timeline;
    state.latestSnapshots = snapshotsRes;

    populateFilterDropdowns(cockpit);
    renderTimeTravelBar(timeline, cockpit);
    renderScopeBanner(cockpit);

    const k = cockpit.kpis || {};
    const health = cockpit.health || {};
    const scope = cockpit.scope || {};
    const roleLabel = scope.role_label || state.role.toUpperCase();
    const personName = scope.person_name ? ` · ${scope.person_name}` : '';
    const tl = safeBand(k.traffic_light);
    const healthScore = Math.round(Number(health.score || 0));
    const healthBand = safeBand(health.band || (healthScore >= 80 ? 'Green' : healthScore >= 60 ? 'Amber' : 'Red'));
    const inhouseMix = Number(health.inhouse_mix_pct || 0);
    const inhouseTarget = Number(health.inhouse_target_pct || 60);
    const mixBand = inhouseMix >= inhouseTarget ? 'Green' : (inhouseMix >= inhouseTarget - 10 ? 'Amber' : 'Red');

    document.getElementById('cockpit-title').textContent = `${roleLabel} Dashboard & Steering Cockpit`;
    document.getElementById('role-scope-pill').textContent = `${roleLabel}${personName}`;
    document.getElementById('cockpit-subtitle').textContent =
      `As of ${state.asOfDate || 'Active Date'} · Clean weighted pipeline is ${k.attainment_pct || 0}% of ${fmtM(k.target_gbp)} target (${fmtSignedM(k.gap_gbp)} GAP)${state.macro ? ' · Black Swan Macro Override ON' : ''}.`;

    document.getElementById('kpi-grid').innerHTML = `
      <div class="card">
        <div class="kpi-label">Clean Weighted Pipeline</div>
        <div class="kpi-val">${fmtM(k.weighted_pipeline_gbp)}</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="pill ${tl}">${k.attainment_pct || 0}% of ${fmtM(k.target_gbp)}</span>
          <span class="kpi-sub">${k.coverage_x || 0}x cov · ${k.open_deal_count || 0} open</span>
        </div>
      </div>

      <div class="card">
        <div class="kpi-label">Target GAP</div>
        <div class="kpi-val">${fmtSignedM(k.gap_gbp)}</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="pill ${tl}">${tl} Band</span>
          <span class="kpi-sub">Phantom stripped: ${fmtGBP(k.phantom_lost_stripped_gbp)}</span>
        </div>
      </div>

      <div class="card">
        <div class="kpi-label">Pipeline Health Score</div>
        <div class="kpi-val">${healthScore} <span style="font-size:14px;color:var(--hv-text-muted);font-weight:600;">/ 100</span></div>
        <div class="bar-track" style="margin:4px 0 6px;"><div class="bar-fill ${healthBand.toLowerCase()}" style="width:${Math.max(2, Math.min(100, healthScore))}%;"></div></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <span class="pill ${healthBand}">${healthBand}</span>
          <span class="kpi-sub">${health.stale_deals_count || 0} stale · ${health.slipped_deals_count || 0} slipped</span>
        </div>
      </div>

      <div class="card">
        <div class="kpi-label">In-House Product Mix</div>
        <div class="kpi-val">${inhouseMix.toFixed(1)}%</div>
        <div class="bar-track" style="margin:4px 0 6px;"><div class="bar-fill ${mixBand.toLowerCase()}" style="width:${Math.max(2, Math.min(100, inhouseMix))}%;"></div></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <span class="pill ${mixBand}">${inhouseMix >= inhouseTarget ? 'On Target' : 'Below Target'}</span>
          <span class="kpi-sub">Target &ge; ${inhouseTarget}%</span>
        </div>
      </div>
    `;

    renderWaterfallBridge(cockpit.baseline_bridge || (timeline && timeline.bridge) || null);
    renderTrajectory(timeline, snapshotsRes, cockpit);
    renderRollupTable(cockpit);
    renderHealthComponents(health);

    const stages = cockpit.stages || [];
    const maxStageOpen = Math.max(...stages.map(s => Number(s.open_gbp || 0)), 1);
    document.getElementById('stages-bars').innerHTML = stages.length ? stages.map(s => `
      <div style="margin-bottom:9px;">
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;">
          <span><strong>${esc(s.stage)}</strong> (${s.count || 0})</span>
          <span class="mono">${fmtM(s.open_gbp)} open · ${fmtM(s.weighted_gbp)} wtd</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.max(3, (Number(s.open_gbp || 0) / maxStageOpen) * 100).toFixed(1)}%;"></div></div>
      </div>
    `).join('') : '<p class="kpi-sub">No open stages in active scope.</p>';

    const topReps = cockpit.top_reps || [];
    document.getElementById('reps-table').innerHTML =
      `<thead><tr><th>Sales Rep</th><th>Region</th><th>Deals</th><th>Weighted</th><th>Flags</th></tr></thead><tbody>` +
      (topReps.length ? topReps.slice(0, 6).map(r => `
        <tr>
          <td><strong>${esc(r.rep_name)}</strong></td>
          <td>${esc(r.region || '—')}</td>
          <td class="mono">${r.deals || 0}</td>
          <td class="mono">${fmtM(r.weighted_gbp)}</td>
          <td>${r.anomalies > 0 ? `<span class="pill Amber">${r.anomalies}</span>` : '<span class="pill Green">Clean</span>'}</td>
        </tr>
      `).join('') : '<tr><td colspan="5" class="kpi-sub">No rep contributors in active scope.</td></tr>') + `</tbody>`;

    const pendingCount = (actions || []).filter(a => a.status === 'PENDING').length;
    document.getElementById('badge-pending').textContent = String(pendingCount);
    const actPill = document.getElementById('actions-count-pill');
    if (actPill) actPill.textContent = `${pendingCount} pending`;

    const actionsEl = document.getElementById('actions-list');
    actionsEl.innerHTML = (actions && actions.length) ? actions.map((a, idx) => `
      <div class="action-card ${esc(a.severity)}">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
          <span class="pill ${esc(a.severity)}">${esc(a.rule_id)} · ${esc(a.persona || roleLabel)}</span>
          <span class="pill ${esc(a.status)}">${esc(a.status)}</span>
        </div>
        <div class="action-title">${esc(a.title)}</div>
        <ul class="evidence">${(a.evidence || []).map(e => `<li>${esc(e)}</li>`).join('')}</ul>
        <div class="guardrail">Guardrail: ${esc(a.hitl_guardrail)}</div>
        <div class="btn-row">
          <button class="primary btn-sm" data-act-idx="${idx}" data-opt="Option A">${esc(a.option_a_label || 'Approve Option A')}</button>
          <button class="btn-sm" data-act-idx="${idx}" data-opt="Option B">${esc(a.option_b_label || 'Option B')}</button>
          <button class="btn-sm" data-dismiss-id="${esc(a.id)}">Dismiss</button>
        </div>
      </div>
    `).join('') : '<p class="kpi-sub">No pending HITL recommendations for this role scope.</p>';

    actionsEl.querySelectorAll('[data-act-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = state.latestActions[Number(btn.dataset.actIdx)];
        if (act) openHitlModal(act, btn.dataset.opt);
      });
    });
    actionsEl.querySelectorAll('[data-dismiss-id]').forEach(btn => {
      btn.addEventListener('click', () => dismissAction(btn.dataset.dismissId));
    });

    // Update Tab 3 Deals table & checklist
    renderDealsTab(cockpit);
  }

  /* ================= Tab 2: Daily Changes & Time-Travel ================= */
  function renderCheckpointsTable(timeline) {
    const tbl = document.getElementById('checkpoints-table');
    if (!tbl) return;
    const cps = (timeline && Array.isArray(timeline.checkpoints)) ? timeline.checkpoints : [];
    tbl.innerHTML =
      `<thead><tr><th>Label</th><th>Date</th><th>Weighted</th><th>Action</th></tr></thead><tbody>` +
      (cps.length ? cps.map(cp => `
        <tr>
          <td><strong>${esc(cp.label || 'Locked Baseline')}</strong></td>
          <td class="mono">${esc(cp.checkpoint_date || '')}</td>
          <td class="mono">${cp.weighted_pipeline_gbp != null ? fmtM(cp.weighted_pipeline_gbp) : (cp.weighted_gbp != null ? fmtM(cp.weighted_gbp) : '—')}</td>
          <td><button class="btn-sm" data-jump-date="${esc(cp.checkpoint_date || '')}">Jump</button></td>
        </tr>
      `).join('') : '<tr><td colspan="4" class="kpi-sub">No locked checkpoints yet. Lock the current date above.</td></tr>') +
      `</tbody>`;

    tbl.querySelectorAll('[data-jump-date]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = btn.dataset.jumpDate;
        if (d) rollTimeline({ direction: 'goto', target_date: d });
      });
    });
  }

  function renderChangesLedger(changesRes) {
    state.latestChanges = changesRes;
    const container = document.getElementById('changes-ledger');
    const total = Number((changesRes && changesRes.total_changes) || 0);
    const byDay = (changesRes && Array.isArray(changesRes.by_day)) ? changesRes.by_day : [];

    const badge = document.getElementById('badge-changes');
    if (badge) badge.textContent = String(total);
    const pill = document.getElementById('changes-total-pill');
    if (pill) pill.textContent = `${total} change${total === 1 ? '' : 's'} · ${byDay.length} day${byDay.length === 1 ? '' : 's'}`;

    if (!container) return;
    if (!byDay.length) {
      container.innerHTML = '<p class="kpi-sub" style="padding:10px 0;">No daily deal changes recorded in this scope/date range yet. Edit a deal in Tab 3 or click <strong>Roll +1 Day</strong> above!</p>';
      return;
    }

    container.innerHTML = byDay.map(day => {
      const delta = Number(day.net_weighted_delta_gbp || 0);
      const deltaCls = delta > 0 ? 'Green' : (delta < 0 ? 'Red' : 'INFO');
      const events = Array.isArray(day.events) ? day.events : [];
      return `
        <div class="ledger-day">
          <div class="ledger-day-head">
            <div style="display:flex;align-items:center;gap:8px;">
              <strong class="mono">${esc(day.date)}</strong>
              <span class="pill INFO">${day.count || events.length} event${(day.count || events.length) === 1 ? '' : 's'}</span>
            </div>
            <span class="pill ${deltaCls} mono">Net Wtd Delta: ${fmtSignedGBP(delta)}</span>
          </div>
          <div class="ledger-day-body">
            <table>
              <thead>
                <tr><th>CRM ID</th><th>Account / Field</th><th>Change</th><th>Wtd Delta</th><th>Source</th><th>Actor / Note</th></tr>
              </thead>
              <tbody>
                ${events.map(ev => {
                  const evDelta = Number(ev.delta_weighted_gbp || 0);
                  const dClass = evDelta > 0 ? 'val-pos' : (evDelta < 0 ? 'val-neg' : '');
                  const src = ev.source || 'live_edit';
                  const srcPill = src === 'live_edit' ? 'Green' : (src === 'simulation' ? 'INFO' : 'Amber');
                  return `
                    <tr>
                      <td class="mono">${esc(ev.crm_id || '—')}</td>
                      <td>
                        ${ev.account_name ? `<strong>${esc(ev.account_name)}</strong><div class="kpi-sub">${esc(ev.field_changed || '')}</div>` : `<strong>${esc(ev.field_changed || 'update')}</strong>`}
                      </td>
                      <td class="mono" style="font-size:11.5px;">${esc(ev.old_value != null ? ev.old_value : '—')} &rarr; <strong>${esc(ev.new_value != null ? ev.new_value : '—')}</strong></td>
                      <td class="mono ${dClass}">${fmtSignedGBP(evDelta)}</td>
                      <td><span class="pill ${srcPill}">${esc(src)}</span></td>
                      <td>
                        <div style="font-size:11.5px;"><strong>${esc(ev.changed_by || ev.actor || 'System')}</strong></div>
                        ${ev.note ? `<div class="kpi-sub">${esc(ev.note)}</div>` : ''}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }).join('');
  }

  async function rollTimeline(payload) {
    const body = {
      win_rate_pct: Number(document.getElementById('sim-win-rate')?.value || 20),
      slip_rate_pct: Number(document.getElementById('sim-slip-rate')?.value || 15),
      stage_advance_pct: Number(document.getElementById('sim-stage-adv')?.value || 25),
      new_deals_per_day: Number(document.getElementById('sim-new-deals')?.value || 2),
      actor: actorLabel(),
      ...payload
    };
    try {
      const res = await api('/api/simulate/roll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (res && res.active_date) state.asOfDate = res.active_date;
      const banner = document.getElementById('sim-status-banner');
      const msg = payload.direction === 'reset'
        ? `Reset timeline to Day 1 (${state.asOfDate}).`
        : `Time-Travel updated — Active Date is now ${state.asOfDate}.`;
      if (banner) {
        banner.textContent = msg;
        banner.classList.remove('hidden');
      }
      showToast(msg);
      await loadAll();
    } catch (err) {
      showToast(`Time-travel failed: ${err.message}`, true);
    }
  }

  async function createCheckpoint(label, checkpointDate) {
    const dateVal = normalizeDateStr(checkpointDate || state.asOfDate);
    const lblVal = (label || '').trim() || `${dateVal || 'Current'} · Locked Baseline`;
    try {
      await api('/api/checkpoints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: lblVal,
          checkpoint_date: dateVal || state.asOfDate,
          actor: actorLabel()
        })
      });
      showToast(`Locked baseline checkpoint "${lblVal}".`);
      await loadAll();
    } catch (err) {
      showToast(`Could not lock baseline: ${err.message}`, true);
    }
  }

  /* ================= Tab 3: Deals & Live Status Editor ================= */
  function renderDealsTab(cockpit) {
    const deals = (cockpit && Array.isArray(cockpit.deals)) ? cockpit.deals : [];
    const k = (cockpit && cockpit.kpis) || {};
    const badge = document.getElementById('badge-deals');
    if (badge) badge.textContent = String(deals.length);

    // Populate stage filter options once/dynamically preserving selection
    const stageSel = document.getElementById('deals-stage-filter');
    if (stageSel) {
      const prev = stageSel.value || 'ALL';
      const stages = Array.from(new Set(deals.map(d => d.sales_stage).filter(Boolean)));
      stageSel.innerHTML = ['<option value="ALL">All Stages</option>']
        .concat(stages.map(s => `<option value="${esc(s)}">${esc(s)}</option>`))
        .join('');
      stageSel.value = stages.includes(prev) ? prev : 'ALL';
    }

    renderFilteredDealsTable();

    // Pre-1:1 Meeting Checklist
    const flaggedDeals = deals.filter(d => d.anomaly_flags).slice(0, 4);
    const staleCount = Number((cockpit && cockpit.health && cockpit.health.stale_deals_count) || 0);
    const slippedCount = Number((cockpit && cockpit.health && cockpit.health.slipped_deals_count) || 0);
    const checklistItems = [
      `Confirm GAP status (${k.attainment_pct || 0}% of ${fmtM(k.target_gbp)} target; ${fmtSignedM(k.gap_gbp)} GAP) and top 2 closing risks.`,
      ...(staleCount > 0 ? [`Review ${staleCount} stale deal(s) with no stage movement beyond company threshold.`] : []),
      ...(slippedCount > 0 ? [`Address ${slippedCount} deal(s) with repeated close-date slips.`] : []),
      ...flaggedDeals.map(d => `Prepare blocker update for ${d.account_name} (${d.crm_id}, ${fmtGBP(d.total_amount_gbp)} — ${String(d.anomaly_flags).split(':')[0]}).`),
      'Review pending HITL action drafts and confirm next-week mutual action plans.'
    ];
    const chkEl = document.getElementById('prep-checklist');
    if (chkEl) {
      chkEl.innerHTML = checklistItems.map((item, i) => `
        <label class="checklist-item">
          <input type="checkbox" id="chk-${i}" />
          <span>${esc(item)}</span>
        </label>
      `).join('');
    }
  }

  function renderFilteredDealsTable() {
    const deals = (state.latestCockpit && Array.isArray(state.latestCockpit.deals)) ? state.latestCockpit.deals : [];
    const q = (document.getElementById('deals-search')?.value || '').trim().toLowerCase();
    const stageF = document.getElementById('deals-stage-filter')?.value || 'ALL';
    const flaggedOnly = Boolean(document.getElementById('deals-flagged-only')?.checked);

    const filtered = deals.filter(d => {
      if (stageF !== 'ALL' && d.sales_stage !== stageF) return false;
      if (flaggedOnly && !d.anomaly_flags) return false;
      if (q) {
        const hay = `${d.crm_id || ''} ${d.account_name || ''} ${d.rep_name || ''} ${d.product_name || d.company_product || ''} ${d.country || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const countPill = document.getElementById('deals-scope-count');
    if (countPill) countPill.textContent = `${filtered.length} of ${deals.length} deals`;

    const tbl = document.getElementById('deals-table');
    if (!tbl) return;
    tbl.innerHTML =
      `<thead><tr><th>CRM ID</th><th>Account / Product</th><th>Owner</th><th>Stage</th><th>Amount</th><th>Prob</th><th>Close Date</th><th>Status / Flags</th><th>Action</th></tr></thead><tbody>` +
      (filtered.length ? filtered.map(d => {
        const probPct = getDealProbPct(d);
        const grouping = d.sales_grouping || (String(d.sales_stage || '').toLowerCase().includes('won') ? 'Won' : String(d.sales_stage || '').toLowerCase().includes('lost') ? 'Lost' : 'Open');
        const closeStr = normalizeDateStr(d.close_date) || '—';
        const prodName = d.product_name || d.company_product || '';
        const flagTag = d.anomaly_flags ? `<span class="pill Amber" title="${esc(d.anomaly_flags)}">${esc(String(d.anomaly_flags).split(';')[0].split(':')[0])}</span>` : `<span class="pill ${esc(grouping)}">${esc(grouping)}</span>`;
        return `
          <tr>
            <td class="mono">${esc(d.crm_id)}</td>
            <td>
              <strong>${esc(d.account_name)}</strong>
              ${prodName ? `<div class="kpi-sub">${esc(prodName)}${d.is_inhouse ? ' · In-House' : ''}</div>` : ''}
            </td>
            <td>${esc(d.rep_name || '—')}</td>
            <td>${esc(d.sales_stage || '—')}</td>
            <td class="mono">${fmtGBP(d.total_amount_gbp)}</td>
            <td class="mono">${probPct}%</td>
            <td class="mono">${esc(closeStr)}</td>
            <td>${flagTag}</td>
            <td><button class="btn-sm primary" data-edit-deal="${esc(d.crm_id)}">Update Status</button></td>
          </tr>
        `;
      }).join('') : '<tr><td colspan="9" class="kpi-sub">No deals match your active filter.</td></tr>') + `</tbody>`;

    tbl.querySelectorAll('[data-edit-deal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const crmId = btn.dataset.editDeal;
        const deal = deals.find(x => String(x.crm_id) === String(crmId));
        if (deal) openDealEditModal(deal);
      });
    });
  }

  function openDealEditModal(deal) {
    state.editingDeal = deal;
    document.getElementById('deal-modal-title').textContent = `Update Deal: ${deal.account_name || deal.crm_id}`;
    document.getElementById('deal-modal-sub').textContent =
      `Owner: ${deal.rep_name || '—'} · Region: ${deal.region || '—'}${deal.country ? ' (' + deal.country + ')' : ''}`;
    document.getElementById('deal-modal-crm-pill').textContent = deal.crm_id || 'CRM';

    const stageSel = document.getElementById('deal-edit-stage');
    const curStage = deal.sales_stage || 'Opportunity Qualified';
    const stages = Array.from(new Set([...CANONICAL_STAGES, curStage]));
    stageSel.innerHTML = stages.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    stageSel.value = curStage;

    const grpSel = document.getElementById('deal-edit-grouping');
    const inferredGrp = deal.sales_grouping
      || (curStage.toLowerCase().includes('won') ? 'Won' : curStage.toLowerCase().includes('lost') ? 'Lost' : 'Open');
    grpSel.value = ['Open', 'Won', 'Lost'].includes(inferredGrp) ? inferredGrp : 'Open';

    document.getElementById('deal-edit-prob').value = getDealProbPct(deal);
    document.getElementById('deal-edit-amount').value = Math.round(Number(deal.total_amount_gbp || 0));
    document.getElementById('deal-edit-close').value = normalizeDateStr(deal.close_date) || normalizeDateStr(state.asOfDate) || '';
    document.getElementById('deal-edit-note').value = '';

    updateDealEditPreview();
    document.getElementById('deal-edit-modal').classList.remove('hidden');
  }

  function updateDealEditPreview() {
    const deal = state.editingDeal;
    const box = document.getElementById('deal-edit-preview');
    if (!deal || !box) return;
    const curAmt = Number(deal.total_amount_gbp || 0);
    const curProb = getDealProbPct(deal);
    const curGrp = deal.sales_grouping || 'Open';
    const curWtd = curGrp === 'Lost' ? 0 : curAmt * (curProb / 100);

    const newAmt = Number(document.getElementById('deal-edit-amount').value || 0);
    const newProb = Math.max(0, Math.min(100, Number(document.getElementById('deal-edit-prob').value || 0)));
    const newGrp = document.getElementById('deal-edit-grouping').value || 'Open';
    const newWtd = newGrp === 'Lost' ? 0 : newAmt * (newProb / 100);
    const delta = newWtd - curWtd;
    const deltaCls = delta > 0 ? 'val-pos' : (delta < 0 ? 'val-neg' : '');

    box.innerHTML = `
      <div><span class="kpi-sub">Current Weighted:</span> <strong class="mono">${fmtGBP(curWtd)}</strong></div>
      <div><span class="kpi-sub">New Weighted:</span> <strong class="mono val-accent">${fmtGBP(newWtd)}</strong></div>
      <div><span class="kpi-sub">Impact:</span> <strong class="mono ${deltaCls}">${fmtSignedGBP(delta)}</strong></div>
    `;
  }

  async function saveDealEdit() {
    const deal = state.editingDeal;
    if (!deal) return;
    const payload = {
      sales_stage: document.getElementById('deal-edit-stage').value,
      prob_pct: Number(document.getElementById('deal-edit-prob').value || 0),
      total_amount_gbp: Number(document.getElementById('deal-edit-amount').value || 0),
      close_date: document.getElementById('deal-edit-close').value,
      sales_grouping: document.getElementById('deal-edit-grouping').value,
      actor: actorLabel(),
      note: document.getElementById('deal-edit-note').value.trim()
    };
    try {
      const res = await api(`/api/deals/${encodeURIComponent(deal.crm_id)}/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      document.getElementById('deal-edit-modal').classList.add('hidden');
      const evCount = Array.isArray(res.events_created) ? res.events_created.length : Number(res.events_created || 1);
      showToast(`Updated ${deal.crm_id} (${evCount} change event${evCount === 1 ? '' : 's'} logged). KPIs recalculated.`);
      await loadAll();
    } catch (err) {
      showToast(`Deal update failed: ${err.message}`, true);
    }
  }

  /* ================= Tab 4: Role-Specific Reports Studio ================= */
  function buildReportUrl(format) {
    const r = state.reportRole || state.role;
    const p = state.reportPersonId || '';
    return `/api/reports/generate?role=${encodeURIComponent(r)}&person_id=${encodeURIComponent(p)}&format=${encodeURIComponent(format)}`;
  }

  async function generateInlineReport() {
    const bodyEl = document.getElementById('report-preview-body');
    if (!bodyEl) return;
    bodyEl.innerHTML = '<p class="kpi-sub">Generating role-scoped report...</p>';
    try {
      const rep = await api(buildReportUrl('json'));
      renderInlineReportPreview(rep);
    } catch (err) {
      bodyEl.innerHTML = `<div class="banner">Could not generate report preview: ${esc(err.message)}</div>`;
    }
  }

  function renderInlineReportPreview(rep) {
    const bodyEl = document.getElementById('report-preview-body');
    if (!bodyEl || !rep) return;

    const title = rep.title || rep.report_title || `${(rep.scope && rep.scope.role_label) || state.reportRole} Report`;
    const subtitle = rep.subtitle || rep.format_label || rep.report_type || 'Need-to-Know Scoped Pipeline Intelligence';
    const asOf = rep.as_of_date || rep.active_date || state.asOfDate || '';
    const scope = rep.scope || {};
    const k = rep.kpis || {};
    const health = rep.health || {};
    const bridge = rep.baseline_bridge || rep.bridge || null;

    let html = `
      <div class="report-doc-header">
        <div>
          <div class="kpi-label">${esc(rep.report_format || rep.format_name || 'HELMSMAN ROLE REPORT')}</div>
          <h2 style="margin:4px 0 2px;font-size:19px;">${esc(title)}</h2>
          <div class="kpi-sub">${esc(subtitle)}</div>
        </div>
        <div style="text-align:right;">
          <span class="pill INFO">${esc(scope.role_label || state.reportRole)}</span>
          ${scope.person_name ? `<div style="font-size:12.5px;font-weight:700;margin-top:4px;">${esc(scope.person_name)}</div>` : ''}
          ${asOf ? `<div class="kpi-sub mono">As of ${esc(asOf)}</div>` : ''}
        </div>
      </div>
    `;

    if (scope.visible_summary || scope.hidden_summary) {
      html += `
        <div class="scope-banner-grid" style="margin-bottom:14px;">
          <div class="scope-col visible-col">
            <span class="scope-col-label">Included Scope</span>
            <span class="scope-col-val">${esc(scope.visible_summary || 'Active responsibility scope')}</span>
          </div>
          <div class="scope-col hidden-col">
            <span class="scope-col-label">Excluded (Need-to-Know)</span>
            <span class="scope-col-val">${esc(scope.hidden_summary || 'Out-of-scope data masked')}</span>
          </div>
        </div>
      `;
    }

    if (k && (k.weighted_pipeline_gbp != null || k.target_gbp != null)) {
      const tl = safeBand(k.traffic_light);
      html += `
        <div class="grid grid-4" style="margin-bottom:14px;">
          <div class="bridge-cell"><div class="bridge-cell-lbl">Clean Weighted</div><div class="bridge-cell-val val-accent">${fmtM(k.weighted_pipeline_gbp)}</div></div>
          <div class="bridge-cell"><div class="bridge-cell-lbl">Target</div><div class="bridge-cell-val">${fmtM(k.target_gbp)}</div></div>
          <div class="bridge-cell"><div class="bridge-cell-lbl">GAP / Band</div><div class="bridge-cell-val">${fmtSignedM(k.gap_gbp)} <span class="pill ${tl}">${k.attainment_pct || 0}%</span></div></div>
          <div class="bridge-cell"><div class="bridge-cell-lbl">Pipeline Health</div><div class="bridge-cell-val">${health.score != null ? Math.round(health.score) + ' / 100' : '—'}</div></div>
        </div>
      `;
    }

    if (rep.executive_summary || rep.summary) {
      const sumText = typeof (rep.executive_summary || rep.summary) === 'string'
        ? (rep.executive_summary || rep.summary)
        : '';
      if (sumText) {
        html += `<div class="report-section"><h4>Executive Summary</h4><p style="margin:0;font-size:13px;color:var(--hv-text-secondary);">${esc(sumText)}</p></div>`;
      }
    }

    if (bridge) {
      html += `
        <div class="report-section">
          <h4>Baseline vs. Current Bridge (${esc(bridge.baseline_date || 'Start')} &rarr; ${esc(bridge.active_date || asOf)})</h4>
          <div class="bridge-strip">
            <div class="bridge-cell"><div class="bridge-cell-lbl">Start</div><div class="bridge-cell-val">${fmtM(bridge.start_weighted_gbp)}</div></div>
            <div class="bridge-cell"><div class="bridge-cell-lbl">New Deals</div><div class="bridge-cell-val val-pos">${fmtSignedM(bridge.new_deals_gbp)}</div></div>
            <div class="bridge-cell"><div class="bridge-cell-lbl">Upside</div><div class="bridge-cell-val val-pos">${fmtSignedM(bridge.upside_moves_gbp)}</div></div>
            <div class="bridge-cell"><div class="bridge-cell-lbl">Downside/Slips</div><div class="bridge-cell-val val-amber">${fmtSignedM(-Math.abs(Number(bridge.downside_slips_gbp || 0)))}</div></div>
            <div class="bridge-cell"><div class="bridge-cell-lbl">Closed Won</div><div class="bridge-cell-val val-pos">${fmtM(Math.abs(Number(bridge.closed_won_gbp || 0)))}</div></div>
            <div class="bridge-cell"><div class="bridge-cell-lbl">Current</div><div class="bridge-cell-val val-accent">${fmtM(bridge.current_weighted_gbp)}</div></div>
          </div>
        </div>
      `;
    }

    // Generic structured sections array support
    if (Array.isArray(rep.sections) && rep.sections.length) {
      for (const sec of rep.sections) {
        html += `<div class="report-section"><h4>${esc(sec.title || 'Section')}</h4>`;
        if (sec.summary) html += `<p class="kpi-sub" style="margin-bottom:8px;">${esc(sec.summary)}</p>`;
        if (Array.isArray(sec.bullets) && sec.bullets.length) {
          html += `<ul class="evidence">${sec.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>`;
        }
        if (Array.isArray(sec.items) && sec.items.length && typeof sec.items[0] === 'string') {
          html += `<ul class="evidence">${sec.items.map(b => `<li>${esc(b)}</li>`).join('')}</ul>`;
        }
        const rows = Array.isArray(sec.rows) ? sec.rows : (Array.isArray(sec.table) ? sec.table : (Array.isArray(sec.items) && typeof sec.items[0] === 'object' ? sec.items : null));
        if (rows && rows.length) {
          const cols = Object.keys(rows[0]).slice(0, 8);
          html += `<div style="overflow-x:auto;"><table><thead><tr>${cols.map(c => `<th>${esc(c.replace(/_/g, ' '))}</th>`).join('')}</tr></thead><tbody>` +
            rows.slice(0, 15).map(r => `<tr>${cols.map(c => `<td>${esc(formatCellVal(c, r[c]))}</td>`).join('')}</tr>`).join('') +
            `</tbody></table></div>`;
        }
        html += `</div>`;
      }
    }

    // Top-level structured arrays (team_rollup, product_mix, top_deals, daily_changes, recommendations, checklist)
    const rollup = rep.team_rollup || rep.rollup;
    if (Array.isArray(rollup) && rollup.length) {
      html += `
        <div class="report-section">
          <h4>Scoped Team / Territory Rollup</h4>
          <div style="overflow-x:auto;"><table>
            <thead><tr><th>Group</th><th>Deals</th><th>Weighted</th><th>Target</th><th>GAP</th><th>Attainment</th></tr></thead>
            <tbody>${rollup.map(r => `
              <tr>
                <td><strong>${esc(r.label || r.group_key || r.region || '—')}</strong></td>
                <td class="mono">${r.deals || r.open_deals || 0}</td>
                <td class="mono">${fmtM(r.weighted_gbp ?? r.weighted_pipeline_gbp)}</td>
                <td class="mono">${fmtM(r.target_gbp)}</td>
                <td class="mono">${fmtSignedM(r.gap_gbp)}</td>
                <td><span class="pill ${safeBand(r.traffic_light)}">${r.attainment_pct || 0}%</span></td>
              </tr>
            `).join('')}</tbody>
          </table></div>
        </div>
      `;
    }

    if (Array.isArray(rep.product_mix) && rep.product_mix.length) {
      html += `
        <div class="report-section">
          <h4>In-House Product &amp; Portfolio Mix</h4>
          <div style="overflow-x:auto;"><table>
            <thead><tr><th>Product</th><th>Type</th><th>Deals</th><th>Open</th><th>Weighted</th></tr></thead>
            <tbody>${rep.product_mix.slice(0, 10).map(p => `
              <tr>
                <td><strong>${esc(p.product_name || p.product_id)}</strong></td>
                <td><span class="pill ${p.is_inhouse ? 'INHOUSE' : 'PARTNER'}">${p.is_inhouse ? 'In-House' : '3rd-Party'}</span></td>
                <td class="mono">${p.deals || 0}</td>
                <td class="mono">${fmtM(p.open_gbp)}</td>
                <td class="mono">${fmtM(p.weighted_gbp)}</td>
              </tr>
            `).join('')}</tbody>
          </table></div>
        </div>
      `;
    }

    const deals = rep.top_deals || rep.at_risk_deals || rep.key_deals;
    if (Array.isArray(deals) && deals.length) {
      html += `
        <div class="report-section">
          <h4>Priority &amp; At-Risk Opportunities</h4>
          <div style="overflow-x:auto;"><table>
            <thead><tr><th>CRM ID</th><th>Account</th><th>Owner</th><th>Stage</th><th>Amount</th><th>Prob</th></tr></thead>
            <tbody>${deals.slice(0, 10).map(d => `
              <tr>
                <td class="mono">${esc(d.crm_id)}</td>
                <td><strong>${esc(d.account_name)}</strong></td>
                <td>${esc(d.rep_name || '—')}</td>
                <td>${esc(d.sales_stage || '—')}</td>
                <td class="mono">${fmtGBP(d.total_amount_gbp)}</td>
                <td class="mono">${getDealProbPct(d)}%</td>
              </tr>
            `).join('')}</tbody>
          </table></div>
        </div>
      `;
    }

    const changes = rep.recent_changes || rep.daily_changes;
    if (Array.isArray(changes) && changes.length) {
      html += `
        <div class="report-section">
          <h4>Recent Daily Deal Movements</h4>
          <ul class="evidence">${changes.slice(0, 10).map(c =>
            typeof c === 'string'
              ? `<li>${esc(c)}</li>`
              : `<li><strong class="mono">${esc(c.event_date || c.date || '')}</strong> · ${esc(c.crm_id || '')} ${esc(c.field_changed || '')}: ${esc(c.old_value ?? '')} &rarr; ${esc(c.new_value ?? '')} (${fmtSignedGBP(c.delta_weighted_gbp || 0)})</li>`
          ).join('')}</ul>
        </div>
      `;
    }

    const recs = rep.recommendations || rep.actions || rep.highlights || rep.checklist;
    if (Array.isArray(recs) && recs.length) {
      html += `
        <div class="report-section">
          <h4>Recommended Actions &amp; Focus Points</h4>
          <ul class="evidence">${recs.slice(0, 10).map(r =>
            typeof r === 'string' ? `<li>${esc(r)}</li>` : `<li><strong>${esc(r.title || r.rule_id || 'Action')}</strong>${r.summary ? ' — ' + esc(r.summary) : ''}</li>`
          ).join('')}</ul>
        </div>
      `;
    }

    bodyEl.innerHTML = html;
  }

  function formatCellVal(colName, v) {
    if (v == null) return '—';
    if (typeof v === 'boolean') return v ? 'Yes' : 'No';
    if (typeof v === 'number') {
      if (colName.endsWith('_gbp')) return fmtGBP(v);
      if (colName.endsWith('_pct')) return `${v}%`;
      return v.toLocaleString('en-GB');
    }
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }

  /* ================= Tab 5: Products, Team & Health Setup ================= */
  function renderHealthRulesForm(rulesRes) {
    const rules = (rulesRes && rulesRes.rules) ? rulesRes.rules : (rulesRes || {});
    state.latestHealthRules = { ...rules };
    const form = document.getElementById('health-rules-form');
    if (!form) return;

    const defs = [
      { key: 'green_attainment_pct', label: 'Green Attainment Threshold (%)', step: '1', def: 95, help: 'Weighted + Won >= threshold = Green' },
      { key: 'amber_attainment_pct', label: 'Amber Attainment Threshold (%)', step: '1', def: 80, help: 'Between Amber and Green = Amber; below = Red' },
      { key: 'min_coverage_ratio', label: 'Minimum Coverage Ratio (x)', step: '0.1', def: 3.5, help: 'Open pipeline ÷ remaining quota target' },
      { key: 'stale_deal_days', label: 'Stale Deal Threshold (Days)', step: '1', def: 21, help: 'Days with no movement before Stale flag' },
      { key: 'max_close_date_slips', label: 'Max Close-Date Slips', step: '1', def: 2, help: 'Slips allowed before Chronic Slippage flag' },
      { key: 'prob_anomaly_tolerance', label: 'Prob Anomaly Tolerance (pts)', step: '1', def: 40, help: '|Rep Prob - Stage Norm| tolerance' },
      { key: 'inhouse_mix_target_pct', label: 'In-House Product Mix Target (%)', step: '1', def: 60, help: 'Target share of pipeline from in-house IP' }
    ];

    form.innerHTML = defs.map(d => {
      const val = rules[d.key] != null ? rules[d.key] : d.def;
      return `
        <div class="rule-box">
          <label for="rule-${esc(d.key)}">${esc(d.label)}</label>
          <input id="rule-${esc(d.key)}" data-rule-key="${esc(d.key)}" type="number" step="${d.step}" value="${esc(val)}" class="mono" />
          <div class="kpi-sub">${esc(d.help)}</div>
        </div>
      `;
    }).join('');
  }

  function renderProductsSetupTable() {
    const tbl = document.getElementById('products-setup-table');
    const sub = document.getElementById('products-summary-sub');
    if (!tbl) return;

    const all = state.latestProducts || [];
    const inhouseCount = all.filter(p => Boolean(p.is_inhouse)).length;
    if (sub) sub.textContent = `${inhouseCount} of ${all.length} products tagged as strategic In-House IP products.`;

    const q = (document.getElementById('products-search')?.value || '').trim().toLowerCase();
    const list = all.filter(p => {
      if (!q) return true;
      return `${p.product_id || ''} ${p.product_name || ''} ${p.product_family || p.family || ''} ${p.strategic_priority || ''}`.toLowerCase().includes(q);
    });

    const priorities = ['Flagship', 'Growth', 'Maintain', 'Sunset'];
    tbl.innerHTML =
      `<thead><tr><th>Code</th><th>In-House</th><th>Product Name</th><th>Family</th><th>Strategic Priority</th></tr></thead><tbody>` +
      (list.length ? list.map(p => {
        const idx = all.indexOf(p);
        const fam = p.product_family != null ? p.product_family : (p.family || '');
        const prio = p.strategic_priority || 'Growth';
        return `
          <tr>
            <td class="mono">${esc(p.product_id)}</td>
            <td>
              <label class="inline-check">
                <input type="checkbox" data-prod-idx="${idx}" data-prod-field="is_inhouse" ${p.is_inhouse ? 'checked' : ''} />
                <span class="pill ${p.is_inhouse ? 'INHOUSE' : 'PARTNER'}">${p.is_inhouse ? 'In-House' : '3rd-Party'}</span>
              </label>
            </td>
            <td><input type="text" class="tbl-input" data-prod-idx="${idx}" data-prod-field="product_name" value="${esc(p.product_name || p.product_id)}" /></td>
            <td><input type="text" class="tbl-input" data-prod-idx="${idx}" data-prod-field="product_family" value="${esc(fam)}" /></td>
            <td>
              <select class="tbl-input" data-prod-idx="${idx}" data-prod-field="strategic_priority">
                ${priorities.map(pr => `<option value="${pr}" ${pr === prio ? 'selected' : ''}>${pr}</option>`).join('')}
              </select>
            </td>
          </tr>
        `;
      }).join('') : '<tr><td colspan="5" class="kpi-sub">No products found.</td></tr>') + `</tbody>`;

    tbl.querySelectorAll('[data-prod-idx]').forEach(el => {
      const evt = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        const idx = Number(el.dataset.prodIdx);
        const field = el.dataset.prodField;
        const prod = state.latestProducts[idx];
        if (!prod) return;
        if (field === 'is_inhouse') {
          prod.is_inhouse = el.checked;
          renderProductsSetupTable();
        } else if (field === 'product_family') {
          prod.product_family = el.value;
          prod.family = el.value;
        } else {
          prod[field] = el.value;
        }
      });
    });
  }

  function renderSalesPeopleTable() {
    const tbl = document.getElementById('sales-people-table');
    const sub = document.getElementById('people-summary-sub');
    if (!tbl) return;

    const all = state.latestSalesPeople || [];
    if (sub) sub.textContent = `${all.length} people configured across Executive, Country, 2nd-Line, 1st-Line, and Sales Rep tiers.`;

    const q = (document.getElementById('people-search')?.value || '').trim().toLowerCase();
    const list = all.filter(p => {
      if (!q) return true;
      return `${p.rep_id || p.person_id || ''} ${p.display_name || p.name || ''} ${p.role_level || ''} ${p.region || ''} ${p.country || ''} ${p.manager_1st_id || ''}`.toLowerCase().includes(q);
    });

    tbl.innerHTML =
      `<thead><tr><th>ID</th><th>Name</th><th>Role</th><th>Region / Country</th><th>1st-Line Manager</th><th>2nd-Line Manager</th><th>Annual Target (GBP)</th></tr></thead><tbody>` +
      (list.length ? list.map(p => {
        const idx = all.indexOf(p);
        const pid = p.rep_id || p.person_id || '';
        const name = p.display_name || p.name || pid;
        return `
          <tr>
            <td class="mono">${esc(pid)}</td>
            <td><strong>${esc(name)}</strong></td>
            <td><span class="pill INFO">${esc(p.role_level || 'rep')}</span></td>
            <td>${esc(p.region || '—')}${p.country ? ' / ' + esc(p.country) : ''}</td>
            <td><input type="text" class="tbl-input" data-ppl-idx="${idx}" data-ppl-field="manager_1st_id" value="${esc(p.manager_1st_id || '')}" placeholder="Manager 1st ID" /></td>
            <td><input type="text" class="tbl-input" data-ppl-idx="${idx}" data-ppl-field="manager_2nd_id" value="${esc(p.manager_2nd_id || '')}" placeholder="Manager 2nd ID" /></td>
            <td><input type="number" step="50000" min="0" class="tbl-input-num mono" data-ppl-idx="${idx}" data-ppl-field="annual_target_gbp" value="${Math.round(Number(p.annual_target_gbp || 0))}" /></td>
          </tr>
        `;
      }).join('') : '<tr><td colspan="7" class="kpi-sub">No sales people match filter.</td></tr>') + `</tbody>`;

    tbl.querySelectorAll('[data-ppl-idx]').forEach(el => {
      el.addEventListener('input', () => {
        const idx = Number(el.dataset.pplIdx);
        const field = el.dataset.pplField;
        const person = state.latestSalesPeople[idx];
        if (!person) return;
        person[field] = field === 'annual_target_gbp' ? Number(el.value || 0) : el.value;
      });
    });
  }

  async function loadSetupData() {
    const [prodRes, pplRes, rulesRes] = await Promise.all([
      apiSafe('/api/products', undefined, { products: [] }),
      apiSafe('/api/sales-people', undefined, { sales_people: [] }),
      apiSafe('/api/health-rules', undefined, { rules: {} })
    ]);
    state.latestProducts = Array.isArray(prodRes) ? prodRes : (prodRes.products || []);
    state.latestSalesPeople = Array.isArray(pplRes) ? pplRes : (pplRes.sales_people || []);
    renderHealthRulesForm(rulesRes);
    renderProductsSetupTable();
    renderSalesPeopleTable();
  }

  /* ================= Tab 6: Targets & What-If ================= */
  function renderTargetsForm(targets, activeRegions) {
    state.latestTargets = targets || {};
    const regions = Array.from(new Set([...(activeRegions || []), ...Object.keys(state.latestTargets)])).filter(Boolean).sort();
    const form = document.getElementById('targets-form');
    if (!form) return;
    form.innerHTML = regions.map(reg => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <label style="font-weight:700;font-size:13px;">${esc(reg)}</label>
        <input type="number" step="100000" min="0" data-target-region="${esc(reg)}" value="${Math.round(state.latestTargets[reg] || 0)}" style="width:190px;text-align:right;" class="mono" />
      </div>
    `).join('');
  }

  async function runWhatIf() {
    const cov = parseFloat(document.getElementById('sl-cov').value);
    const win = parseFloat(document.getElementById('sl-win').value);
    const call = parseFloat(document.getElementById('sl-call').value);
    document.getElementById('lbl-cov').textContent = cov.toFixed(1) + 'x';
    document.getElementById('lbl-win').textContent = (win >= 0 ? '+' : '') + win + '%';
    document.getElementById('lbl-call').textContent = call.toFixed(1) + 'x';
    try {
      const res = await api('/api/what-if', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coverage_multiplier: cov,
          win_rate_lift_pct: win,
          call_pressure_multiplier: call,
          hygiene_cleanup_enabled: true
        })
      });
      document.getElementById('whatif-output').innerHTML = `
        ${res.burnout_warning ? `<div class="banner">${esc(res.burnout_warning)}</div>` : ''}
        <div class="kpi-label">Projected Weighted Forecast</div>
        <div class="kpi-val">${fmtM(res.projected_weighted_gbp)}</div>
        <div class="mono" style="font-size:13px;">
          Attainment: <strong>${res.projected_attainment_pct}%</strong> ·
          Projected GAP: <strong>${fmtSignedM(res.projected_gap_gbp)}</strong> ·
          Delta vs Baseline: <strong>${fmtSignedM(res.gap_closed_gbp)}</strong>
        </div>
      `;
    } catch (err) {
      document.getElementById('whatif-output').innerHTML = `<div class="kpi-sub">What-If unavailable: ${esc(err.message)}</div>`;
    }
  }

  /* ================= Tab 7: Data Quality, CSV & Audit ================= */
  function renderQuality(quality) {
    const h = (quality && quality.hygiene_summary) || {};
    const sb = h.structural_blanks_protected || {};
    const ex = (quality && quality.flagged_examples) || {};
    const totalIssues = (h.phantom_closed_lost_rows || 0) + (h.prob_anomaly_rows || 0) + (h.country_needs_human_review_count || 0);
    const badge = document.getElementById('badge-hygiene');
    if (badge) badge.textContent = String(totalIssues);

    document.getElementById('quality-summary').innerHTML = `
      <div class="card"><div class="kpi-label">Phantom Lost Stripped</div><div class="kpi-val">${fmtGBP(h.phantom_closed_lost_weighted_gbp || 0)}</div><div class="kpi-sub">${h.phantom_closed_lost_rows || 0} Closed-Lost rows auto-zeroed</div></div>
      <div class="card"><div class="kpi-label">FY Qtr Derived</div><div class="kpi-val">${h.fy_qtr_derived_count || 0}</div><div class="kpi-sub">Deterministic April-1 fiscal calendar</div></div>
      <div class="card"><div class="kpi-label">Standalone Parents Protected</div><div class="kpi-val">${sb.parent_account_standalone || 0}</div><div class="kpi-sub">Structural blank — zero random fill</div></div>
      <div class="card"><div class="kpi-label">Prob Anomalies / Far-Future</div><div class="kpi-val">${h.prob_anomaly_rows || 0} / ${h.far_future_close_date_rows || 0}</div><div class="kpi-sub">${fmtM(h.prob_anomaly_open_value_gbp || 0)} anomaly value</div></div>
    `;

    document.getElementById('anomalies-table').innerHTML =
      `<thead><tr><th>CRM ID</th><th>Account</th><th>Stage</th><th>Amount</th><th>Rep vs Norm</th></tr></thead><tbody>` +
      ((ex.top_prob_anomalies || []).map(a => `
        <tr>
          <td class="mono">${esc(a.crm_id)}</td>
          <td><strong>${esc(a.account_name)}</strong><div class="kpi-sub">${esc(a.region)} · ${esc(a.rep_name)}</div></td>
          <td>${esc(a.sales_stage)}</td>
          <td class="mono">${fmtGBP(a.total_amount_gbp)}</td>
          <td class="mono"><span class="pill Amber">${Math.round((a.rep_prob || 0) * 100)}% vs ${Math.round((a.stage_norm_prob || 0) * 100)}%</span></td>
        </tr>
      `).join('') || '<tr><td colspan="5">No probability anomalies detected.</td></tr>') + `</tbody>`;

    document.getElementById('phantom-table').innerHTML =
      `<thead><tr><th>CRM ID</th><th>Account</th><th>Lost Amt</th><th>Raw Prob</th><th>Stripped</th></tr></thead><tbody>` +
      ((ex.phantom_closed_lost || []).map(p => `
        <tr>
          <td class="mono">${esc(p.crm_id)}</td>
          <td>${esc(p.account_name)}</td>
          <td class="mono">${fmtGBP(p.total_amount_gbp)}</td>
          <td class="mono">${Math.round((p.raw_prob || 0) * 100)}%</td>
          <td class="mono"><span class="pill Red">-${fmtGBP(p.phantom_weighted_gbp)}</span></td>
        </tr>
      `).join('') || '<tr><td colspan="5">Zero phantom Closed-Lost deals found.</td></tr>') + `</tbody>`;

    document.getElementById('country-review-table').innerHTML =
      `<thead><tr><th>CRM ID</th><th>Account</th><th>Region / Area</th><th>Amount</th></tr></thead><tbody>` +
      ((ex.country_needs_human_review || []).map(c => `
        <tr>
          <td class="mono">${esc(c.crm_id)}</td>
          <td>${esc(c.account_name)}</td>
          <td>${esc(c.region)} / ${esc(c.area)}</td>
          <td class="mono">${fmtGBP(c.total_amount_gbp)}</td>
        </tr>
      `).join('') || '<tr><td colspan="4">All countries cleanly populated or resolved.</td></tr>') + `</tbody>`;
  }

  function renderAuditAndSnapshots(snapshotsRes, auditRes) {
    const snaps = (snapshotsRes && snapshotsRes.uploaded_snapshots) || [];
    const entries = (auditRes && auditRes.entries) || [];
    const badge = document.getElementById('badge-audit');
    if (badge) badge.textContent = `${entries.length} entries`;

    document.getElementById('snapshots-table').innerHTML =
      `<thead><tr><th>ID</th><th>Label</th><th>Source File</th><th>Rows</th><th>Open Pipeline</th><th>Clean Weighted</th><th>Phantom Stripped</th><th>Created (UTC)</th></tr></thead><tbody>` +
      (snaps.length ? snaps.map(s => `
        <tr>
          <td class="mono">#${s.id}</td>
          <td><strong>${esc(s.snapshot_label)}</strong></td>
          <td class="mono">${esc(s.source_filename)}</td>
          <td class="mono">${s.row_count}</td>
          <td class="mono">${fmtM(s.open_pipeline_gbp)}</td>
          <td class="mono">${fmtM(s.clean_weighted_gbp)}</td>
          <td class="mono">${fmtGBP(s.phantom_stripped_gbp)}</td>
          <td class="mono">${esc(s.created_at)}</td>
        </tr>
      `).join('') : '<tr><td colspan="8" class="kpi-sub">No snapshots uploaded yet.</td></tr>') + `</tbody>`;

    document.getElementById('audit-table').innerHTML =
      `<thead><tr><th>Time (UTC)</th><th>Actor</th><th>Event</th><th>Detail</th></tr></thead><tbody>` +
      (entries.length ? entries.map(e => `
        <tr>
          <td class="mono">${esc(e.event_time)}</td>
          <td><strong>${esc(e.actor)}</strong></td>
          <td><span class="pill APPROVED">${esc(e.event_type)}</span></td>
          <td>${esc(e.detail)}</td>
        </tr>
      `).join('') : '<tr><td colspan="4" class="kpi-sub">No audit log entries yet.</td></tr>') + `</tbody>`;
  }

  async function previewCsvText(filename, csvText) {
    state.pendingFilename = filename;
    state.pendingCsvText = csvText;
    try {
      const prev = await api('/api/preview-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv_text: csvText })
      });
      state.pendingMapping = { ...(prev.detected_mapping || {}) };
      document.getElementById('preview-meta').textContent = `${filename} · ${prev.total_rows} rows · ${prev.headers.length} columns`;
      document.getElementById('mapping-grid').innerHTML = (prev.canonical_fields || []).map(field => {
        const current = (prev.detected_mapping && prev.detected_mapping[field]) || '';
        const opts = ['<option value="">(Unmapped / Optional)</option>']
          .concat((prev.headers || []).map(h => `<option value="${esc(h)}" ${h === current ? 'selected' : ''}>${esc(h)}</option>`))
          .join('');
        return `<div class="mapping-item"><label>${esc(field)}</label><select data-map-field="${esc(field)}">${opts}</select></div>`;
      }).join('');

      const showHeaders = (prev.headers || []).slice(0, 8);
      document.getElementById('preview-table').innerHTML =
        `<thead><tr>${showHeaders.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>` +
        (prev.sample_rows || []).map(r => `<tr>${showHeaders.map(h => `<td>${esc(r[h] || '')}</td>`).join('')}</tr>`).join('') +
        `</tbody>`;

      document.getElementById('mapping-card').classList.remove('hidden');
    } catch (err) {
      showToast(`CSV preview failed: ${err.message}`, true);
    }
  }

  /* ================= HITL Modal ================= */
  function openHitlModal(action, opt) {
    state.modalAction = action;
    state.modalOption = opt;
    document.getElementById('modal-title').textContent = `${opt}: ${action.title}`;
    document.getElementById('modal-subject').value = action.draft_subject || '';
    document.getElementById('modal-body').value = action.draft_body || '';
    document.getElementById('modal-feedback').value = '';
    document.getElementById('draft-modal').classList.remove('hidden');
  }

  async function dismissAction(id) {
    try {
      await api(`/api/actions/${encodeURIComponent(id)}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: 'DISMISSED', chosen_option: 'Dismissed', actor: actorLabel() })
      });
      showToast(`Action ${id} dismissed and logged.`);
      await loadAll();
    } catch (err) {
      showToast(`Dismiss failed: ${err.message}`, true);
    }
  }

  /* ================= Master Load Cycle ================= */
  async function loadAll() {
    const cockpitQ = `region=${encodeURIComponent(state.region)}&bu=${encodeURIComponent(state.bu)}&macro_override=${state.macro}&role=${encodeURIComponent(state.role)}&person_id=${encodeURIComponent(state.personId)}&as_of_date=${encodeURIComponent(state.asOfDate)}`;
    const changesQ = `role=${encodeURIComponent(state.role)}&person_id=${encodeURIComponent(state.personId)}&date_from=${encodeURIComponent(state.changesDateFrom)}&date_to=${encodeURIComponent(state.changesDateTo)}`;

    try {
      const [health, cockpit, timeline, changesRes, quality, actionsRes, targetsRes, snapshotsRes, auditRes] = await Promise.all([
        apiSafe('/api/health', undefined, {}),
        api(`/api/cockpit?${cockpitQ}`),
        apiSafe('/api/timeline', undefined, { available_dates: [], checkpoints: [], daily_series: [] }),
        apiSafe(`/api/changes?${changesQ}`, undefined, { total_changes: 0, by_day: [] }),
        apiSafe('/api/data-quality', undefined, {}),
        apiSafe(`/api/actions?role=${encodeURIComponent(state.role)}&person_id=${encodeURIComponent(state.personId)}`, undefined, { actions: [] }),
        apiSafe('/api/targets', undefined, { targets: {} }),
        apiSafe('/api/snapshots', undefined, { uploaded_snapshots: [], weekly_trajectory: [] }),
        apiSafe('/api/audit-log', undefined, { entries: [] })
      ]);

      const healthEl = document.getElementById('health-line');
      if (healthEl) {
        const snapId = health.active_snapshot_id != null ? `#${health.active_snapshot_id}` : 'Live';
        const rows = health.active_rows != null ? Number(health.active_rows).toLocaleString() : '—';
        healthEl.textContent = `Snapshot ${snapId}: ${health.active_snapshot_label || 'Helmsman SQLite'} (${rows} rows · ${health.total_snapshots || 1} saved)`;
      }

      renderDashboard(cockpit, actionsRes.actions || [], timeline, snapshotsRes);
      renderCheckpointsTable(timeline);
      renderChangesLedger(changesRes);
      renderQuality(quality);
      const availRegs = cockpit.available_regions || (cockpit.regions || []).map(r => r.region);
      renderTargetsForm(targetsRes.targets || {}, availRegs);
      renderAuditAndSnapshots(snapshotsRes, auditRes);

      if (state.tab === 'targets') runWhatIf();
      if (state.tab === 'setup') await loadSetupData();
    } catch (err) {
      console.error('loadAll error:', err);
      const healthEl = document.getElementById('health-line');
      if (healthEl) healthEl.textContent = `Backend connection warning: ${err.message}`;
      showToast(`Error loading dashboard: ${err.message}`, true);
    }
  }

  /* ================= Event Wiring ================= */
  function wireEvents() {
    // 7-Module Sidebar Navigation
    const tabIds = ['dashboard', 'changes', 'deals', 'reports', 'setup', 'targets', 'governance'];
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        state.tab = btn.dataset.tab;
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b === btn));
        tabIds.forEach(id => {
          const sec = document.getElementById('tab-' + id);
          if (sec) sec.classList.toggle('hidden', id !== state.tab);
        });
        if (state.tab === 'targets') runWhatIf();
        if (state.tab === 'setup') await loadSetupData();
        if (state.tab === 'reports') {
          populateReportSelectors();
          await generateInlineReport();
        }
      });
    });

    // Person picker
    document.getElementById('select-person').addEventListener('change', (e) => {
      state.personId = e.target.value;
      if (!state.reportCustomSelected) {
        state.reportRole = state.role;
        state.reportPersonId = state.personId;
      }
      populatePersonPicker();
      populateReportSelectors();
      loadAll();
    });

    // Global topbar filters
    document.getElementById('filter-region').addEventListener('change', (e) => { state.region = e.target.value; loadAll(); });
    document.getElementById('filter-bu').addEventListener('change', (e) => { state.bu = e.target.value; loadAll(); });
    document.getElementById('btn-macro').addEventListener('click', (e) => {
      state.macro = !state.macro;
      e.target.textContent = `Black Swan Override: ${state.macro ? 'ON' : 'OFF'}`;
      e.target.classList.toggle('toggle-on', state.macro);
      loadAll();
    });

    // Theme toggle
    document.getElementById('btn-theme').addEventListener('click', (e) => {
      const root = document.documentElement;
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      e.target.textContent = next === 'dark' ? 'Switch to K-Vision Light' : 'Switch to Helmsman Dark';
    });

    // Sidebar Export Role Report (PDF / Printable HTML)
    document.getElementById('btn-export-brief').addEventListener('click', () => {
      const url = `/api/reports/generate?role=${encodeURIComponent(state.role)}&person_id=${encodeURIComponent(state.personId)}&format=html`;
      window.open(url, '_blank', 'noopener');
    });

    // Top Time-Travel Controls
    document.getElementById('btn-roll-back-1').addEventListener('click', () => rollTimeline({ direction: 'backward', days: 1 }));
    document.getElementById('btn-roll-fwd-1').addEventListener('click', () => rollTimeline({ direction: 'forward', days: 1 }));
    document.getElementById('btn-roll-fwd-7').addEventListener('click', () => rollTimeline({ direction: 'forward', days: 7 }));
    document.getElementById('select-as-of-date').addEventListener('change', (e) => {
      if (e.target.value) rollTimeline({ direction: 'goto', target_date: e.target.value });
    });

    // Top Lock Baseline modal
    document.getElementById('btn-lock-baseline-top').addEventListener('click', () => {
      const d = normalizeDateStr(state.asOfDate);
      document.getElementById('bm-date').value = d;
      document.getElementById('bm-label').value = d ? `${d} · Locked Baseline` : 'Locked Baseline';
      document.getElementById('baseline-modal').classList.remove('hidden');
    });
    document.getElementById('bm-cancel').addEventListener('click', () => {
      document.getElementById('baseline-modal').classList.add('hidden');
    });
    document.getElementById('bm-confirm').addEventListener('click', async () => {
      const lbl = document.getElementById('bm-label').value;
      const dt = document.getElementById('bm-date').value;
      document.getElementById('baseline-modal').classList.add('hidden');
      await createCheckpoint(lbl, dt);
    });

    // Dashboard toggles (Trajectory + Rollup)
    document.getElementById('btn-traj-daily').addEventListener('click', () => {
      state.trajectoryMode = 'daily';
      renderTrajectory(state.latestTimeline, state.latestSnapshots, state.latestCockpit);
    });
    document.getElementById('btn-traj-weekly').addEventListener('click', () => {
      state.trajectoryMode = 'weekly';
      renderTrajectory(state.latestTimeline, state.latestSnapshots, state.latestCockpit);
    });
    document.querySelectorAll('[data-rollup-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.rollupView = btn.dataset.rollupView;
        renderRollupTable(state.latestCockpit);
      });
    });

    // Tab 2: Simulator Sliders & Buttons
    const simBindings = [
      ['sim-win-rate', 'lbl-sim-win', v => v + '%'],
      ['sim-slip-rate', 'lbl-sim-slip', v => v + '%'],
      ['sim-stage-adv', 'lbl-sim-adv', v => v + '%'],
      ['sim-new-deals', 'lbl-sim-new', v => String(v)]
    ];
    simBindings.forEach(([inId, lblId, fmt]) => {
      const el = document.getElementById(inId);
      const lbl = document.getElementById(lblId);
      if (el && lbl) {
        el.addEventListener('input', () => { lbl.textContent = fmt(el.value); });
      }
    });
    document.getElementById('btn-sim-back-1').addEventListener('click', () => rollTimeline({ direction: 'backward', days: 1 }));
    document.getElementById('btn-sim-fwd-1').addEventListener('click', () => rollTimeline({ direction: 'forward', days: 1 }));
    document.getElementById('btn-sim-fwd-7').addEventListener('click', () => rollTimeline({ direction: 'forward', days: 7 }));
    document.getElementById('btn-sim-reset').addEventListener('click', () => rollTimeline({ direction: 'reset' }));

    document.getElementById('btn-create-checkpoint').addEventListener('click', async () => {
      const lbl = document.getElementById('cp-label-input').value;
      const dt = document.getElementById('cp-date-input').value || state.asOfDate;
      await createCheckpoint(lbl, dt);
      document.getElementById('cp-label-input').value = '';
    });

    document.getElementById('btn-filter-changes').addEventListener('click', () => {
      state.changesDateFrom = document.getElementById('changes-date-from').value || '';
      state.changesDateTo = document.getElementById('changes-date-to').value || '';
      loadAll();
    });
    document.getElementById('btn-clear-changes-filter').addEventListener('click', () => {
      state.changesDateFrom = '';
      state.changesDateTo = '';
      document.getElementById('changes-date-from').value = '';
      document.getElementById('changes-date-to').value = '';
      loadAll();
    });

    // Tab 3: Deals Filters & Live Status Modal
    document.getElementById('deals-search').addEventListener('input', renderFilteredDealsTable);
    document.getElementById('deals-stage-filter').addEventListener('change', renderFilteredDealsTable);
    document.getElementById('deals-flagged-only').addEventListener('change', renderFilteredDealsTable);

    document.getElementById('deal-edit-stage').addEventListener('change', (e) => {
      const st = e.target.value.toLowerCase();
      const grpSel = document.getElementById('deal-edit-grouping');
      const probInp = document.getElementById('deal-edit-prob');
      if (st.includes('won')) {
        grpSel.value = 'Won';
        probInp.value = 100;
      } else if (st.includes('lost')) {
        grpSel.value = 'Lost';
        probInp.value = 0;
      } else if (grpSel.value !== 'Open') {
        grpSel.value = 'Open';
      }
      updateDealEditPreview();
    });
    ['deal-edit-grouping', 'deal-edit-prob', 'deal-edit-amount'].forEach(id => {
      document.getElementById(id).addEventListener('input', updateDealEditPreview);
      document.getElementById(id).addEventListener('change', updateDealEditPreview);
    });
    document.getElementById('deal-modal-cancel').addEventListener('click', () => {
      document.getElementById('deal-edit-modal').classList.add('hidden');
    });
    document.getElementById('deal-modal-save').addEventListener('click', saveDealEdit);

    // Tab 4: Role-Specific Reports Studio
    document.getElementById('report-role-select').addEventListener('change', (e) => {
      state.reportCustomSelected = true;
      state.reportRole = e.target.value;
      const people = (state.orgRoles.people_by_role && state.orgRoles.people_by_role[state.reportRole]) || [];
      state.reportPersonId = people.length ? String(people[0].person_id || '') : '';
      populateReportSelectors();
    });
    document.getElementById('report-person-select').addEventListener('change', (e) => {
      state.reportCustomSelected = true;
      state.reportPersonId = e.target.value;
    });
    document.getElementById('btn-generate-report').addEventListener('click', generateInlineReport);
    document.getElementById('btn-open-report-html').addEventListener('click', () => {
      window.open(buildReportUrl('html'), '_blank', 'noopener');
    });

    // Tab 5: Products, Team & Health Setup
    document.getElementById('products-search').addEventListener('input', renderProductsSetupTable);
    document.getElementById('people-search').addEventListener('input', renderSalesPeopleTable);

    document.getElementById('btn-save-health-rules').addEventListener('click', async () => {
      const rules = { ...state.latestHealthRules };
      document.querySelectorAll('[data-rule-key]').forEach(inp => {
        rules[inp.dataset.ruleKey] = Number(inp.value);
      });
      try {
        await api('/api/health-rules', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rules, actor: actorLabel() })
        });
        showToast('Company Pipeline Health Rules saved — Health Score recalculated!');
        await loadAll();
      } catch (err) {
        showToast(`Failed to save health rules: ${err.message}`, true);
      }
    });

    document.getElementById('btn-save-products').addEventListener('click', async () => {
      try {
        await api('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ products: state.latestProducts, actor: actorLabel() })
        });
        showToast('In-House Product Catalogue saved — Product Mix % recalculated!');
        await loadAll();
      } catch (err) {
        showToast(`Failed to save products: ${err.message}`, true);
      }
    });

    document.getElementById('btn-save-sales-people').addEventListener('click', async () => {
      try {
        await api('/api/sales-people', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sales_people: state.latestSalesPeople, actor: actorLabel() })
        });
        showToast('Sales People & Targets saved to SQLite!');
        await loadOrgRoles();
        await loadAll();
      } catch (err) {
        showToast(`Failed to save sales people: ${err.message}`, true);
      }
    });

    // Tab 6: Regional Targets & What-If
    document.getElementById('btn-save-targets').addEventListener('click', async () => {
      const payload = {};
      document.querySelectorAll('[data-target-region]').forEach(inp => {
        payload[inp.dataset.targetRegion] = Number(inp.value || 0);
      });
      try {
        await api('/api/targets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targets: payload, actor: actorLabel() })
        });
        showToast('Regional targets persisted to SQLite — GAP & Traffic Lights recalculated.');
        await loadAll();
      } catch (err) {
        showToast(`Failed to save targets: ${err.message}`, true);
      }
    });
    ['sl-cov', 'sl-win', 'sl-call'].forEach(id => {
      document.getElementById(id).addEventListener('input', runWhatIf);
    });

    // Tab 7: CSV Import & Baseline Reset
    document.getElementById('csv-file').addEventListener('change', async (e) => {
      if (!e.target.files || !e.target.files.length) return;
      const file = e.target.files[0];
      await previewCsvText(file.name, await file.text());
    });
    document.getElementById('btn-load-sample').addEventListener('click', async () => {
      await previewCsvText('nordic_pilot_sample.csv', SAMPLE_NORDIC_CSV);
      showToast('Loaded sample messy Nordic Pilot CSV — verify mapping and click Ingest.');
    });
    document.getElementById('btn-ingest-csv').addEventListener('click', async () => {
      const customMap = {};
      document.querySelectorAll('[data-map-field]').forEach(sel => {
        if (sel.value) customMap[sel.dataset.mapField] = sel.value;
      });
      try {
        const res = await api('/api/import-csv', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: state.pendingFilename,
            csv_text: state.pendingCsvText,
            snapshot_label: `Audit Import: ${state.pendingFilename}`,
            column_mapping: customMap,
            actor: actorLabel()
          })
        });
        const hyg = (res.report && res.report.hygiene_summary) || {};
        const banner = document.getElementById('import-status-banner');
        banner.textContent = `Ingested Snapshot #${res.snapshot_id} (${res.row_count} rows). Stripped ${fmtGBP(hyg.phantom_closed_lost_weighted_gbp || 0)} phantom lost pipeline, derived ${hyg.fy_qtr_derived_count || 0} FY quarters, and protected ${(hyg.structural_blanks_protected && hyg.structural_blanks_protected.parent_account_standalone) || 0} standalone Parent Account blanks.`;
        banner.classList.remove('hidden');
        state.region = 'ALL';
        state.bu = 'ALL';
        showToast(`Snapshot #${res.snapshot_id} saved! Cockpit updated.`);
        await loadAll();
      } catch (err) {
        showToast(`CSV ingestion failed: ${err.message}`, true);
      }
    });
    document.getElementById('btn-reset-baseline').addEventListener('click', async () => {
      try {
        await api('/api/reset-baseline', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ actor: actorLabel() })
        });
        state.region = 'ALL';
        state.bu = 'ALL';
        state.asOfDate = '';
        document.getElementById('import-status-banner').classList.add('hidden');
        document.getElementById('mapping-card').classList.add('hidden');
        showToast('Restored canonical CRM dataset.');
        await loadOrgRoles();
        await loadAll();
      } catch (err) {
        showToast(`Reset failed: ${err.message}`, true);
      }
    });

    // HITL Draft Modal
    document.getElementById('modal-cancel').addEventListener('click', () => {
      document.getElementById('draft-modal').classList.add('hidden');
    });
    document.getElementById('modal-approve').addEventListener('click', async () => {
      if (!state.modalAction) return;
      try {
        await api(`/api/actions/${encodeURIComponent(state.modalAction.id)}/decision`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            decision: 'APPROVED',
            chosen_option: state.modalOption,
            actor: actorLabel(),
            edited_subject: document.getElementById('modal-subject').value,
            edited_body: document.getElementById('modal-body').value,
            feedback_note: document.getElementById('modal-feedback').value
          })
        });
        document.getElementById('draft-modal').classList.add('hidden');
        showToast('Draft approved and persisted to SQLite Audit Trail.');
        await loadAll();
      } catch (err) {
        showToast(`Approval failed: ${err.message}`, true);
      }
    });

    // Close modals on Escape key or backdrop click
    ['draft-modal', 'deal-edit-modal', 'baseline-modal'].forEach(id => {
      const backdrop = document.getElementById(id);
      if (!backdrop) return;
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ['draft-modal', 'deal-edit-modal', 'baseline-modal'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.classList.add('hidden');
        });
      }
    });
  }

  /* ================= Boot ================= */
  async function init() {
    wireEvents();
    await loadOrgRoles();
    await loadAll();
  }

  init();
})();
