/* Helmsman App v0.2 — Client-Side Serverless API & Time-Travel Engine for GitHub Pages ($0 Hosting)
 * Intercepts /api/* fetch() and printable report window.open() calls, executing full 5-role
 * Need-to-Know RBAC, Pipeline Health scoring, Live Deal Status edits, 1st-of-Month Baseline Bridge,
 * Roll Forward / Roll Backward simulation, Role Reports, and CSV Import directly in the browser
 * with localStorage persistence. Zero server required.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'helmsman_app_static_state_v2';
  const STAGE_ORDER = [
    'Lead Qualified',
    'Opportunity Identified',
    'Opportunity Qualified',
    'Influence & Develop',
    'Prepare & Bid',
    'Negotiate to Win',
    'Closed Won',
    'Closed Lost',
  ];
  const OPEN_STAGES = STAGE_ORDER.slice(0, 6);
  const STAGE_PROBS = {
    'Lead Qualified': 0.08,
    'Opportunity Identified': 0.15,
    'Opportunity Qualified': 0.25,
    'Influence & Develop': 0.40,
    'Prepare & Bid': 0.60,
    'Negotiate to Win': 0.80,
    'Closed Won': 1.0,
    'Closed Lost': 0.0,
  };

  let SEED = null;
  let DB = null;
  let initPromise = null;
  const nativeFetch = window.fetch.bind(window);
  const nativeOpen = window.open.bind(window);

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function nowIso() {
    return new Date().toISOString().slice(0, 19) + 'Z';
  }

  function addDays(isoDate, delta) {
    const parts = String(isoDate).split('-').map(Number);
    const d = new Date(Date.UTC(parts[0], (parts[1] || 1) - 1, parts[2] || 1));
    d.setUTCDate(d.getUTCDate() + delta);
    return d.toISOString().slice(0, 10);
  }

  function daysBetween(a, b) {
    const pa = String(a).split('-').map(Number);
    const pb = String(b).split('-').map(Number);
    const da = Date.UTC(pa[0], (pa[1] || 1) - 1, pa[2] || 1);
    const db = Date.UTC(pb[0], (pb[1] || 1) - 1, pb[2] || 1);
    return Math.round((db - da) / 86400000);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtGBP(n) {
    const v = Number(n || 0);
    return '£' + Math.round(v).toLocaleString('en-GB');
  }

  function fmtM(n) {
    const v = Number(n || 0);
    const sign = v < 0 ? '-' : '';
    return `${sign}£${(Math.abs(v) / 1e6).toFixed(2)}M`;
  }

  function trafficLight(pct, rules) {
    const g = Number((rules && rules.green_attainment_pct) || 95);
    const a = Number((rules && rules.amber_attainment_pct) || 80);
    if (pct >= g) return 'Green';
    if (pct >= a) return 'Amber';
    return 'Red';
  }

  function normalizeRole(role) {
    const k = String(role || 'exec').toLowerCase().trim();
    if (k === 'cso' || k === 'ceo' || k === 'cro' || k === 'executive') return 'exec';
    if (k === 'country' || k === 'country_mgr') return 'country_mgr';
    if (k === 'manager' || k === 'director' || k === 'mgr_2nd') return 'mgr_2nd';
    if (k === 'team_lead' || k === 'mgr_1st') return 'mgr_1st';
    if (k === 'rep' || k === 'seller') return 'rep';
    return 'exec';
  }

  function saveState() {
    try {
      const compact = {
        active_date: DB.active_date,
        max_date: DB.max_date,
        events: DB.events,
        checkpoints: DB.checkpoints,
        products: DB.products,
        sales_people: DB.sales_people,
        health_rules: DB.health_rules,
        targets: DB.targets,
        decisions: DB.decisions,
        audit_log: DB.audit_log.slice(0, 120),
        custom_deals: DB.custom_deals || null,
        snapshot: DB.snapshot,
        data_quality: DB.data_quality,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch (_) {
      // Ignore storage quota issues on private browsing
    }
  }

  async function ensureInit() {
    if (DB) return DB;
    if (!initPromise) {
      initPromise = (async () => {
        const resp = await nativeFetch('helmsman_seed.json');
        if (!resp.ok) throw new Error('Failed to load helmsman_seed.json');
        SEED = await resp.json();

        let saved = null;
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) saved = JSON.parse(raw);
        } catch (_) {}

        DB = {
          base_date: SEED.base_date || '2026-01-01',
          active_date: (saved && saved.active_date) || SEED.base_date || '2026-01-01',
          max_date: (saved && saved.max_date) || SEED.base_date || '2026-01-01',
          base_deals: (saved && saved.custom_deals) ? saved.custom_deals : clone(SEED.deals),
          custom_deals: (saved && saved.custom_deals) || null,
          events: (saved && Array.isArray(saved.events)) ? saved.events : [],
          checkpoints: (saved && Array.isArray(saved.checkpoints) && saved.checkpoints.length)
            ? saved.checkpoints
            : clone(SEED.checkpoints || [{
                checkpoint_id: 1,
                label: SEED.baseline_label || '2026-01-01 · 1st of Month Baseline',
                checkpoint_date: SEED.base_date || '2026-01-01',
                is_locked: true,
                created_by: 'System',
                created_at: nowIso(),
              }]),
          products: (saved && Array.isArray(saved.products)) ? saved.products : clone(SEED.products),
          sales_people: (saved && Array.isArray(saved.sales_people)) ? saved.sales_people : clone(SEED.sales_people),
          health_rules: (saved && saved.health_rules) ? saved.health_rules : clone(SEED.health_rules),
          targets: (saved && saved.targets) ? saved.targets : clone(SEED.targets),
          decisions: (saved && saved.decisions) ? saved.decisions : {},
          audit_log: (saved && Array.isArray(saved.audit_log)) ? saved.audit_log : clone(SEED.audit_log || []),
          snapshot: (saved && saved.snapshot) ? saved.snapshot : clone(SEED.snapshot),
          data_quality: (saved && saved.data_quality) ? saved.data_quality : clone(SEED.data_quality),
          weekly_trajectory: clone((SEED.snapshots && SEED.snapshots.weekly_trajectory) || []),
        };
        return DB;
      })();
    }
    return initPromise;
  }

  function addAudit(actor, eventType, detail) {
    DB.audit_log.unshift({
      id: DB.audit_log.length + 1,
      event_time: nowIso(),
      actor: actor || 'User',
      event_type: eventType,
      detail,
    });
  }

  function buildOrgRoles() {
    const byRole = { exec: [], country_mgr: [], mgr_2nd: [], mgr_1st: [], rep: [] };
    for (const p of DB.sales_people) {
      const lvl = p.role_level;
      if (!byRole[lvl]) continue;
      const scopes = p.responsibility_scopes || {};
      const resp = [];
      if (scopes.global) resp.push('Global (ALL)');
      if (scopes.countries && scopes.countries.length) resp.push('Countries: ' + scopes.countries.slice(0, 3).join(', '));
      if (scopes.regions && scopes.regions.length) resp.push('Regions: ' + scopes.regions.slice(0, 3).join(', '));
      if (scopes.bus && scopes.bus.length) resp.push('BUs: ' + scopes.bus.slice(0, 3).join(', '));
      if (scopes.team_manager_1st_ids && scopes.team_manager_1st_ids.length) resp.push(`Team: ${p.region || 'Direct'}`);
      if (!resp.length) resp.push(p.country || p.region || p.rep_id);

      let scopeLabel = p.country || p.region || 'Global (ALL)';
      if (lvl === 'exec') scopeLabel = 'Global (ALL)';
      else if (lvl === 'country_mgr' && scopes.countries && scopes.countries.length) scopeLabel = scopes.countries.slice(0, 2).join(', ');
      else if (lvl === 'mgr_2nd' && scopes.regions && scopes.regions.length) scopeLabel = scopes.regions.join(', ');
      else if (lvl === 'mgr_1st') scopeLabel = [p.region, p.bu].filter(Boolean).join(' · ');

      byRole[lvl].push({
        ...p,
        person_id: p.rep_id,
        name: p.display_name,
        scope_label: scopeLabel,
        responsibilities: resp,
      });
    }
    return { roles: clone(SEED.org_roles.roles), people_by_role: byRole };
  }

  function applyProductMetadata(deals) {
    const pmap = {};
    for (const p of DB.products) pmap[p.product_id] = p;
    for (const d of deals) {
      const p = pmap[d.product_id || d.product];
      if (p) {
        d.product_id = p.product_id;
        d.product_name = p.product_name;
        d.is_inhouse = !!p.is_inhouse;
        d.product_family = p.product_family;
      }
    }
    return deals;
  }

  function reconstructDealsAt(targetDate) {
    const cutoff = targetDate || DB.active_date;
    const deals = clone(DB.base_deals);
    const byCrm = new Map();
    for (const d of deals) {
      if (!byCrm.has(d.crm_id)) byCrm.set(d.crm_id, []);
      byCrm.get(d.crm_id).push(d);
    }

    const sorted = DB.events
      .filter((e) => e.event_date <= cutoff)
      .slice()
      .sort((a, b) => (a.event_date === b.event_date ? (a.id || 0) - (b.id || 0) : a.event_date.localeCompare(b.event_date)));

    for (const ev of sorted) {
      if (ev.field_changed === 'new_deal' && ev.new_deal_record) {
        const rec = clone(ev.new_deal_record);
        deals.push(rec);
        byCrm.set(rec.crm_id, [rec]);
        continue;
      }
      const list = byCrm.get(ev.crm_id);
      if (!list || !list.length) continue;
      const d = list[0];
      if (ev.field_changed === 'sales_stage') {
        d.sales_stage = ev.new_value;
        if (d.sales_stage === 'Closed Won') {
          d.sales_grouping = 'Won';
          d.clean_prob = 1.0;
          d.clean_weighted_gbp = Number(d.total_amount_gbp || 0);
        } else if (d.sales_stage === 'Closed Lost') {
          d.sales_grouping = 'Lost';
          d.clean_prob = 0.0;
          d.clean_weighted_gbp = 0.0;
        } else {
          d.sales_grouping = 'Open';
          const sp = STAGE_PROBS[d.sales_stage];
          if (sp != null) d.clean_prob = sp;
          d.clean_weighted_gbp = Math.round(Number(d.total_amount_gbp || 0) * d.clean_prob * 100) / 100;
        }
      } else if (ev.field_changed === 'sales_grouping') {
        d.sales_grouping = ev.new_value;
        if (d.sales_grouping === 'Won') {
          d.sales_stage = 'Closed Won';
          d.clean_prob = 1.0;
          d.clean_weighted_gbp = Number(d.total_amount_gbp || 0);
        } else if (d.sales_grouping === 'Lost') {
          d.sales_stage = 'Closed Lost';
          d.clean_prob = 0.0;
          d.clean_weighted_gbp = 0.0;
        } else {
          if (d.sales_stage === 'Closed Won' || d.sales_stage === 'Closed Lost') d.sales_stage = 'Opportunity Qualified';
          d.clean_weighted_gbp = Math.round(Number(d.total_amount_gbp || 0) * Number(d.clean_prob || 0.25) * 100) / 100;
        }
      } else if (ev.field_changed === 'prob_pct') {
        const pv = parseFloat(ev.new_value);
        const norm = pv > 1 ? pv / 100 : pv;
        d.raw_prob = norm;
        d.clean_prob = d.sales_grouping === 'Lost' ? 0.0 : (d.sales_grouping === 'Won' ? 1.0 : norm);
        d.clean_weighted_gbp = Math.round(Number(d.total_amount_gbp || 0) * d.clean_prob * 100) / 100;
      } else if (ev.field_changed === 'total_amount_gbp') {
        d.total_amount_gbp = parseFloat(ev.new_value) || 0;
        d.clean_weighted_gbp = Math.round(d.total_amount_gbp * Number(d.clean_prob || 0) * 100) / 100;
      } else if (ev.field_changed === 'close_date') {
        d.close_date = ev.new_value;
        d.close_date_slips = Number(d.close_date_slips || 0) + 1;
      }
      d.last_modified_date = ev.event_date;
    }

    return applyProductMetadata(deals);
  }

  function resolvePersona(roleInput, personId) {
    const role = normalizeRole(roleInput);
    const org = buildOrgRoles();
    const list = org.people_by_role[role] || [];
    let person = list.find((p) => p.person_id === personId || p.rep_id === personId) || list[0] || {
      person_id: 'EXEC-JKK',
      rep_id: 'EXEC-JKK',
      name: 'Jørgen Kaufmann (CSO)',
      display_name: 'Jørgen Kaufmann (CSO)',
      role_level: role,
      scope_label: 'Global (ALL)',
      responsibilities: ['Global (ALL)'],
      responsibility_scopes: { global: true },
      annual_target_gbp: 46100000,
    };
    return { role, person };
  }

  function filterByNeedToKnow(deals, role, person) {
    const scopes = person.responsibility_scopes || {};
    if (role === 'exec' || scopes.global) {
      return {
        scoped: deals,
        visible_summary: 'Global revenue steering across all countries, regions, BUs & in-house products.',
        hidden_summary: 'Private 1:1 rep coaching notes remain masked at L0/L1.',
      };
    }
    if (role === 'country_mgr') {
      const countries = new Set((scopes.countries && scopes.countries.length) ? scopes.countries : [person.country].filter(Boolean));
      const scoped = deals.filter((d) => countries.has(d.country));
      return {
        scoped,
        visible_summary: `Country commercial scope (${Array.from(countries).join(', ')}) across all products & teams.`,
        hidden_summary: 'Other countries, unrelated regions, and private rep-level HR/coaching notes are masked.',
      };
    }
    if (role === 'mgr_2nd') {
      const regions = new Set((scopes.regions && scopes.regions.length) ? scopes.regions : [person.region].filter(Boolean));
      const scoped = deals.filter((d) => regions.has(d.region) || d.manager_2nd_id === person.rep_id);
      return {
        scoped,
        visible_summary: `2nd-Line regional rollup (${Array.from(regions).join(', ')}) across direct 1st-line teams.`,
        hidden_summary: 'Unassigned regions/countries and non-escalated rep micro-notes are masked.',
      };
    }
    if (role === 'mgr_1st') {
      const scoped = deals.filter((d) => d.manager_1st_id === person.rep_id);
      return {
        scoped,
        visible_summary: `Direct reporting team for ${person.name} (${person.scope_label || person.region}).`,
        hidden_summary: 'Other 1st-line teams, peer managers, and executive-only strategy views are masked.',
      };
    }
    const scoped = deals.filter((d) => d.rep_name === person.rep_id || d.rep_name === person.name);
    return {
      scoped,
      visible_summary: `Personal pipeline, quota & Pre-1:1 prep for ${person.name} only.`,
      hidden_summary: 'All peers’ pipelines, manager comparison matrices, and company P&L are strictly hidden.',
    };
  }

  function computeHealth(deals, targetGbp, activeDate) {
    const rules = DB.health_rules;
    const open = deals.filter((d) => d.sales_grouping === 'Open');
    const won = deals.filter((d) => d.sales_grouping === 'Won');
    const openAmt = open.reduce((s, d) => s + Number(d.total_amount_gbp || 0), 0);
    const wtd = open.reduce((s, d) => s + Number(d.clean_weighted_gbp || 0), 0)
      + won.reduce((s, d) => s + Number(d.total_amount_gbp || 0), 0);
    const attPct = targetGbp > 0 ? (wtd / targetGbp) * 100 : 100;
    const cov = targetGbp > 0 ? openAmt / targetGbp : 0;

    const inhouseWtd = open.filter((d) => d.is_inhouse).reduce((s, d) => s + Number(d.clean_weighted_gbp || 0), 0);
    const openWtd = open.reduce((s, d) => s + Number(d.clean_weighted_gbp || 0), 0);
    const inhouseMixPct = openWtd > 0 ? (inhouseWtd / openWtd) * 100 : 0;

    const staleDays = Number(rules.stale_deal_days || 21);
    const maxSlips = Number(rules.max_close_date_slips || 2);
    const probTol = Number(rules.prob_anomaly_tolerance || 40) / 100;

    let stale = 0, slipped = 0, probAnom = 0;
    for (const d of open) {
      if (d.last_modified_date && d.last_modified_date.startsWith('2026-')) {
        if (daysBetween(d.last_modified_date, activeDate) > staleDays) stale++;
      }
      if (Number(d.close_date_slips || 0) >= maxSlips) slipped++;
      if (Math.abs(Number(d.prob_anomaly || 0)) >= probTol) probAnom++;
    }

    const attScore = Math.min(100, Math.max(0, (attPct / Number(rules.green_attainment_pct || 95)) * 100));
    const covScore = Math.min(100, Math.max(0, (cov / Number(rules.min_coverage_ratio || 3.5)) * 100));
    const freshScore = open.length ? Math.max(0, 100 - ((stale + slipped) / open.length) * 180) : 100;
    const hygScore = open.length ? Math.max(0, 100 - (probAnom / open.length) * 200) : 100;

    const score = Math.round(attScore * 0.35 + covScore * 0.25 + freshScore * 0.20 + hygScore * 0.20);
    const band = score >= 80 ? 'Green' : (score >= 60 ? 'Amber' : 'Red');

    return {
      score,
      band,
      components: {
        attainment: Math.round(attScore),
        coverage: Math.round(covScore),
        freshness: Math.round(freshScore),
        hygiene: Math.round(hygScore),
      },
      inhouse_mix_pct: Math.round(inhouseMixPct * 10) / 10,
      inhouse_target_pct: Number(rules.inhouse_mix_target_pct || 60),
      stale_deals_count: stale,
      slipped_deals_count: slipped,
      prob_anomalies_count: probAnom,
    };
  }

  function computeBridge(baseDeals, currDeals, baseDate, currDate) {
    const baseByCrm = new Map();
    for (const d of baseDeals) {
      const prev = baseByCrm.get(d.crm_id) || { open_w: 0, won_amt: 0, grp: d.sales_grouping };
      if (d.sales_grouping === 'Open') prev.open_w += Number(d.clean_weighted_gbp || 0);
      if (d.sales_grouping === 'Won') prev.won_amt += Number(d.total_amount_gbp || 0);
      baseByCrm.set(d.crm_id, prev);
    }
    const currByCrm = new Map();
    for (const d of currDeals) {
      const prev = currByCrm.get(d.crm_id) || { open_w: 0, won_amt: 0, grp: d.sales_grouping };
      if (d.sales_grouping === 'Open') prev.open_w += Number(d.clean_weighted_gbp || 0);
      if (d.sales_grouping === 'Won') prev.won_amt += Number(d.total_amount_gbp || 0);
      prev.grp = d.sales_grouping;
      currByCrm.set(d.crm_id, prev);
    }

    let startW = 0, newW = 0, upsideW = 0, downW = 0, lostW = 0, wonOutW = 0, wonTotal = 0, currW = 0;
    for (const [, v] of baseByCrm) startW += v.open_w;
    for (const [id, c] of currByCrm) {
      currW += c.open_w;
      wonTotal += c.won_amt;
      const b = baseByCrm.get(id);
      if (!b) {
        newW += c.open_w;
        continue;
      }
      if (b.open_w > 0 && c.grp === 'Won') {
        wonOutW += b.open_w;
      } else if (b.open_w > 0 && c.grp === 'Lost') {
        lostW += b.open_w;
      } else {
        const diff = c.open_w - b.open_w;
        if (diff > 0) upsideW += diff;
        else if (diff < 0) downW += Math.abs(diff);
      }
    }

    const bVal = Math.round(startW * 100) / 100;
    const nVal = Math.round(newW * 100) / 100;
    const uVal = Math.round(upsideW * 100) / 100;
    const dVal = Math.round(-downW * 100) / 100;
    const lVal = Math.round(-lostW * 100) / 100;
    const wOut = Math.round(-wonOutW * 100) / 100;
    const cVal = Math.round(currW * 100) / 100;
    const net = Math.round((cVal - bVal) * 100) / 100;

    return {
      baseline_label: (DB.checkpoints[0] && DB.checkpoints[0].label) || '2026-01-01 · 1st of Month Baseline',
      baseline_date: baseDate,
      active_date: currDate,
      current_date: currDate,
      start_weighted_gbp: bVal,
      baseline_weighted_gbp: bVal,
      new_deals_gbp: nVal,
      upside_moves_gbp: uVal,
      upside_gbp: uVal,
      downside_slips_gbp: dVal,
      closed_lost_gbp: lVal,
      closed_won_gbp: wOut,
      closed_won_out_gbp: wOut,
      closed_won_total_gbp: Math.round(wonTotal * 100) / 100,
      current_weighted_gbp: cVal,
      net_delta_gbp: net,
      net_change_gbp: net,
    };
  }

  function buildCockpit(params) {
    const roleParam = params.get('role') || 'exec';
    const personId = params.get('person_id') || params.get('rep_name') || '';
    const regionFilter = params.get('region') || 'ALL';
    const buFilter = params.get('bu') || 'ALL';
    const macroOverride = params.get('macro_override') === 'true';
    const asOfDate = params.get('as_of_date') || DB.active_date;

    const { role, person } = resolvePersona(roleParam, personId);
    const allCurr = reconstructDealsAt(asOfDate);
    const allBase = reconstructDealsAt(DB.base_date);

    const { scoped: scopedCurr, visible_summary, hidden_summary } = filterByNeedToKnow(allCurr, role, person);
    const { scoped: scopedBase } = filterByNeedToKnow(allBase, role, person);

    const availRegions = Array.from(new Set(scopedCurr.map((d) => d.region).filter(Boolean))).sort();
    const availBus = Array.from(new Set(scopedCurr.map((d) => d.bu).filter(Boolean))).sort();

    let deals = scopedCurr;
    let baseDeals = scopedBase;
    if (regionFilter !== 'ALL') {
      deals = deals.filter((d) => d.region === regionFilter);
      baseDeals = baseDeals.filter((d) => d.region === regionFilter);
    }
    if (buFilter !== 'ALL') {
      deals = deals.filter((d) => d.bu === buFilter);
      baseDeals = baseDeals.filter((d) => d.bu === buFilter);
    }

    // Target calculation
    let targetGbp = 0;
    if (role === 'exec') {
      const targetRegions = regionFilter === 'ALL' ? Object.keys(DB.targets) : [regionFilter];
      for (const reg of targetRegions) {
        let t = Number(DB.targets[reg] || 0);
        if (macroOverride && reg === 'EUROPE') t *= 0.88;
        targetGbp += t;
      }
      if (buFilter !== 'ALL' && availBus.length) targetGbp /= availBus.length;
    } else {
      targetGbp = Number(person.annual_target_gbp || 0);
      if (macroOverride && (person.region === 'EUROPE' || regionFilter === 'EUROPE')) targetGbp *= 0.88;
      if (targetGbp <= 0) {
        const ow = deals.filter((d) => d.sales_grouping === 'Open').reduce((s, d) => s + Number(d.clean_weighted_gbp || 0), 0);
        targetGbp = Math.max(ow * 1.12, 250000);
      }
    }

    const openDeals = deals.filter((d) => d.sales_grouping === 'Open');
    const wonDeals = deals.filter((d) => d.sales_grouping === 'Won');
    const lostDeals = deals.filter((d) => d.sales_grouping === 'Lost');

    const openGbp = openDeals.reduce((s, d) => s + Number(d.total_amount_gbp || 0), 0);
    const wonGbp = wonDeals.reduce((s, d) => s + Number(d.total_amount_gbp || 0), 0);
    const cleanWtd = openDeals.reduce((s, d) => s + Number(d.clean_weighted_gbp || 0), 0) + wonGbp;
    const phantomStripped = lostDeals.reduce((s, d) => s + Number(d.total_amount_gbp || 0) * Number(d.raw_prob || 0), 0);
    const gap = cleanWtd - targetGbp;
    const attPct = targetGbp > 0 ? (cleanWtd / targetGbp) * 100 : 100;
    const cov = targetGbp > 0 ? openGbp / targetGbp : 0;

    // Regions breakdown
    const regions = availRegions.map((reg) => {
      const rDeals = deals.filter((d) => d.region === reg);
      const rOpen = rDeals.filter((d) => d.sales_grouping === 'Open');
      const rWon = rDeals.filter((d) => d.sales_grouping === 'Won');
      const rWtd = rOpen.reduce((s, d) => s + Number(d.clean_weighted_gbp || 0), 0) + rWon.reduce((s, d) => s + Number(d.total_amount_gbp || 0), 0);
      let rTgt = Number(DB.targets[reg] || Math.max(rWtd * 1.1, 1000000));
      if (macroOverride && reg === 'EUROPE') rTgt *= 0.88;
      const rAtt = rTgt > 0 ? (rWtd / rTgt) * 100 : 100;
      const repsCount = new Set(rDeals.map((d) => d.rep_name)).size;
      return {
        region: reg,
        weighted_gbp: Math.round(rWtd * 100) / 100,
        target_gbp: Math.round(rTgt * 100) / 100,
        gap_gbp: Math.round((rWtd - rTgt) * 100) / 100,
        attainment_pct: Math.round(rAtt * 10) / 10,
        traffic_light: trafficLight(rAtt, DB.health_rules),
        open_deals: rOpen.length,
        active_reps: repsCount,
      };
    });

    // Stages breakdown
    const stages = OPEN_STAGES.map((st) => {
      const sd = openDeals.filter((d) => d.sales_stage === st);
      return {
        stage: st,
        count: sd.length,
        open_gbp: Math.round(sd.reduce((s, d) => s + Number(d.total_amount_gbp || 0), 0) * 100) / 100,
        weighted_gbp: Math.round(sd.reduce((s, d) => s + Number(d.clean_weighted_gbp || 0), 0) * 100) / 100,
      };
    });

    // Top reps
    const repMap = new Map();
    for (const d of deals) {
      if (d.sales_grouping === 'Lost') continue;
      const k = d.rep_name || 'Unassigned';
      const cur = repMap.get(k) || { rep_name: k, region: d.region, deals: 0, open_gbp: 0, weighted_gbp: 0 };
      cur.deals += 1;
      cur.open_gbp += Number(d.total_amount_gbp || 0);
      cur.weighted_gbp += d.sales_grouping === 'Won' ? Number(d.total_amount_gbp || 0) : Number(d.clean_weighted_gbp || 0);
      repMap.set(k, cur);
    }
    const topReps = Array.from(repMap.values())
      .sort((a, b) => b.weighted_gbp - a.weighted_gbp)
      .slice(0, 12);

    // Product mix
    const prodMap = new Map();
    for (const d of openDeals) {
      const pid = d.product_id || d.product || 'Product 1';
      const cur = prodMap.get(pid) || {
        product_id: pid,
        product_name: d.product_name || pid,
        is_inhouse: !!d.is_inhouse,
        family: d.product_family || 'Core Platform',
        deals: 0,
        open_gbp: 0,
        weighted_gbp: 0,
      };
      cur.deals += 1;
      cur.open_gbp += Number(d.total_amount_gbp || 0);
      cur.weighted_gbp += Number(d.clean_weighted_gbp || 0);
      prodMap.set(pid, cur);
    }
    const productMix = Array.from(prodMap.values()).sort((a, b) => b.weighted_gbp - a.weighted_gbp);

    // Role-adapted Team Rollup
    const groupBy = role === 'exec' ? 'country' : (role === 'country_mgr' ? 'product_name' : (role === 'mgr_2nd' ? 'manager_1st_id' : (role === 'mgr_1st' ? 'rep_name' : 'sales_stage')));
    const gMap = new Map();
    for (const d of deals) {
      if (d.sales_grouping === 'Lost') continue;
      const key = d[groupBy] || 'Other';
      const cur = gMap.get(key) || { group_key: key, label: key, owner: d.region || '', deals: 0, weighted_gbp: 0, open_gbp: 0 };
      cur.deals += 1;
      cur.open_gbp += Number(d.total_amount_gbp || 0);
      cur.weighted_gbp += d.sales_grouping === 'Won' ? Number(d.total_amount_gbp || 0) : Number(d.clean_weighted_gbp || 0);
      gMap.set(key, cur);
    }
    const totalGroupWtd = Array.from(gMap.values()).reduce((s, g) => s + g.weighted_gbp, 0) || 1;
    const teamRollup = Array.from(gMap.values())
      .sort((a, b) => b.weighted_gbp - a.weighted_gbp)
      .slice(0, 12)
      .map((g) => {
        const gTgt = targetGbp * (g.weighted_gbp / totalGroupWtd) * (targetGbp / Math.max(cleanWtd, 1));
        const gAtt = gTgt > 0 ? (g.weighted_gbp / gTgt) * 100 : 100;
        return {
          ...g,
          target_gbp: Math.round(gTgt * 100) / 100,
          gap_gbp: Math.round((g.weighted_gbp - gTgt) * 100) / 100,
          attainment_pct: Math.round(gAtt * 10) / 10,
          traffic_light: trafficLight(gAtt, DB.health_rules),
          health_score: Math.min(100, Math.max(45, Math.round(gAtt * 0.88))),
        };
      });

    const health = computeHealth(deals, targetGbp, asOfDate);
    const bridge = computeBridge(baseDeals, deals, DB.base_date, asOfDate);

    // Top 60 deals for table & live editing
    const sortedDeals = deals
      .slice()
      .sort((a, b) => Number(b.clean_weighted_gbp || 0) - Number(a.clean_weighted_gbp || 0))
      .slice(0, 60);

    return {
      active_date: asOfDate,
      kpis: {
        weighted_pipeline_gbp: Math.round(cleanWtd * 100) / 100,
        clean_weighted_gbp: Math.round(cleanWtd * 100) / 100,
        open_pipeline_gbp: Math.round(openGbp * 100) / 100,
        closed_won_gbp: Math.round(wonGbp * 100) / 100,
        target_gbp: Math.round(targetGbp * 100) / 100,
        gap_gbp: Math.round(gap * 100) / 100,
        attainment_pct: Math.round(attPct * 10) / 10,
        traffic_light: trafficLight(attPct, DB.health_rules),
        coverage_x: Math.round(cov * 100) / 100,
        coverage_ratio: Math.round(cov * 100) / 100,
        open_deal_count: openDeals.length,
        open_deals_count: openDeals.length,
        phantom_lost_stripped_gbp: Math.round(phantomStripped * 100) / 100,
        phantom_stripped_gbp: Math.round(phantomStripped * 100) / 100,
      },
      health,
      scope: {
        role,
        role_label: role.toUpperCase(),
        person_id: person.person_id,
        person_name: person.name,
        visible_summary,
        hidden_summary,
        responsibilities: person.responsibilities || [],
      },
      regions,
      stages,
      top_reps: topReps,
      team_rollup: teamRollup,
      product_mix: productMix,
      deals: sortedDeals,
      baseline_bridge: bridge,
      filters: {
        available_regions: availRegions,
        available_bus: availBus,
        active_rep: role === 'rep' ? person.name : '',
        region: regionFilter,
        bu: buFilter,
        macro_override: macroOverride,
      },
      meta: { mode: 'static_browser_engine', active_date: asOfDate },
    };
  }

  function getAvailableDates() {
    const dates = [];
    const total = Math.max(0, daysBetween(DB.base_date, DB.max_date));
    for (let i = 0; i <= total; i++) dates.push(addDays(DB.base_date, i));
    return dates;
  }

  function buildTimeline() {
    const dates = getAvailableDates();
    const baseDeals = reconstructDealsAt(DB.base_date);
    const currDeals = reconstructDealsAt(DB.active_date);
    const bridge = computeBridge(baseDeals, currDeals, DB.base_date, DB.active_date);
    const dailySeries = dates.map((dt) => {
      const ds = reconstructDealsAt(dt);
      const open = ds.filter((d) => d.sales_grouping === 'Open');
      const won = ds.filter((d) => d.sales_grouping === 'Won');
      const evCount = DB.events.filter((e) => e.event_date === dt).length;
      return {
        date: dt,
        weighted_gbp: Math.round(open.reduce((s, d) => s + Number(d.clean_weighted_gbp || 0), 0) * 100) / 100,
        open_gbp: Math.round(open.reduce((s, d) => s + Number(d.total_amount_gbp || 0), 0) * 100) / 100,
        won_cum_gbp: Math.round(won.reduce((s, d) => s + Number(d.total_amount_gbp || 0), 0) * 100) / 100,
        changes_count: evCount,
      };
    });
    return {
      base_date: DB.base_date,
      active_date: DB.active_date,
      max_date: DB.max_date,
      available_dates: dates,
      checkpoints: DB.checkpoints,
      daily_series: dailySeries,
      bridge,
    };
  }

  function simulateRoll(body) {
    const dir = String(body.direction || 'forward').toLowerCase();
    const actor = body.actor || 'Simulator';

    if (dir === 'reset') {
      DB.events = [];
      DB.active_date = DB.base_date;
      DB.max_date = DB.base_date;
      addAudit(actor, 'SIMULATION_RESET', `Reset Time-Travel simulation to Day 1 (${DB.base_date}).`);
      saveState();
      return { ...buildTimeline(), events_added: 0 };
    }

    if (dir === 'goto' && body.target_date) {
      const dates = getAvailableDates();
      DB.active_date = dates.includes(body.target_date) ? body.target_date : DB.base_date;
      saveState();
      return { ...buildTimeline(), events_added: 0 };
    }

    if (dir === 'backward') {
      const step = Math.max(1, Number(body.days || 1));
      const candidate = addDays(DB.active_date, -step);
      DB.active_date = candidate < DB.base_date ? DB.base_date : candidate;
      saveState();
      return { ...buildTimeline(), events_added: 0 };
    }

    // Roll Forward
    const days = Math.min(30, Math.max(1, Number(body.days || 1)));
    const winRate = Number(body.win_rate_pct != null ? body.win_rate_pct : 10) / 100;
    const slipRate = Number(body.slip_rate_pct != null ? body.slip_rate_pct : 12) / 100;
    const stageAdv = Number(body.stage_advance_pct != null ? body.stage_advance_pct : 18) / 100;
    const newPerDay = Math.min(5, Math.max(0, Number(body.new_deals_per_day != null ? body.new_deals_per_day : 2)));

    let added = 0;
    for (let i = 0; i < days; i++) {
      const nextDate = addDays(DB.active_date, 1);
      DB.active_date = nextDate;
      if (nextDate <= DB.max_date) continue; // Already simulated this day
      DB.max_date = nextDate;

      const rng = mulberry32(42 + daysBetween(DB.base_date, nextDate) * 7919);
      const currDeals = reconstructDealsAt(addDays(nextDate, -1));
      const openDeals = currDeals.filter((d) => d.sales_grouping === 'Open');

      // Pick ~16-22 deals to experience daily status variations
      const sampleCount = Math.min(openDeals.length, 18);
      const chosen = new Set();
      for (let k = 0; k < sampleCount; k++) {
        const idx = Math.floor(rng() * openDeals.length);
        const deal = openDeals[idx];
        if (!deal || chosen.has(deal.crm_id)) continue;
        chosen.add(deal.crm_id);

        const roll = rng();
        const oldW = Number(deal.clean_weighted_gbp || 0);
        const amt = Number(deal.total_amount_gbp || 0);
        const stIdx = OPEN_STAGES.indexOf(deal.sales_stage);

        if (stIdx >= 4 && roll < winRate * 0.45) {
          DB.events.push({
            id: DB.events.length + 1,
            event_date: nextDate,
            crm_id: deal.crm_id,
            account_name: deal.account_name,
            rep_name: deal.rep_name,
            region: deal.region,
            country: deal.country,
            manager_1st_id: deal.manager_1st_id,
            manager_2nd_id: deal.manager_2nd_id,
            field_changed: 'sales_stage',
            old_value: deal.sales_stage,
            new_value: 'Closed Won',
            delta_weighted_gbp: Math.round((amt - oldW) * 100) / 100,
            changed_by: deal.rep_name,
            source: 'simulation',
            note: 'Closed Won during roll-forward simulation',
          });
          added++;
        } else if (roll < winRate * 0.45 + 0.08) {
          DB.events.push({
            id: DB.events.length + 1,
            event_date: nextDate,
            crm_id: deal.crm_id,
            account_name: deal.account_name,
            rep_name: deal.rep_name,
            region: deal.region,
            country: deal.country,
            manager_1st_id: deal.manager_1st_id,
            manager_2nd_id: deal.manager_2nd_id,
            field_changed: 'sales_stage',
            old_value: deal.sales_stage,
            new_value: 'Closed Lost',
            delta_weighted_gbp: Math.round(-oldW * 100) / 100,
            changed_by: deal.rep_name,
            source: 'simulation',
            note: 'Moved to Closed Lost',
          });
          added++;
        } else if (stIdx >= 0 && stIdx < OPEN_STAGES.length - 1 && roll < 0.42 + stageAdv * 0.8) {
          const nextSt = OPEN_STAGES[stIdx + 1];
          const newW = amt * (STAGE_PROBS[nextSt] || 0.5);
          DB.events.push({
            id: DB.events.length + 1,
            event_date: nextDate,
            crm_id: deal.crm_id,
            account_name: deal.account_name,
            rep_name: deal.rep_name,
            region: deal.region,
            country: deal.country,
            manager_1st_id: deal.manager_1st_id,
            manager_2nd_id: deal.manager_2nd_id,
            field_changed: 'sales_stage',
            old_value: deal.sales_stage,
            new_value: nextSt,
            delta_weighted_gbp: Math.round((newW - oldW) * 100) / 100,
            changed_by: deal.rep_name,
            source: 'simulation',
            note: 'Stage advanced following customer meeting',
          });
          added++;
        } else if (roll < 0.72 + slipRate * 0.5) {
          const oldDt = deal.close_date || '2026-06-30';
          const slippedDt = addDays(oldDt.slice(0, 10), 21);
          DB.events.push({
            id: DB.events.length + 1,
            event_date: nextDate,
            crm_id: deal.crm_id,
            account_name: deal.account_name,
            rep_name: deal.rep_name,
            region: deal.region,
            country: deal.country,
            manager_1st_id: deal.manager_1st_id,
            manager_2nd_id: deal.manager_2nd_id,
            field_changed: 'close_date',
            old_value: oldDt,
            new_value: slippedDt,
            delta_weighted_gbp: 0,
            changed_by: deal.rep_name,
            source: 'simulation',
            note: 'Close date pushed +21 days',
          });
          added++;
        } else {
          const newProb = Math.max(0.05, Math.min(0.95, Number(deal.clean_prob || 0.25) + (rng() > 0.45 ? 0.1 : -0.1)));
          const newW = amt * newProb;
          DB.events.push({
            id: DB.events.length + 1,
            event_date: nextDate,
            crm_id: deal.crm_id,
            account_name: deal.account_name,
            rep_name: deal.rep_name,
            region: deal.region,
            country: deal.country,
            manager_1st_id: deal.manager_1st_id,
            manager_2nd_id: deal.manager_2nd_id,
            field_changed: 'prob_pct',
            old_value: `${Math.round(Number(deal.clean_prob || 0) * 100)}%`,
            new_value: `${Math.round(newProb * 100)}%`,
            delta_weighted_gbp: Math.round((newW - oldW) * 100) / 100,
            changed_by: deal.rep_name,
            source: 'simulation',
            note: 'Probability updated after qualification review',
          });
          added++;
        }
      }

      // Add new simulated inbound deals
      for (let n = 0; n < newPerDay; n++) {
        const template = openDeals[Math.floor(rng() * openDeals.length)] || DB.base_deals[0];
        const amt = Math.round((150000 + rng() * 650000) / 1000) * 1000;
        const prob = 0.25;
        const wtd = Math.round(amt * prob * 100) / 100;
        const newId = `SIM-${nextDate.replace(/-/g, '')}-0${n + 1}`;
        const rec = {
          ...clone(template),
          crm_id: newId,
          opportunity_name: `New Opportunity ${newId}`,
          account_name: `Account ${Math.floor(20000 + rng() * 9000)}`,
          sales_stage: 'Opportunity Qualified',
          sales_grouping: 'Open',
          total_amount_gbp: amt,
          raw_prob: prob,
          clean_prob: prob,
          clean_weighted_gbp: wtd,
          created_date: nextDate,
          last_modified_date: nextDate,
          close_date: addDays(nextDate, 90),
          close_date_slips: 0,
        };
        DB.events.push({
          id: DB.events.length + 1,
          event_date: nextDate,
          crm_id: newId,
          account_name: rec.account_name,
          rep_name: rec.rep_name,
          region: rec.region,
          country: rec.country,
          manager_1st_id: rec.manager_1st_id,
          manager_2nd_id: rec.manager_2nd_id,
          field_changed: 'new_deal',
          old_value: '—',
          new_value: `${rec.sales_stage} (${fmtGBP(amt)})`,
          delta_weighted_gbp: wtd,
          changed_by: rec.rep_name,
          source: 'simulation',
          note: 'New qualified pipeline created',
          new_deal_record: rec,
        });
        added++;
      }
    }

    if (added > 0) {
      addAudit(actor, 'TIME_TRAVEL_ROLL', `Rolled forward to ${DB.active_date} (${added} daily deal changes recorded).`);
    }
    saveState();
    return { ...buildTimeline(), events_added: added };
  }

  function updateDeal(crmId, body) {
    const curr = reconstructDealsAt(DB.active_date);
    const deal = curr.find((d) => d.crm_id === crmId);
    if (!deal) return { error: `Deal ${crmId} not found` };

    const actor = body.actor || 'Sales User';
    const note = body.note || 'Live deal status update';
    const created = [];
    let workingWtd = Number(deal.clean_weighted_gbp || 0);
    let workingAmt = Number(deal.total_amount_gbp || 0);
    let workingProb = Number(deal.clean_prob || 0);

    const pushEv = (field, oldV, newV, nextW) => {
      const ev = {
        id: DB.events.length + 1,
        event_date: DB.active_date,
        crm_id: deal.crm_id,
        account_name: deal.account_name,
        rep_name: deal.rep_name,
        region: deal.region,
        country: deal.country,
        manager_1st_id: deal.manager_1st_id,
        manager_2nd_id: deal.manager_2nd_id,
        field_changed: field,
        old_value: String(oldV),
        new_value: String(newV),
        delta_weighted_gbp: Math.round((nextW - workingWtd) * 100) / 100,
        changed_by: actor,
        source: 'live_edit',
        note,
      };
      workingWtd = nextW;
      DB.events.push(ev);
      created.push(ev);
    };

    if (body.total_amount_gbp != null && Number(body.total_amount_gbp) !== workingAmt) {
      const nAmt = Math.max(0, Number(body.total_amount_gbp));
      pushEv('total_amount_gbp', workingAmt, nAmt, nAmt * workingProb);
      workingAmt = nAmt;
    }
    if (body.sales_stage && body.sales_stage !== deal.sales_stage) {
      const nProb = STAGE_PROBS[body.sales_stage] != null ? STAGE_PROBS[body.sales_stage] : workingProb;
      pushEv('sales_stage', deal.sales_stage, body.sales_stage, workingAmt * nProb);
      workingProb = nProb;
    }
    if (body.sales_grouping && body.sales_grouping !== deal.sales_grouping) {
      const nProb = body.sales_grouping === 'Won' ? 1.0 : (body.sales_grouping === 'Lost' ? 0.0 : workingProb);
      pushEv('sales_grouping', deal.sales_grouping, body.sales_grouping, workingAmt * nProb);
      workingProb = nProb;
    }
    if (body.prob_pct != null) {
      const pv = Number(body.prob_pct);
      const norm = pv > 1 ? pv / 100 : pv;
      if (Math.abs(norm - workingProb) > 0.001) {
        pushEv('prob_pct', `${Math.round(workingProb * 100)}%`, `${Math.round(norm * 100)}%`, workingAmt * norm);
        workingProb = norm;
      }
    }
    if (body.close_date && body.close_date !== deal.close_date) {
      pushEv('close_date', deal.close_date || '—', body.close_date, workingWtd);
    }

    if (created.length) {
      addAudit(actor, 'DEAL_UPDATED', `${crmId} (${deal.account_name}): ${created.map((e) => `${e.field_changed} ${e.old_value}→${e.new_value}`).join(', ')}`);
      saveState();
    }
    const updatedDeal = reconstructDealsAt(DB.active_date).find((d) => d.crm_id === crmId) || deal;
    return { updated_deal: updatedDeal, events_created: created, active_date: DB.active_date };
  }

  function getChanges(params) {
    const roleParam = params.get('role') || 'exec';
    const personId = params.get('person_id') || '';
    const dateFrom = params.get('date_from') || DB.base_date;
    const dateTo = params.get('date_to') || DB.active_date;

    const { role, person } = resolvePersona(roleParam, personId);
    const { scoped } = filterByNeedToKnow(reconstructDealsAt(DB.active_date), role, person);
    const allowedCrms = new Set(scoped.map((d) => d.crm_id));

    const filtered = DB.events.filter((ev) => {
      if (ev.event_date < dateFrom || ev.event_date > dateTo) return false;
      if (role === 'exec') return true;
      return allowedCrms.has(ev.crm_id);
    });

    const byDayMap = new Map();
    for (const ev of filtered) {
      const cur = byDayMap.get(ev.event_date) || { date: ev.event_date, count: 0, net_weighted_delta_gbp: 0, events: [] };
      cur.count += 1;
      cur.net_weighted_delta_gbp = Math.round((cur.net_weighted_delta_gbp + Number(ev.delta_weighted_gbp || 0)) * 100) / 100;
      cur.events.push(ev);
      byDayMap.set(ev.event_date, cur);
    }

    const byDay = Array.from(byDayMap.values()).sort((a, b) => b.date.localeCompare(a.date));
    return { active_date: DB.active_date, total_changes: filtered.length, by_day: byDay };
  }

  function buildRoleReport(params) {
    const roleParam = params.get('role') || 'exec';
    const personId = params.get('person_id') || '';
    const fmt = (params.get('format') || 'json').toLowerCase();
    const cockpit = buildCockpit(new URLSearchParams({ role: roleParam, person_id: personId, as_of_date: DB.active_date }));
    const changes = getChanges(new URLSearchParams({ role: roleParam, person_id: personId }));

    const titles = {
      exec: 'Format D — Executive Board & Forecast Steering Brief',
      country_mgr: 'Format C — Country Commercial & Product Mix Report',
      mgr_2nd: 'Format B — 2nd-Line Regional & Manager Rollup Report',
      mgr_1st: 'Format A — 1st-Line Coaching & Deal Triage Report',
      rep: 'Format 0 — Daily Personal Action Sheet & Pre-1:1 Brief',
    };
    const rKey = cockpit.scope.role;
    const report = {
      report_title: titles[rKey] || titles.exec,
      role: rKey,
      person_id: cockpit.scope.person_id,
      person_name: cockpit.scope.person_name,
      responsibilities: cockpit.scope.responsibilities,
      as_of_date: cockpit.active_date,
      generated_at: nowIso(),
      need_to_know_notice: `${cockpit.scope.visible_summary} Hidden: ${cockpit.scope.hidden_summary}`,
      kpis: cockpit.kpis,
      health: cockpit.health,
      baseline_bridge: cockpit.baseline_bridge,
      team_rollup: cockpit.team_rollup,
      product_mix: cockpit.product_mix.slice(0, 10),
      recent_changes: changes.by_day.flatMap((d) => d.events || []).slice(0, 12),
      top_deals: cockpit.deals.slice(0, 12),
    };

    if (fmt === 'html') {
      const b = report.baseline_bridge;
      const htmlStr = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${escHtml(report.report_title)} — Helmsman App</title>
<style>
  body { font-family: Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif; color: #0f172a; margin: 28px auto; max-width: 960px; padding: 0 20px; line-height: 1.5; }
  .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1e5096; padding-bottom: 12px; margin-bottom: 18px; }
  .hdr h1 { margin: 0; font-size: 21px; }
  .hdr small { color: #475569; display: block; margin-top: 4px; }
  .btn { background: #1e5096; color: #fff; border: none; padding: 9px 15px; border-radius: 6px; font-weight: 600; cursor: pointer; }
  .notice { background: #f1f5f9; border-left: 4px solid #00899b; padding: 10px 14px; font-size: 12.5px; margin-bottom: 16px; border-radius: 4px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 18px; }
  .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; background: #f8fafc; }
  .box .lbl { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600; }
  .box .val { font-size: 20px; font-weight: 800; margin-top: 4px; }
  h2 { font-size: 15px; color: #1e5096; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-top: 22px; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-top: 8px; }
  th, td { text-align: left; padding: 7px 8px; border-bottom: 1px solid #e2e8f0; }
  th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; color: #475569; }
  @media print { .btn { display: none; } body { margin: 0; } }
</style></head><body>
  <div class="hdr">
    <div>
      <h1>HELMSMAN APP — ${escHtml(report.report_title)}</h1>
      <small>Prepared for <strong>${escHtml(report.person_name)}</strong> (${escHtml(report.responsibilities.join(' · '))}) · As of <strong>${escHtml(report.as_of_date)}</strong></small>
    </div>
    <button class="btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="notice"><strong>Need-to-Know Scope:</strong> ${escHtml(report.need_to_know_notice)}</div>
  <div class="kpis">
    <div class="box"><div class="lbl">Clean Weighted Pipeline</div><div class="val">${fmtM(report.kpis.clean_weighted_gbp)}</div><small>${report.kpis.attainment_pct}% of ${fmtM(report.kpis.target_gbp)}</small></div>
    <div class="box"><div class="lbl">Target GAP</div><div class="val">${fmtM(report.kpis.gap_gbp)}</div><small>${escHtml(report.kpis.traffic_light)} Band</small></div>
    <div class="box"><div class="lbl">Pipeline Health</div><div class="val">${report.health.score} / 100</div><small>${escHtml(report.health.band)} · ${report.kpis.coverage_ratio}x cov</small></div>
    <div class="box"><div class="lbl">In-House Product Mix</div><div class="val">${report.health.inhouse_mix_pct}%</div><small>Target ≥ ${report.health.inhouse_target_pct}%</small></div>
  </div>
  <h2>1st-of-Month Baseline Bridge (${escHtml(b.baseline_date)} → ${escHtml(b.active_date)})</h2>
  <table><thead><tr><th>Baseline Start</th><th>+ New Deals</th><th>+ Upside</th><th>Downside/Slips</th><th>Closed Won</th><th>Closed Lost</th><th>Current Weighted</th></tr></thead>
  <tbody><tr><td>${fmtM(b.start_weighted_gbp)}</td><td>${fmtM(b.new_deals_gbp)}</td><td>${fmtM(b.upside_moves_gbp)}</td><td>${fmtM(b.downside_slips_gbp)}</td><td>${fmtM(b.closed_won_gbp)}</td><td>${fmtM(b.closed_lost_gbp)}</td><td><strong>${fmtM(b.current_weighted_gbp)}</strong></td></tr></tbody></table>
  <h2>Role-Scoped Breakdown</h2>
  <table><thead><tr><th>Group</th><th>Deals</th><th>Weighted</th><th>Target</th><th>GAP</th><th>Status</th></tr></thead>
  <tbody>${report.team_rollup.map((g) => `<tr><td>${escHtml(g.label)}</td><td>${g.deals}</td><td>${fmtM(g.weighted_gbp)}</td><td>${fmtM(g.target_gbp)}</td><td>${fmtM(g.gap_gbp)}</td><td>${escHtml(g.traffic_light)} (${g.attainment_pct}%)</td></tr>`).join('')}</tbody></table>
  <h2>Top Deals in Active Scope</h2>
  <table><thead><tr><th>CRM ID</th><th>Account</th><th>Product</th><th>Stage</th><th>Amount</th><th>Weighted</th><th>Close Date</th></tr></thead>
  <tbody>${report.top_deals.map((d) => `<tr><td>${escHtml(d.crm_id)}</td><td>${escHtml(d.account_name)}</td><td>${escHtml(d.product_name || d.product)} ${d.is_inhouse ? '(In-House)' : ''}</td><td>${escHtml(d.sales_stage)}</td><td>${fmtGBP(d.total_amount_gbp)}</td><td>${fmtGBP(d.clean_weighted_gbp)}</td><td>${escHtml(d.close_date)}</td></tr>`).join('')}</tbody></table>
</body></html>`;
      return { html: htmlStr, report };
    }
    return { report };
  }

  function parseCsv(text) {
    const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
    if (!lines.length) return { headers: [], rows: [] };
    const splitLine = (line) => {
      const out = [];
      let cur = '', inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') inQ = !inQ;
        else if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
      out.push(cur.trim());
      return out;
    };
    const headers = splitLine(lines[0]);
    const rows = lines.slice(1).map((ln) => {
      const vals = splitLine(ln);
      const obj = {};
      headers.forEach((h, i) => { obj[h] = vals[i] || ''; });
      return obj;
    });
    return { headers, rows };
  }

  async function handleApi(urlStr, options = {}) {
    await ensureInit();
    const u = new URL(urlStr, window.location.origin);
    const path = u.pathname;
    const method = (options.method || 'GET').toUpperCase();
    let body = {};
    if (options.body) {
      try { body = JSON.parse(options.body); } catch (_) {}
    }

    const jsonResp = (data, status = 200) =>
      new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

    if (path === '/api/health') {
      return jsonResp({
        status: 'ok',
        mode: 'Live Browser Edition ($0 GitHub Pages)',
        active_snapshot_id: DB.snapshot.id,
        active_snapshot_label: DB.snapshot.snapshot_label,
        active_rows: DB.base_deals.length,
        total_snapshots: 1,
        active_date: DB.active_date,
      });
    }
    if (path === '/api/org/roles') return jsonResp(buildOrgRoles());
    if (path === '/api/cockpit') return jsonResp(buildCockpit(u.searchParams));
    if (path === '/api/timeline') return jsonResp(buildTimeline());
    if (path === '/api/changes') return jsonResp(getChanges(u.searchParams));
    if (path === '/api/data-quality') return jsonResp(DB.data_quality);
    if (path === '/api/snapshots') return jsonResp({ uploaded_snapshots: [DB.snapshot], weekly_trajectory: DB.weekly_trajectory });
    if (path === '/api/audit-log') return jsonResp({ entries: DB.audit_log });

    if (path === '/api/actions') {
      const actions = SEED.actions.map((a) => {
        const d = DB.decisions[a.id];
        return d ? { ...a, status: d.decision, chosen_option: d.chosen_option, decided_by: d.actor, decided_at: d.decided_at } : a;
      });
      return jsonResp({ actions });
    }
    const decMatch = path.match(/^\/api\/actions\/([^/]+)\/decision$/);
    if (decMatch && method === 'POST') {
      const id = decodeURIComponent(decMatch[1]);
      DB.decisions[id] = {
        decision: body.decision || 'APPROVED',
        chosen_option: body.chosen_option || 'Option A',
        actor: body.actor || 'CSO User',
        decided_at: nowIso(),
      };
      addAudit(body.actor || 'CSO User', 'HITL_DECISION', `${id}: ${DB.decisions[id].decision} (${DB.decisions[id].chosen_option})`);
      saveState();
      return jsonResp({ action_id: id, ...DB.decisions[id] });
    }

    const dealMatch = path.match(/^\/api\/deals\/([^/]+)\/update$/);
    if (dealMatch && method === 'POST') {
      return jsonResp(updateDeal(decodeURIComponent(dealMatch[1]), body));
    }

    if (path === '/api/checkpoints' && method === 'POST') {
      const cp = {
        checkpoint_id: DB.checkpoints.length + 1,
        label: body.label || `${DB.active_date} · Locked Checkpoint`,
        checkpoint_date: body.checkpoint_date || DB.active_date,
        is_locked: true,
        created_by: body.actor || 'CSO User',
        created_at: nowIso(),
      };
      DB.checkpoints.unshift(cp);
      addAudit(cp.created_by, 'CHECKPOINT_LOCKED', `Locked baseline "${cp.label}" on ${cp.checkpoint_date}`);
      saveState();
      return jsonResp({ checkpoint: cp, checkpoints: DB.checkpoints }, 201);
    }

    if (path === '/api/simulate/roll' && method === 'POST') {
      return jsonResp(simulateRoll(body));
    }

    if (path === '/api/products') {
      if (method === 'POST' && Array.isArray(body.products)) {
        const byId = new Map(DB.products.map((p) => [p.product_id, p]));
        for (const item of body.products) {
          const cur = byId.get(item.product_id);
          if (cur) Object.assign(cur, item, { is_inhouse: !!item.is_inhouse });
        }
        addAudit(body.actor || 'Admin', 'PRODUCTS_UPDATED', `Updated ${body.products.length} product record(s).`);
        saveState();
      }
      const deals = reconstructDealsAt(DB.active_date);
      const enriched = DB.products.map((p) => {
        const pd = deals.filter((d) => d.product_id === p.product_id && d.sales_grouping === 'Open');
        return { ...p, deal_count: pd.length, open_gbp: Math.round(pd.reduce((s, d) => s + Number(d.total_amount_gbp || 0), 0)) };
      });
      return jsonResp({ products: enriched });
    }

    if (path === '/api/sales-people') {
      if (method === 'POST' && Array.isArray(body.sales_people)) {
        const byId = new Map(DB.sales_people.map((p) => [p.rep_id, p]));
        for (const item of body.sales_people) {
          const cur = byId.get(item.rep_id);
          if (cur) Object.assign(cur, item, { annual_target_gbp: Number(item.annual_target_gbp || cur.annual_target_gbp) });
        }
        addAudit(body.actor || 'Admin', 'SALES_PEOPLE_UPDATED', `Updated ${body.sales_people.length} sales org record(s).`);
        saveState();
      }
      return jsonResp({ sales_people: DB.sales_people });
    }

    if (path === '/api/health-rules') {
      if (method === 'POST' && body.rules) {
        DB.health_rules = { ...DB.health_rules, ...body.rules };
        addAudit(body.actor || 'Admin', 'HEALTH_RULES_UPDATED', 'Updated company Pipeline Health thresholds.');
        saveState();
      }
      return jsonResp({ rules: DB.health_rules });
    }

    if (path === '/api/targets') {
      if (method === 'POST' && body.targets) {
        for (const [k, v] of Object.entries(body.targets)) DB.targets[k] = Number(v || 0);
        addAudit(body.actor || 'CSO User', 'TARGETS_UPDATED', `Updated targets: ${Object.keys(body.targets).join(', ')}`);
        saveState();
      }
      return jsonResp({ targets: DB.targets });
    }

    if (path === '/api/what-if' && method === 'POST') {
      const cov = Number(body.coverage_multiplier || 4.6);
      const lift = Number(body.win_rate_lift_pct || 0);
      const callM = Number(body.call_pressure_multiplier || 1.0);
      const cockpit = buildCockpit(new URLSearchParams({ role: 'exec' }));
      const baseW = cockpit.kpis.clean_weighted_gbp;
      const target = cockpit.kpis.target_gbp;
      const projected = baseW * (cov / Math.max(cockpit.kpis.coverage_ratio, 1)) * (1 + lift / 100) * (callM > 1.8 ? 0.92 : 1.0);
      const warning = callM >= 1.8
        ? `Diminishing-returns & burnout warning: ${callM.toFixed(1)}x raw call pressure increases seller drag & attrition risk. Prioritize conversion coaching over call volume.`
        : null;
      return jsonResp({
        projected_weighted_gbp: Math.round(projected),
        projected_gap_gbp: Math.round(projected - target),
        projected_attainment_pct: Math.round((projected / Math.max(target, 1)) * 1000) / 10,
        burnout_warning: warning,
      });
    }

    if (path === '/api/preview-csv' && method === 'POST') {
      const parsed = parseCsv(body.csv_text || '');
      const autoMap = {};
      const guess = {
        crm_id: ['crm id', 'dealref', 'id', 'opportunity #'],
        account_name: ['account name', 'customername', 'customer', 'company'],
        rep_name: ['salesowner', 'opportunity leader namer', 'sales rep', 'owner'],
        region: ['region', 'territory'],
        bu: ['bu', 'businessunit', 'business unit'],
        sales_stage: ['sales stage', 'stagename', 'stage'],
        prob_pct: ['prob %', 'winprob', 'probability'],
        total_amount: ['total amount', 'dealvaluegbp', 'amount'],
        close_date: ['close date', 'expectedclose'],
      };
      for (const [k, aliases] of Object.entries(guess)) {
        const hit = parsed.headers.find((h) => aliases.includes(h.toLowerCase()));
        if (hit) autoMap[k] = hit;
      }
      return jsonResp({
        headers: parsed.headers,
        total_rows: parsed.rows.length,
        preview_rows: parsed.rows.slice(0, 5),
        suggested_mapping: autoMap,
      });
    }

    if (path === '/api/import-csv' && method === 'POST') {
      const parsed = parseCsv(body.csv_text || '');
      const m = body.column_mapping || {};
      let phantom = 0;
      const deals = parsed.rows.map((r, i) => {
        const stage = r[m.sales_stage] || 'Opportunity Qualified';
        const isLost = stage.toLowerCase().includes('lost');
        const isWon = stage.toLowerCase().includes('won');
        const amt = parseFloat(String(r[m.total_amount] || '0').replace(/[^0-9.-]/g, '')) || 0;
        const rawP = parseFloat(String(r[m.prob_pct] || '25').replace(/[^0-9.-]/g, '')) || 0;
        const normP = rawP > 1 ? rawP / 100 : rawP;
        if (isLost && normP > 0) phantom++;
        const cleanP = isLost ? 0 : (isWon ? 1 : normP);
        return {
          crm_id: r[m.crm_id] || `CSV-${i + 1}`,
          opportunity_name: r[m.crm_id] || `Imported Deal ${i + 1}`,
          account_name: r[m.account_name] || `Customer ${i + 1}`,
          parent_account_name: '',
          rep_name: r[m.rep_name] || 'Sales Rep 1',
          manager_1st_id: 'MGR-EU-NORTH',
          manager_2nd_id: 'DIR-EUROPE',
          region: r[m.region] || 'EUROPE',
          country: 'Denmark',
          bu: r[m.bu] || 'BU 1',
          product_id: 'Product 1',
          product_name: 'Helmsman Core Suite',
          is_inhouse: true,
          product_family: 'Core Platform',
          sales_stage: stage,
          sales_grouping: isWon ? 'Won' : (isLost ? 'Lost' : 'Open'),
          close_date: r[m.close_date] || '2026-06-30',
          last_modified_date: DB.active_date,
          total_amount_gbp: amt,
          raw_prob: normP,
          clean_prob: cleanP,
          clean_weighted_gbp: Math.round(amt * cleanP * 100) / 100,
          close_date_slips: 0,
        };
      });
      DB.base_deals = deals;
      DB.custom_deals = deals;
      DB.events = [];
      DB.active_date = DB.base_date;
      DB.max_date = DB.base_date;
      DB.snapshot = {
        id: DB.snapshot.id + 1,
        snapshot_label: `Imported: ${body.filename || 'custom.csv'}`,
        source_filename: body.filename || 'custom.csv',
        row_count: deals.length,
        created_at: nowIso(),
      };
      addAudit(body.actor || 'Pilot Admin', 'CSV_IMPORTED', `Imported ${deals.length} rows from ${body.filename || 'custom.csv'} (${phantom} phantom lost stripped).`);
      saveState();
      return jsonResp({ row_count: deals.length, report: { hygiene_summary: { phantom_closed_lost_rows: phantom, fy_qtr_derived_count: deals.length } } }, 201);
    }

    if (path === '/api/reset-baseline' && method === 'POST') {
      DB.base_deals = clone(SEED.deals);
      DB.custom_deals = null;
      DB.events = [];
      DB.active_date = DB.base_date;
      DB.max_date = DB.base_date;
      DB.snapshot = clone(SEED.snapshot);
      DB.data_quality = clone(SEED.data_quality);
      addAudit(body.actor || 'User', 'BASELINE_RESET', 'Restored canonical 1,024-row dataset.');
      saveState();
      return jsonResp({ row_count: DB.base_deals.length });
    }

    if (path === '/api/reports/generate') {
      const built = buildRoleReport(u.searchParams);
      if (built.html) return new Response(built.html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      return jsonResp(built.report);
    }

    return jsonResp({ error: `Unhandled API route: ${path}` }, 404);
  }

  // Intercept fetch('/api/...')
  window.fetch = (input, init) => {
    const urlStr = typeof input === 'string' ? input : (input && input.url) || '';
    if (urlStr.startsWith('/api/') || urlStr.includes('/api/')) {
      return handleApi(urlStr, init);
    }
    return nativeFetch(input, init);
  };

  // Intercept window.open('/api/reports/generate?...') so printable HTML opens in a new tab via Blob URL
  window.open = (url, target, features) => {
    const urlStr = String(url || '');
    if (urlStr.startsWith('/api/reports/generate') || urlStr.startsWith('/api/executive-brief')) {
      const win = nativeOpen('', target || '_blank');
      ensureInit().then(() => {
        const u = new URL(urlStr, window.location.origin);
        const built = buildRoleReport(u.searchParams);
        const htmlContent = built.html || '<p>Report generated.</p>';
        if (win) {
          win.document.open();
          win.document.write(htmlContent);
          win.document.close();
        }
      });
      return win;
    }
    return nativeOpen(url, target, features);
  };
})();
