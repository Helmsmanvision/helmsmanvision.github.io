/* ============================================================================
 * Helmsman Vision — Adaptive AI Skills Gym Core Engine
 * Pure client-side JS · Zero external dependencies · 100% Anonymized
 * Includes: Normal / Lognormal / Weibull / 4-Param Kappa (Hosking) Outlier Math,
 *           EASI 4-Color Profiles & 4×4 Pairing Matrix, Challenger Buyer AI,
 *           4-Turn Adaptive State Machine, Free-Text/Voice Rubric Evaluator,
 *           FIFA Replay Debrief Builder, and LocalStorage Persistence.
 * ============================================================================ */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'hv_skills_gym_sessions_v1';

  /* ==========================================================================
   * 1. STATISTICAL OUTLIER & BLACK SWAN MATH ENGINE
   * ========================================================================== */

  // Acklam's rational approximation for inverse standard normal CDF (Phi^-1)
  function normInv(p) {
    const u = Math.min(Math.max(p, 1e-6), 1 - 1e-6);
    const a = [
      -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
      1.383577518672690e2, -3.066479806614716e1, 2.506628277459239e0
    ];
    const b = [
      -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
      6.680131188771972e1, -1.328068155288572e1
    ];
    const c = [
      -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838e0,
      -2.549732539343734e0, 4.374664141464968e0, 2.938163982698783e0
    ];
    const d = [
      7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996e0,
      3.754408661907416e0
    ];
    const pLow = 0.02425;
    const pHigh = 1 - pLow;
    let q, r;
    if (u < pLow) {
      q = Math.sqrt(-2 * Math.log(u));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (u <= pHigh) {
      q = u - 0.5;
      r = q * q;
      return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    }
    q = Math.sqrt(-2 * Math.log(1 - u));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }

  function normPdf(x) {
    return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  }

  // Exact distributions matching executive risk & outlier modeling
  const DISTRIBUTIONS = {
    normal: {
      id: 'normal',
      label: 'Normal (Gaussian)',
      paramsLabel: 'μ=0, σ=1.0',
      xMin: -3.2,
      xMax: 3.4,
      quantile: function (u) {
        return normInv(u);
      },
      pdf: function (x) {
        return normPdf(x);
      }
    },
    lognormal: {
      id: 'lognormal',
      label: 'Lognormal (Right-Skew)',
      paramsLabel: 'μ=0, σ=0.70',
      xMin: 0.02,
      xMax: 5.4,
      quantile: function (u) {
        return Math.exp(0.70 * normInv(u));
      },
      pdf: function (x) {
        if (x <= 0) return 0;
        const sigma = 0.70;
        const z = Math.log(x) / sigma;
        return Math.exp(-0.5 * z * z) / (x * sigma * Math.sqrt(2 * Math.PI));
      }
    },
    weibull: {
      id: 'weibull',
      label: 'Weibull (Hazard Tail)',
      paramsLabel: 'k=1.55, λ=1.40',
      xMin: 0,
      xMax: 5.0,
      quantile: function (u) {
        const k = 1.55;
        const lam = 1.40;
        return lam * Math.pow(-Math.log(Math.max(1 - u, 1e-6)), 1 / k);
      },
      pdf: function (x) {
        if (x < 0) return 0;
        const k = 1.55;
        const lam = 1.40;
        const ratio = x / lam;
        if (x === 0) return 0;
        return (k / lam) * Math.pow(ratio, k - 1) * Math.exp(-Math.pow(ratio, k));
      }
    },
    kappa: {
      id: 'kappa',
      label: 'Kappa (4-Param Heavy Tail)',
      paramsLabel: 'ξ=0, α=1, k=-0.22, h=0.25',
      xMin: -1.25,
      xMax: 7.4,
      // Hosking (1994) 4-parameter Kappa quantile function:
      // Q(u) = xi + (alpha / k) * [1 - ((1 - u^h) / h)^k]
      quantile: function (u) {
        const xi = 0;
        const alpha = 1.0;
        const k = -0.22;
        const h = 0.25;
        const safeU = Math.min(Math.max(u, 1e-5), 0.996);
        const inner = (1 - Math.pow(safeU, h)) / h;
        return xi + (alpha / k) * (1 - Math.pow(Math.max(inner, 1e-9), k));
      },
      // Exact derivative of Hosking 4-parameter Kappa CDF
      pdf: function (x) {
        const xi = 0;
        const alpha = 1.0;
        const k = -0.22;
        const h = 0.25;
        const t = 1 - (k * (x - xi)) / alpha;
        if (t <= 0) return 0;
        const tPow = Math.pow(t, 1 / k);
        const base = 1 - h * tPow;
        if (base <= 0) return 0;
        const val = (1 / alpha) * Math.pow(t, (1 / k) - 1) * Math.pow(base, (1 / h) - 1);
        return Number.isFinite(val) ? val : 0;
      }
    }
  };

  // 5 Black Swan / Outlier Commercial Shocks
  const OUTLIER_SHOCKS = [
    {
      id: 'capex_freeze',
      title: 'Board Capex Freeze & 90-Day Break Clause',
      shortTag: 'Capex Freeze',
      baselineNote: 'Finance asks for standard quarterly milestone verification before final PO release.',
      stressNote: 'CFO signals tightening Q3 budget scrutiny and pushes for a 12% Year-1 deferral.',
      blackSwanNote: 'Unannounced Board austerity memo freezes net-new capex — buyer demands a 90-day termination-for-convenience clause or immediate delay.',
      turn3Prompt: {
        baseline: 'Before we finalise terms, Finance wants clear Year-1 payback milestones documented in the order form. How do you structure proof of value in the first 90 days?',
        stress: 'Quick curveball — our CFO just put a 15% capex scrutiny hold on new software. They are asking us to defer half the deployment unless you prove net-positive Year-1 cashflow today.',
        blackswan: 'Stop everything. Our Board just issued an emergency capex freeze an hour ago. Unless you include a 90-day termination-for-convenience break clause AND cut Year-1 outlay by 25%, this deal is dead until next fiscal year.'
      }
    },
    {
      id: 'competitor_kamikaze',
      title: 'Competitor 25% Kamikaze Migration Bid',
      shortTag: 'Rival Price War',
      baselineNote: 'Procurement collected a benchmark quote from a secondary vendor to verify market pricing.',
      stressNote: 'Top rival offered a 15% promotional discount with waived onboarding fees.',
      blackSwanNote: 'Tier-1 competitor dropped a predatory 25% kamikaze migration bid with 6 months free to steal the account before close.',
      turn3Prompt: {
        baseline: 'Procurement did a routine market benchmark and noticed a lower headline licence fee from an alternative vendor. How do you justify the delta?',
        stress: 'Your biggest competitor just landed in my inbox with a 15% migration promo and free implementation. My VP wants to know why we shouldn’t reopen RFP.',
        blackswan: 'Look, I have a countersigned 25% kamikaze bid from your #1 rival sitting on my desk right now — plus six months free switching credits. Match their price by Friday or I have to take them to committee.'
      }
    },
    {
      id: 'p1_incident',
      title: 'P1 Operational Incident & SLA Escalation',
      shortTag: 'P1 Support Alert',
      baselineNote: 'Operations asks for clear post-go-live escalation paths and response-time SLAs.',
      stressNote: 'Support logged a high-priority integration defect on an existing module 18 hours ago.',
      blackSwanNote: 'Priority-1 Bug #4812 disrupted a live workflow yesterday; Engineering & Support alerted internally while Buyer threatens to halt commercial sign-off.',
      turn3Prompt: {
        baseline: 'Our operations lead wants clarity on your Tier-1 escalation SLA and named engineering governance before we sign.',
        stress: 'Before we talk commercials — my team flagged a recurring integration ticket in Support yesterday. Why wasn’t that resolved before this meeting?',
        blackswan: 'We have a serious credibility issue. Priority-1 Bug #4812 hit our production staging environment yesterday, and our IT Director wants to freeze the entire £2M+ expansion until your CTO signs an unconditional SLA penalty.'
      }
    },
    {
      id: 'security_veto',
      title: 'Procurement EU Sovereignty & Security Veto',
      shortTag: 'InfoSec Veto',
      baselineNote: 'InfoSec requests standard GDPR DPA documentation and EU data residency confirmation.',
      stressNote: 'Legal returned a 14-page security & EU AI Act annex nine days ago that stalled sign-off.',
      blackSwanNote: 'Chief Risk Officer imposes an immediate EU sovereignty & AI governance veto — blocking all vendors without written zero-HR-automation and audit guarantees.',
      turn3Prompt: {
        baseline: 'Legal is reviewing our standard GDPR Data Processing Agreement. Can you confirm EU data residency and audit controls?',
        stress: 'Procurement has been sitting on our security annex for 9 days because Legal wants stricter EU AI Act guardrails written into the MSA.',
        blackswan: 'Legal and InfoSec just threw a red flag veto over the whole deal. Our Chief Risk Officer refuses to approve any AI-enabled revenue platform unless you guarantee EU-only hosting, zero automated HR scoring, and indemnify audit compliance.'
      }
    },
    {
      id: 'exec_reorg',
      title: 'Executive Re-Org & Silent Consensus Collapse',
      shortTag: 'Sponsor Re-Org',
      baselineNote: 'A secondary stakeholder from Finance joined the buying committee to review TCO assumptions.',
      stressNote: 'Internal alignment has drifted over 28 days — two regional VPs disagree on deployment priority.',
      blackSwanNote: 'Executive sponsor unexpectedly shifted divisions overnight; skeptical Finance steering committee seizes final signature authority.',
      turn3Prompt: {
        baseline: 'We added our Regional Finance Controller to the final sign-off loop. What concise business case should I put in front of them?',
        stress: 'Honestly, alignment inside our leadership team slipped over the past three weeks — Operations wants this now, Finance wants to push to Q4.',
        blackswan: 'I need to be blunt: our executive sponsor was reassigned to another division this morning. A skeptical Finance committee now controls signature authority, and they view this project as discretionary spend.'
      }
    }
  ];

  function generateDensityCurve(distKey, numPoints) {
    const dist = DISTRIBUTIONS[distKey] || DISTRIBUTIONS.kappa;
    const n = numPoints || 120;
    const points = [];
    let yMax = 0;
    for (let i = 0; i <= n; i++) {
      const x = dist.xMin + ((dist.xMax - dist.xMin) * i) / n;
      const y = dist.pdf(x);
      if (y > yMax) yMax = y;
      points.push({ x: x, y: y });
    }
    return {
      points: points,
      xMin: dist.xMin,
      xMax: dist.xMax,
      yMax: yMax || 1,
      q75: dist.quantile(0.75),
      q95: dist.quantile(0.95)
    };
  }

  function classifyTier(u) {
    if (u >= 0.95) {
      return { id: 'blackswan', label: 'Black Swan 95th+', multiplier: 1.35 };
    }
    if (u >= 0.75) {
      return { id: 'stress', label: 'Stress Tail', multiplier: 1.15 };
    }
    return { id: 'baseline', label: 'Baseline', multiplier: 1.0 };
  }

  function sampleOutlier(distKey, dealId, forcedU, forcedShockId) {
    const dist = DISTRIBUTIONS[distKey] || DISTRIBUTIONS.kappa;
    // Slight realistic weighting so users experience heavy-tail shocks often enough during drills,
    // while strictly computing exact quantile x = Q(u) on the chosen distribution!
    let u;
    if (typeof forcedU === 'number') {
      u = Math.min(Math.max(forcedU, 0.03), 0.992);
    } else {
      const r = Math.random();
      if (distKey === 'kappa') {
        // Kappa heavy-tail drill mode: 45% baseline, 33% stress, 22% Black Swan 95th+
        if (r < 0.45) u = 0.12 + Math.random() * 0.62;
        else if (r < 0.78) u = 0.75 + Math.random() * 0.195;
        else u = 0.95 + Math.random() * 0.042;
      } else if (distKey === 'lognormal' || distKey === 'weibull') {
        if (r < 0.52) u = 0.12 + Math.random() * 0.62;
        else if (r < 0.84) u = 0.75 + Math.random() * 0.195;
        else u = 0.95 + Math.random() * 0.04;
      } else {
        // Normal distribution: classic bell curve with occasional tail shocks
        if (r < 0.65) u = 0.10 + Math.random() * 0.64;
        else if (r < 0.90) u = 0.75 + Math.random() * 0.195;
        else u = 0.95 + Math.random() * 0.038;
      }
    }

    const x = dist.quantile(u);
    const y = dist.pdf(x);
    const tierInfo = classifyTier(u);
    const curve = generateDensityCurve(dist.id, 120);

    // Pick contextually resonant shock with variety (or honor forcedShockId from 3D Outlier Lab)
    let shock = forcedShockId
      ? OUTLIER_SHOCKS.find(function (s) { return s.id === forcedShockId; })
      : null;

    if (!shock) {
      let shockPool = OUTLIER_SHOCKS.slice();
      if (dealId === 'acc_12269' && Math.random() < 0.55) {
        shockPool = [OUTLIER_SHOCKS[2], OUTLIER_SHOCKS[0], OUTLIER_SHOCKS[3]];
      } else if (dealId === 'acc_2899' && Math.random() < 0.55) {
        shockPool = [OUTLIER_SHOCKS[1], OUTLIER_SHOCKS[3], OUTLIER_SHOCKS[4]];
      } else if (dealId === 'acc_12007' && Math.random() < 0.55) {
        shockPool = [OUTLIER_SHOCKS[4], OUTLIER_SHOCKS[0], OUTLIER_SHOCKS[1]];
      }
      shock = shockPool[Math.floor(Math.random() * shockPool.length)];
    }
    const shockNarrative = tierInfo.id === 'blackswan'
      ? shock.blackSwanNote
      : (tierInfo.id === 'stress' ? shock.stressNote : shock.baselineNote);

    return {
      distKey: dist.id,
      distLabel: dist.label,
      paramsLabel: dist.paramsLabel,
      u: u,
      percentile: +(u * 100).toFixed(1),
      x: +x.toFixed(2),
      y: y,
      tier: tierInfo.id,
      tierLabel: tierInfo.label,
      multiplier: tierInfo.multiplier,
      shock: shock,
      shockNarrative: shockNarrative,
      curve: curve
    };
  }

  /* ==========================================================================
   * 2. EASI 4-COLOR PERSONALITY PROFILES & 4×4 PAIRING MATRIX
   *    (Grounded in EASI typology: Red / Yellow / Green / Blue)
   * ========================================================================== */

  const EASI_PROFILES = {
    red: {
      id: 'red',
      name: 'Red',
      archetype: 'Dominance · Results-Driven',
      shortCode: 'Driver',
      strengths: [
        'Decisive, direct, and fearless in commercial tension',
        'Drives crisp executive agendas and clear commitments',
        'Naturally resists premature discounting under pressure'
      ],
      watchOuts: [
        'Can sound impatient or bulldoze quieter stakeholders',
        'Risk of skipping open discovery and empathy cues',
        'May trigger defensiveness with Blue or Green buyers'
      ],
      buyerVoice: 'Blunt, time-pressed, ROI-first. Cuts through fluff and tests backbone.',
      tts: { rate: 1.08, pitch: 0.92 }
    },
    yellow: {
      id: 'yellow',
      name: 'Yellow',
      archetype: 'Influence · Vision & Energy',
      shortCode: 'Inspire',
      strengths: [
        'Builds instant executive rapport and optimistic momentum',
        'Excels at painting strategic vision and mobilizing energy',
        'Creative reframing when conversations stall'
      ],
      watchOuts: [
        'Risk of over-talking and glossing over financial proof',
        'Can mistake friendly rapport for real buying authority',
        'May over-promise timelines without checking operational detail'
      ],
      buyerVoice: 'Warm, enthusiastic, big-picture. Loves ideas but easily drifts off timeline.',
      tts: { rate: 1.05, pitch: 1.12 }
    },
    green: {
      id: 'green',
      name: 'Green',
      archetype: 'Steadiness · Relational & Trust',
      shortCode: 'Steady',
      strengths: [
        'Deep active listening and genuine stakeholder empathy',
        'Builds durable long-term trust and low-friction consensus',
        'Calm, composed anchor during operational escalations'
      ],
      watchOuts: [
        'Conflict-averse — hesitates to apply constructive Challenger tension',
        'Risk of conceding price or terms too early to preserve harmony',
        'May accept polite delays instead of locking next commitments'
      ],
      buyerVoice: 'Measured, consensus-focused, risk-averse. Protects team stability.',
      tts: { rate: 0.94, pitch: 0.98 }
    },
    blue: {
      id: 'blue',
      name: 'Blue',
      archetype: 'Analytical · Precision & Evidence',
      shortCode: 'Analytic',
      strengths: [
        'Rigorous financial framing, TCO precision, and audit credibility',
        'Prepares airtight proof points for skeptical CFOs & Legal',
        'Disciplined risk mitigation and structured mutual plans'
      ],
      watchOuts: [
        'Risk of analysis paralysis or overly dense technical monologues',
        'Can under-read emotional urgency or executive politics',
        'May sound overly cautious when Red/Yellow buyers want bold direction'
      ],
      buyerVoice: 'Skeptical, methodical, evidence-driven. Challenges every assumption.',
      tts: { rate: 0.96, pitch: 0.90 }
    }
  };

  // Full 4×4 Rep × Buyer EASI Coaching Matrix
  const EASI_PAIRING_MATRIX = {
    'red:red': {
      cue: 'Red Rep × Red Buyer: Match their pace, drop ego, and offer 2 crisp commercial options backed by hard ROI.',
      watchOut: 'Avoid a dominance tug-of-war — let the buyer own the final call while you hold price discipline.'
    },
    'red:yellow': {
      cue: 'Red Rep × Yellow Buyer: Give 20 seconds for rapport first, then gently steer enthusiasm into named owners and dates.',
      watchOut: 'Do not shut down their vision abruptly — anchor their excitement to a written Mutual Action Plan.'
    },
    'red:green': {
      cue: 'Red Rep × Green Buyer: Dial down urgency by 40% — lead with empathy, team safety, and phased rollout protection.',
      watchOut: 'High friction alert: pushing "sign by Friday" triggers silent withdrawal from Green buyers.'
    },
    'red:blue': {
      cue: 'Red Rep × Blue Buyer: Slow down and prove every claim with audited metrics — confidence without data reads as bluff.',
      watchOut: 'Do not rush past methodology questions; bring transparent TCO math and risk controls.'
    },
    'yellow:red': {
      cue: 'Yellow Rep × Red Buyer: Cut preamble and stories in half — lead with bottom-line impact in the first 15 seconds.',
      watchOut: 'Red buyers lose patience with unstructured enthusiasm; quantify £ impact immediately.'
    },
    'yellow:yellow': {
      cue: 'Yellow Rep × Yellow Buyer: High energy danger! Celebrate the vision briefly, then lock concrete buyer authority and dates.',
      watchOut: 'Classic "happy ears" trap — two Yellows can have a great meeting that stalls for 30 days afterward.'
    },
    'yellow:green': {
      cue: 'Yellow Rep × Green Buyer: Lower vocal intensity, ask calm open questions, and verify team change-management safety.',
      watchOut: 'Avoid big sweeping promises; Green buyers trust steady execution plans over hype.'
    },
    'yellow:blue': {
      cue: 'Yellow Rep × Blue Buyer: Trim enthusiasm by 40% — lead with audited TCO numbers and written risk mitigation before vision.',
      watchOut: 'Highest EASI contrast: unverified adjectives ("game-changing") immediately destroy Blue buyer trust.'
    },
    'green:red': {
      cue: 'Green Rep × Red Buyer: Step up executive poise — state your commercial recommendation clearly and hold firm on value.',
      watchOut: 'Do not apologize or discount early; Red buyers respect calm, assertive pushback.'
    },
    'green:yellow': {
      cue: 'Green Rep × Yellow Buyer: Validate their energy warmly, then politely test who signs the PO and what blocks Finance.',
      watchOut: 'Avoid letting a charming Yellow staller run the clock without a concrete next milestone.'
    },
    'green:green': {
      cue: 'Green Rep × Green Buyer: Trust is already high — your job is to introduce constructive Challenger tension on cost of inaction.',
      watchOut: 'Mutual politeness trap: if neither side surfaces risk or urgency, the deal quietly dies in status quo.'
    },
    'green:blue': {
      cue: 'Green Rep × Blue Buyer: Pair your calm credibility with hard financial evidence and structured milestone checklists.',
      watchOut: 'Do not defer to Finance objections passively — reframe cost of delay with quantified risk math.'
    },
    'blue:red': {
      cue: 'Blue Rep × Red Buyer: Lead with the executive headline and bottom-line £ impact first — keep supporting spreadsheets in reserve.',
      watchOut: 'Do not drown a Red buyer in 12 caveats before stating your decisive recommendation.'
    },
    'blue:yellow': {
      cue: 'Blue Rep × Yellow Buyer: Connect your data to the strategic story they can champion internally to leadership.',
      watchOut: 'Avoid dry technical monologues; translate metrics into compelling executive headlines.'
    },
    'blue:green': {
      cue: 'Blue Rep × Green Buyer: Warm up with genuine empathy for their team before walking through the risk-mitigation proof.',
      watchOut: 'Pure logic without human reassurance feels cold to a Green buyer worried about team disruption.'
    },
    'blue:blue': {
      cue: 'Blue Rep × Blue Buyer: High analytical synergy — align on methodology quickly, then create commercial urgency so it doesn’t stall in endless evaluation.',
      watchOut: 'Analysis paralysis trap: agree on "good enough proof" and lock an executive decision date.'
    }
  };

  function getEasiPairing(repColor, buyerColor) {
    const key = repColor + ':' + buyerColor;
    const pairing = EASI_PAIRING_MATRIX[key] || EASI_PAIRING_MATRIX['yellow:blue'];
    return {
      rep: EASI_PROFILES[repColor] || EASI_PROFILES.yellow,
      buyer: EASI_PROFILES[buyerColor] || EASI_PROFILES.blue,
      cue: pairing.cue,
      watchOut: pairing.watchOut
    };
  }

  /* ==========================================================================
   * 3. ANONYMIZED DEALS & CHALLENGER BUYER ARCHETYPES
   * ========================================================================== */

  const DEALS = [
    {
      id: 'acc_12007',
      label: 'Account 12007 — £1.53M ProbAnomaly',
      account: 'Account 12007',
      value: '£1.53M',
      stage: 'Influence & Develop (ProbAnomaly)',
      closeWindow: '19 days to close',
      signalSummary: 'CRM Probability set at 80%, but Behavioural Evidence is 34% — single-threaded sponsor, zero Finance engagement.',
      buyerTitleByRole: {
        blocker: 'VP Finance (Skeptic) · Account 12007',
        talker: 'Commercial Director · Account 12007',
        mobilizer: 'Transformation Lead · Account 12007'
      },
      roiHook: '£640k annual forecast-slippage recovery with 7.4-month payback'
    },
    {
      id: 'acc_12269',
      label: 'Account 12269 — £2.31M Negotiate-to-Win',
      account: 'Account 12269',
      value: '£2.31M',
      stage: 'Negotiate-to-Win',
      closeWindow: 'Closes within 14d',
      signalSummary: 'CRM ID 190111-0000035455 · Support logged P1 Bug #4812 (patch ETA 24h) & Procurement sent renewal break-clause query to Finance.',
      buyerTitleByRole: {
        blocker: 'Skeptic CFO · Account 12269',
        talker: 'Head of Operations · Account 12269',
        mobilizer: 'VP Revenue Ops · Account 12269'
      },
      roiHook: '£1.12M Year-1 automation & margin protection (2.4× 3-year TCO advantage)'
    },
    {
      id: 'acc_2899',
      label: 'Account 2899 — £2.49M Stalled 28d',
      account: 'Account 2899',
      value: '£2.49M',
      stage: 'Influence & Develop (Stalled 28d)',
      closeWindow: 'Opportunity 7772 · At Risk',
      signalSummary: 'Idle 28 days in DACH capex pause · Procurement requested security annex 9d ago · #1 rival running 20% migration discount.',
      buyerTitleByRole: {
        blocker: 'Group CFO · Account 2899',
        talker: 'Regional Sales VP · Account 2899',
        mobilizer: 'Program Champion · Account 2899'
      },
      roiHook: '£980k Year-1 operational cost reduction beating rival 20% discount in Month 14'
    }
  ];

  const ARCHETYPES = [
    {
      id: 'blocker',
      label: 'Blocker · Skeptic CFO',
      shortName: 'Blocker',
      badgeClass: 'pill-red',
      initials: 'BL',
      mission: 'Defends status quo, scrutinizes cashflow & risk, and tests commercial conviction.'
    },
    {
      id: 'talker',
      label: 'Talker · Friendly Staller',
      shortName: 'Talker',
      badgeClass: 'pill-amber',
      initials: 'TK',
      mission: 'Warm and agreeable on calls, but avoids naming decision-makers or locking hard dates.'
    },
    {
      id: 'mobilizer',
      label: 'Mobilizer · Internal Champion',
      shortName: 'Mobilizer',
      badgeClass: 'pill-green',
      initials: 'MB',
      mission: 'Insight-hungry internal advocate who needs sharp board-ready proof to build consensus.'
    }
  ];

  function getDeal(dealId) {
    return DEALS.find(function (d) { return d.id === dealId; }) || DEALS[1];
  }

  function getArchetype(archetypeId) {
    return ARCHETYPES.find(function (a) { return a.id === archetypeId; }) || ARCHETYPES[0];
  }

  /* ==========================================================================
   * 4. ADAPTIVE 4-TURN DIALOGUE GENERATOR & TACTICAL CARDS
   * ========================================================================== */

  const BUYER_EASI_OPENERS = {
    red: 'I have exactly ten minutes before a board review, so cut straight to the numbers.',
    yellow: 'Great to connect! We love the energy from your team, though things have been hectic on our side.',
    green: 'Thanks for making time. My team appreciates the partnership, though everyone is cautious about taking on disruption right now.',
    blue: 'I reviewed your latest proposal and cross-checked the assumptions against our internal audit model.'
  };

  function buildOpeningMessage(deal, archetype, buyerColor, outlier) {
    const easiLead = BUYER_EASI_OPENERS[buyerColor] || BUYER_EASI_OPENERS.blue;
    if (archetype.id === 'blocker') {
      if (deal.id === 'acc_12269') {
        return easiLead + ' On this £2.31M expansion, my Procurement team flagged a renewal break-clause question and Support just raised an open ticket. Why shouldn’t we hold signature until next quarter?';
      }
      if (deal.id === 'acc_2899') {
        return easiLead + ' Opportunity 7772 has been parked for 28 days for a reason: DACH capex is tight and your competitor is dangling a 20% discount. Show me hard TCO math or we stay with status quo.';
      }
      return easiLead + ' Your team thinks Account 12007 is 80% ready to close at £1.53M, yet Finance hasn’t even validated the business case. What makes this urgent this quarter?';
    }
    if (archetype.id === 'talker') {
      if (deal.id === 'acc_12269') {
        return easiLead + ' Honestly, everyone loves the platform vision for this £2.31M expansion! We just need a couple more informal chats internally before sending anything to Procurement — no rush, right?';
      }
      if (deal.id === 'acc_2899') {
        return easiLead + ' Look, I know it has been 28 days since our last workshop, and we are totally excited about £2.49M transformation — let’s just keep the momentum warm and check back next month!';
      }
      return easiLead + ' You guys are definitely our favourite vendor on this £1.53M rollout! I told our team it’s basically 80% done — just send over another nice summary deck I can forward around.';
    }
    // Mobilizer
    if (deal.id === 'acc_12269') {
      return easiLead + ' I want to get this £2.31M expansion across the line in 14 days, but our CFO is grilling me on the Finance renewal clause and yesterday’s Support alert. Arm me with the exact commercial counter-case.';
    }
    if (deal.id === 'acc_2899') {
      return easiLead + ' I’m fighting to unstick Opportunity 7772 after 28 days. Legal is holding the security annex and Finance loves your rival’s 20% discount headline. Help me reframe this for our Monday committee.';
    }
    return easiLead + ' I champion this £1.53M initiative, yet I know we’re still single-threaded and Finance hasn’t seen the hard payback proof. How do we build a bullet-proof coalition before the 19-day window closes?';
  }

  function deterministicOrder(cards, seed) {
    const arr = cards.slice();
    const rot = Math.abs(seed) % arr.length;
    return arr.slice(rot).concat(arr.slice(0, rot));
  }

  function getTacticalOptions(session) {
    const turn = session.turn;
    const deal = getDeal(session.dealId);
    const arch = getArchetype(session.archetypeId);
    const buyerColor = session.buyerColor;
    const outlier = session.outlier;

    let options = [];

    if (turn === 1) {
      options = [
        {
          id: 't1_challenger',
          label: 'Challenger Reframe + Open Discovery',
          quality: 'strong',
          text: 'I appreciate your candor on ' + deal.account + '. Rather than pitching features, let’s address the cost of waiting: every quarter of status quo exposes roughly ' + deal.roiHook + '. What is the single risk Finance or Legal needs retired first so we can verify if this belongs in this quarter?',
          deltas: { empathy: 7, confidence: 9, listening: 9, valueFraming: 10 },
          chips: [
            { text: '+Challenger Reframe', type: 'pos' },
            { text: '+Quantified Cost of Inaction', type: 'pos' },
            { text: '+Open Diagnostic Question', type: 'pos' }
          ],
          coachNote: 'Strong opening: acknowledged buyer perspective without caving, reframed status quo with £ impact, and asked a precision diagnostic question.',
          modelReframe: 'Lead with transparency + quantified cost of inaction, then ask one crisp diagnostic question targeting the real blocker.'
        },
        {
          id: 't1_balanced',
          label: 'Empathy + Structured Agenda',
          quality: 'mixed',
          text: 'That makes total sense, and I hear the pressure your team is under. Could you walk me through the top two criteria your leadership committee is using to evaluate this ' + deal.value + ' decision so we focus strictly on what matters?',
          deltas: { empathy: 8, confidence: 2, listening: 8, valueFraming: 1 },
          chips: [
            { text: '+Strong Empathy', type: 'pos' },
            { text: '+Active Listening', type: 'pos' },
            { text: 'Missed Commercial Tension', type: 'warn' }
          ],
          coachNote: 'Good rapport and listening, but missed the chance to teach a commercial insight or anchor quantified value early.',
          modelReframe: 'Pair your empathy with a concrete £ benchmark so the buyer sees why status quo is more expensive than acting.'
        },
        {
          id: 't1_trap',
          label: 'Feature Pitch / Premature Concede',
          quality: 'weak',
          text: 'Don’t worry about those concerns — our platform is market-leading and super easy to deploy! If price or timing is an issue on ' + deal.value + ', I can ask my VP for a quick 15% discount if we sign this week.',
          deltas: { empathy: -7, confidence: -9, listening: -8, valueFraming: -10 },
          chips: [
            { text: '-Premature Discount Trap', type: 'neg' },
            { text: '-Dismissed Buyer Concern', type: 'neg' },
            { text: '-Zero Discovery', type: 'neg' }
          ],
          coachNote: 'Classic trap: brushed past real operational/financial friction and surrendered margin before diagnosing root cause.',
          modelReframe: 'Never offer an unconditioned discount in Turn 1 — diagnose the economic risk first and trade value for commitment.'
        }
      ];
    } else if (turn === 2) {
      const targetStakeholder = arch.id === 'talker'
        ? 'Who specifically from Finance or Procurement holds formal veto power, and can we bring them into a 15-minute TCO review Thursday?'
        : (arch.id === 'mobilizer'
          ? 'Which exact CFO objection hits hardest in Monday’s committee, and how can we co-build a 1-page risk & payback brief together?'
          : 'Walk me through the exact financial threshold or audit proof that separates a "no" from an approved Phase-1 release.');
      options = [
        {
          id: 't2_challenger',
          label: 'Multi-Thread & Quantify Root Cause',
          quality: 'strong',
          text: 'That gives us clarity. Looking across similar ' + deal.value + ' deployments, teams that delay typically absorb hidden manual overhead and slippage within 60 days. ' + targetStakeholder,
          deltas: { empathy: 6, confidence: 8, listening: 10, valueFraming: 9 },
          chips: [
            { text: '+Multi-Thread Discovery', type: 'pos' },
            { text: '+Peer Benchmark Insight', type: 'pos' },
            { text: '+EASI Aligned', type: 'pos' }
          ],
          coachNote: 'High-discipline Turn 2: used peer proof to elevate urgency and surfaced actual buying-committee mechanics.',
          modelReframe: 'Test real buying authority and uncover the hidden economic veto before presenting final commercial terms.'
        },
        {
          id: 't2_balanced',
          label: 'Detailed Technical Walkthrough',
          quality: 'mixed',
          text: 'Understood. Let me walk through our architecture milestones, integration connectors, and security certifications line by line so you have full technical confidence before we discuss timelines.',
          deltas: { empathy: 1, confidence: 4, listening: -3, valueFraming: 4 },
          chips: [
            { text: '+Structured Proof', type: 'pos' },
            { text: 'Over-Technical / Low Discovery', type: 'warn' }
          ],
          coachNote: 'Credible detail for analytical buyers, but speaking in monologue reduces listening score and leaves decision-makers unmapped.',
          modelReframe: 'Keep technical proof concise (2 sentences) and immediately tie it back to an executive business outcome + open question.'
        },
        {
          id: 't2_trap',
          label: 'Accept Delay / Happy Ears',
          quality: 'weak',
          text: 'Totally fair — no pressure at all! I’ll send over a full PDF deck and check back in three weeks once your internal team has had a chance to socialise it.',
          deltas: { empathy: 2, confidence: -10, listening: -6, valueFraming: -8 },
          chips: [
            { text: '-Lost Deal Control', type: 'neg' },
            { text: '-Happy Ears / Passive Stall', type: 'neg' }
          ],
          coachNote: 'Surrendered control of the sales cycle — "check back in 3 weeks" is where enterprise deals quietly die.',
          modelReframe: 'Never exit discovery with an open-ended follow-up; test authority and co-author a concrete milestone.'
        }
      ];
    } else if (turn === 3) {
      // Turn 3 specifically addresses the active Outlier / Black Swan shock!
      const shock = outlier.shock;
      options = [
        {
          id: 't3_challenger',
          label: 'Absorb Shock + Trade Value (No Panic)',
          quality: 'strong',
          text: 'Thank you for putting ' + shock.shortTag + ' directly on the table — let’s tackle it transparently rather than papering over it. We will NOT cut corners on delivery or give a hollow discount; instead, let’s structure a milestone-backed Year-1 ROI guarantee (' + deal.roiHook + ') paired with written EU governance & executive SLA sign-off, in exchange for keeping our mutual evaluation schedule intact. How does that compare to absorbing the hidden risk of standing still?',
          deltas: { empathy: 8, confidence: 11, listening: 7, valueFraming: 11 },
          chips: [
            { text: '+Black Swan Composure', type: 'pos' },
            { text: '+Give-Get Value Trade', type: 'pos' },
            { text: '+Protected Margin', type: 'pos' }
          ],
          coachNote: 'Textbook executive shock response: stayed calm, protected price integrity, and converted the outlier into a structured Give-Get trade.',
          modelReframe: 'Under Black Swan pressure, validate transparently, refuse panic discounting, and propose a risk-sharing Give-Get tied to audited ROI.'
        },
        {
          id: 't3_balanced',
          label: 'Defer to Internal Escalation',
          quality: 'mixed',
          text: 'That is a serious development. Let me take ' + shock.shortTag + ' back to our Legal and Finance leadership tonight and send you a revised proposal by tomorrow afternoon with a couple of options.',
          deltas: { empathy: 4, confidence: 1, listening: 2, valueFraming: 2 },
          chips: [
            { text: '+Composed Tone', type: 'pos' },
            { text: 'Missed Live Reframe', type: 'warn' }
          ],
          coachNote: 'Safe and composed, but taking it offline without anchoring trade-off rules lets the buyer dictate terms unilaterally.',
          modelReframe: 'Before escalating internally, lock what the buyer will commit to IF you solve the shock condition.'
        },
        {
          id: 't3_trap',
          label: 'Defensive Pushback or Panic Discount',
          quality: 'weak',
          text: 'Honestly, that feels unfair this late in the cycle — our rival’s offer is clearly smoke and mirrors. Look, if I slash 20% off the ' + deal.value + ' contract right now, will you sign before Friday?',
          deltas: { empathy: -10, confidence: -8, listening: -9, valueFraming: -11 },
          chips: [
            { text: '-Defensive / Reactive', type: 'neg' },
            { text: '-Panic Margin Erosion', type: 'neg' },
            { text: '-Zero Give-Get Discipline', type: 'neg' }
          ],
          coachNote: 'High-stress breakdown: reacted emotionally to the shock and panicked into a 20% margin giveaway without securing committee alignment.',
          modelReframe: 'Never criticize a competitor defensively or slash price in panic; reframe total 3-year cost of ownership calmly.'
        }
      ];
    } else {
      // Turn 4: Executive Mutual Action Plan & Commit
      options = [
        {
          id: 't4_challenger',
          label: 'Lock Mutual Action Plan (Owners + Dates)',
          quality: 'strong',
          text: 'Let’s lock a 3-step Mutual Action Plan right now so neither team wastes cycles: 1) By tomorrow 14:00 we deliver the signed 1-page CFO TCO & SLA annex; 2) Thursday 10:00 our Solutions Architect and Finance lead join you and your CFO for 20 minutes to sign off open risks; 3) If all three criteria pass, we target commercial execution next Wednesday. What needs adjusting in those three steps to make it realistic on your end?',
          deltas: { empathy: 7, confidence: 10, listening: 9, valueFraming: 9 },
          chips: [
            { text: '+Mutual Action Plan', type: 'pos' },
            { text: '+Named Owners & Dates', type: 'pos' },
            { text: '+Collaborative Close', type: 'pos' }
          ],
          coachNote: 'Executive finish: crisp mutual commitments with dates, multi-threaded stakeholders, and an open check for buyer realism.',
          modelReframe: 'Always close with specific dates, mutual owners, and an explicit question checking what could still derail execution.'
        },
        {
          id: 't4_balanced',
          label: 'Tentative Next Meeting',
          quality: 'mixed',
          text: 'This was very productive. Let’s put a follow-up call on the calendar for next week once you’ve shared our summary with Finance, and we can review redlines then.',
          deltas: { empathy: 4, confidence: 2, listening: 3, valueFraming: 2 },
          chips: [
            { text: '+Polite Wrap-Up', type: 'pos' },
            { text: 'Weak Commitment / No Owner', type: 'warn' }
          ],
          coachNote: 'Polite ending, but left Finance off the meeting invite and missed locking verifiable exit criteria.',
          modelReframe: 'Avoid "I’ll send a summary and follow up next week" — lock the joint stakeholder session while you are still live.'
        },
        {
          id: 't4_trap',
          label: 'Hard-Close Pressure Without Consensus',
          quality: 'weak',
          text: 'Great — I’m sending the DocuSign for ' + deal.value + ' right after this call. Our quarter-end pricing expires at 17:00 tomorrow, so I really need your signature on it either way.',
          deltas: { empathy: -9, confidence: -4, listening: -10, valueFraming: -7 },
          chips: [
            { text: '-Artificial Urgency Trap', type: 'neg' },
            { text: '-Ignored Buying Committee', type: 'neg' }
          ],
          coachNote: 'Artificial quarter-end pressure destroys executive credibility — especially with ' + EASI_PROFILES[buyerColor].name + ' buyers.',
          modelReframe: 'Tie urgency to the buyer’s business cost of delay, never to your own quarter-end quota.'
        }
      ];
    }

    const seed = (session.turn * 7) + session.dealId.length + session.buyerColor.length + session.repColor.length;
    return deterministicOrder(options, seed);
  }

  /* ==========================================================================
   * 5. CUSTOM FREE-TEXT / VOICE RUBRIC EVALUATOR
   * ========================================================================== */

  function countMatches(text, patterns) {
    let hits = 0;
    for (let i = 0; i < patterns.length; i++) {
      if (patterns[i].test(text)) hits++;
    }
    return hits;
  }

  function evaluateCustomText(text, session) {
    const clean = (text || '').trim();
    const lower = clean.toLowerCase();
    const words = clean.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const buyerColor = session.buyerColor;

    const empathyHits = countMatches(lower, [
      /\b(understand|appreciate|hear you|fair point|valid|respect|acknowledge|transparent|candor)\b/,
      /\b(pressure|concern|risk|team|priority|cautious|challenge|frustrat)\b/,
      /\b(makes sense|totally fair|thank you|honest)\b/
    ]);

    const listeningHits = countMatches(lower, [
      /\?/,
      /\b(what|how|which|where|who else|walk me through|tell me|help me understand)\b/,
      /\b(criteria|metric|measure|blocker|decision|authority|stakeholder|committee|cfo|legal|procurement)\b/
    ]);

    const confidenceHits = countMatches(lower, [
      /\b(reframe|cost of inaction|status quo|benchmark|recommend|suggest|propose|commit|mutual)\b/,
      /\b(trade-off|give-get|milestone|action plan|next step|thursday|tuesday|tomorrow|schedule|date|owner)\b/,
      /\b(specifically|guarantee|executive|architect|transparently|phase|pilot|co-build)\b/
    ]);

    const valueHits = countMatches(lower, [
      /\b(roi|tco|payback|margin|savings|value|revenue|cashflow|cost|efficiency|automation|downtime|sla)\b/,
      /[£$€]\s?\d|\d+\s?%|\b(million|month|quarter|year-1|year 1|90-day|3-year|14 days)\b/,
      /\b(audit|gdpr|sovereign|compliance|eu ai|risk mitigation|recovery|impact)\b/
    ]);

    const trapDiscount = /\b(slash|drop the price|give you \d+%|discount right now|20% off|15% off|cut our price)\b/.test(lower);
    const trapDismissive = /\b(don't worry|trust me|you're wrong|just sign|expires tomorrow|no problem at all|easy to deploy)\b/.test(lower);
    const trapPassive = /\b(check back in|next month|send a deck|no rush|whenever you're ready)\b/.test(lower);

    let dEmp = (empathyHits * 3.5) - 1;
    let dConf = (confidenceHits * 3.8) - 1;
    let dList = (listeningHits * 3.8) - 1.5;
    let dVal = (valueHits * 4.0) - 1;

    const chips = [];
    if (empathyHits >= 2) chips.push({ text: '+Empathy Signal', type: 'pos' });
    if (listeningHits >= 2 && clean.indexOf('?') !== -1) chips.push({ text: '+Open Discovery Question', type: 'pos' });
    if (confidenceHits >= 2) chips.push({ text: '+Challenger Control', type: 'pos' });
    if (valueHits >= 2) chips.push({ text: '+Quantified Value Framing', type: 'pos' });

    // EASI buyer-specific calibration
    if (buyerColor === 'blue') {
      if (valueHits >= 2) {
        dVal += 3;
        chips.push({ text: '+Blue EASI Proof Match', type: 'pos' });
      } else {
        dVal -= 3;
        chips.push({ text: 'Missed Blue Proof Cue', type: 'warn' });
      }
      if (/\b(amazing|awesome|revolutionary|game-changing|trust me)\b/.test(lower)) {
        dConf -= 4;
        chips.push({ text: '-EASI Trap: Hype vs Blue', type: 'neg' });
      }
    } else if (buyerColor === 'red') {
      if (wordCount > 68 && valueHits === 0) {
        dConf -= 3;
        chips.push({ text: '-EASI Trap: Too Wordy for Red', type: 'warn' });
      } else if (confidenceHits >= 1 && valueHits >= 1) {
        dConf += 3;
        chips.push({ text: '+Red Executive Pace', type: 'pos' });
      }
    } else if (buyerColor === 'green') {
      if (empathyHits >= 1) {
        dEmp += 3;
        chips.push({ text: '+Green Safety & Trust', type: 'pos' });
      } else {
        dEmp -= 3;
        chips.push({ text: 'Missed Green Empathy Cue', type: 'warn' });
      }
    } else if (buyerColor === 'yellow') {
      if (/\b(date|owner|thursday|tomorrow|milestone|committee|cfo|plan|step)\b/.test(lower)) {
        dList += 3;
        chips.push({ text: '+Anchored Yellow to Milestones', type: 'pos' });
      } else {
        dConf -= 2;
        chips.push({ text: 'Anchor Yellow to Dates/Owners', type: 'warn' });
      }
    }

    if (trapDiscount) {
      dConf -= 8;
      dVal -= 9;
      chips.push({ text: '-Premature Discount Trap', type: 'neg' });
    }
    if (trapDismissive) {
      dEmp -= 7;
      dList -= 5;
      chips.push({ text: '-Dismissive Phrasing', type: 'neg' });
    }
    if (trapPassive) {
      dConf -= 7;
      chips.push({ text: '-Lost Cycle Control', type: 'neg' });
    }
    if (wordCount < 7) {
      dEmp -= 3;
      dConf -= 4;
      dList -= 4;
      dVal -= 5;
      chips.push({ text: '-Low Commercial Depth', type: 'neg' });
    }

    // Clamp per-turn deltas cleanly
    const clampD = function (v) { return Math.max(-12, Math.min(12, Math.round(v))); };
    const deltas = {
      empathy: clampD(dEmp),
      confidence: clampD(dConf),
      listening: clampD(dList),
      valueFraming: clampD(dVal)
    };

    const avgDelta = (deltas.empathy + deltas.confidence + deltas.listening + deltas.valueFraming) / 4;
    let quality = 'mixed';
    if (avgDelta >= 4.5) quality = 'strong';
    else if (avgDelta < 0.5) quality = 'weak';

    if (chips.length === 0) {
      chips.push({ text: 'Neutral Response — Add Proof & Question', type: 'warn' });
    }

    let coachNote;
    if (quality === 'strong') {
      coachNote = 'Strong custom response: combined commercial rigour, ' + EASI_PROFILES[buyerColor].name + ' buyer alignment, and forward momentum.';
    } else if (quality === 'mixed') {
      coachNote = 'Solid intent, but sharpen impact by quantifying £ ROI/payback and ending with a specific diagnostic or commitment question.';
    } else {
      coachNote = 'Lost commercial leverage — avoid premature discounting or vague reassurance; reframe cost of inaction with evidence.';
    }

    const deal = getDeal(session.dealId);
    const modelReframe = 'Model Challenger move: Acknowledge ' + EASI_PROFILES[buyerColor].name + ' buyer concern transparently, quantify ' + deal.roiHook + ', and lock a concrete stakeholder milestone.';

    return {
      quality: quality,
      deltas: deltas,
      chips: chips.slice(0, 4),
      coachNote: coachNote,
      modelReframe: modelReframe
    };
  }

  /* ==========================================================================
   * 6. ADAPTIVE BUYER REPLY GENERATOR
   * ========================================================================== */

  function generateBuyerReply(session, quality) {
    const nextTurn = session.turn + 1; // 2, 3, 4, or 5 (complete)
    const deal = getDeal(session.dealId);
    const arch = getArchetype(session.archetypeId);
    const buyerColor = session.buyerColor;
    const outlier = session.outlier;

    // Turn 3 ALWAYS introduces the sampled Statistical Outlier / Black Swan Shock!
    if (nextTurn === 3) {
      const shockPrompt = outlier.shock.turn3Prompt[outlier.tier] || outlier.shock.turn3Prompt.stress;
      const prefix = quality === 'strong'
        ? 'Fair point — that actually sharpens the business case. However, we just hit a major complication: '
        : (quality === 'mixed'
          ? 'I hear you, though I’m still not convinced we have internal cover. Worse, something just escalated: '
          : 'Honestly, that response makes me more hesitant, not less. On top of that: ');
      return {
        text: prefix + shockPrompt,
        tag: outlier.tier === 'blackswan' ? 'Black Swan Shock (T3)' : (outlier.tier === 'stress' ? 'Stress Tail Shock (T3)' : 'Commercial Challenge (T3)'),
        isShock: outlier.tier !== 'baseline'
      };
    }

    if (nextTurn === 2) {
      if (arch.id === 'blocker') {
        if (quality === 'strong') {
          return {
            text: 'Alright, I respect that you didn’t dodge the risk. Our real bottleneck isn’t features — it’s proving Year-1 cashflow protection and knowing who owns technical sign-off if anything slips. How do you de-risk deployment in the first 90 days?',
            tag: 'Turn 2 · Discovery',
            isShock: false
          };
        }
        return {
          text: 'Every vendor promises smooth deployment and ROI slides. My Finance team has seen three software rollouts miss payback targets this year. Why should I trust your numbers on ' + deal.value + '?',
          tag: 'Turn 2 · Skeptic Pushback',
          isShock: false
        };
      }
      if (arch.id === 'talker') {
        if (quality === 'strong') {
          return {
            text: 'You’re right — I shouldn’t just say "everyone loves it." Truthfully, our CFO and Legal Lead haven’t seen the updated payback model yet, and Procurement still has questions. What’s the cleanest way to bring them in without scaring them?',
            tag: 'Turn 2 · Authority Surfaced',
            isShock: false
          };
        }
        return {
          text: 'Haha, totally! Everyone on my immediate team is super positive — I’ll definitely mention it at our next all-hands whenever Finance frees up. Maybe send a nice slide deck in the meantime?',
          tag: 'Turn 2 · Friendly Stall',
          isShock: false
        };
      }
      // Mobilizer
      if (quality === 'strong') {
        return {
          text: 'That framing helps enormously. The toughest voice in Monday’s committee is our Finance Director — they assume delaying two quarters costs nothing. Help me quantify the exact operational drag of waiting.',
          tag: 'Turn 2 · Mobilizer Alignment',
          isShock: false
        };
      }
      return {
        text: 'I’m already on your side, remember — but generic messaging won’t survive our Finance Director. Give me sharper proof and specific stakeholder steps I can actually put my reputation behind.',
        tag: 'Turn 2 · Needs Ammunition',
        isShock: false
      };
    }

    if (nextTurn === 4) {
      if (quality === 'strong') {
        return {
          text: 'Credit where it’s due — you stayed steady under ' + outlier.shock.shortTag + ' and didn’t play discount games. If we tie milestones to ' + deal.roiHook + ' and keep governance airtight, I’m open to moving forward. Propose the exact next steps to lock this down.',
          tag: 'Turn 4 · Executive Close Window',
          isShock: false
        };
      }
      if (quality === 'mixed') {
        return {
          text: 'Okay, I appreciate the measured response, though ' + outlier.shock.shortTag + ' still creates real internal friction for me. Give me a concrete, low-risk plan with exact owners and dates if you want this moving this month.',
          tag: 'Turn 4 · Final Proof Needed',
          isShock: false
        };
      }
      return {
        text: 'Now you see why I’m tempted to freeze ' + deal.account + ' until next year. Unless you can lay out a disciplined, realistic Mutual Action Plan right now — without artificial pressure — we are pausing.',
        tag: 'Turn 4 · Deal at Risk',
        isShock: false
      };
    }

    // Post-Turn 4 Final Buyer Verdict
    const comp = session.scores.composite;
    if (comp >= 80) {
      return {
        text: 'Deal momentum secured. Send that 1-page TCO & SLA Mutual Action Plan by 14:00 — I’ll personally confirm our CFO and Legal Lead for Thursday’s 20-minute sign-off review. Well handled.',
        tag: 'Final Verdict · Deal Advanced',
        isShock: false
      };
    }
    if (comp >= 64) {
      return {
        text: 'We have a workable path forward, though Finance will still scrutinise the assumptions closely. Send over the written milestone plan and let’s test alignment with the wider committee next week.',
        tag: 'Final Verdict · Conditional Progress',
        isShock: false
      };
    }
    return {
      text: 'I don’t see enough commercial proof or committee alignment yet to put my name on ' + deal.value + ' this quarter. Let’s pause and revisit after our next budget cycle.',
      tag: 'Final Verdict · Stalled / Deferred',
      isShock: false
    };
  }

  /* ==========================================================================
   * 7. SESSION LIFECYCLE & TELEMETRY SCORING
   * ========================================================================== */

  function computeComposite(s) {
    return Math.round((s.empathy * 0.24) + (s.confidence * 0.26) + (s.listening * 0.24) + (s.valueFraming * 0.26));
  }

  function gradeFromScore(score) {
    if (score >= 90) return 'A+';
    if (score >= 82) return 'A';
    if (score >= 75) return 'B+';
    if (score >= 68) return 'B';
    if (score >= 60) return 'C+';
    if (score >= 52) return 'C';
    return 'D';
  }

  function clampScore(v) {
    return Math.max(15, Math.min(99, Math.round(v)));
  }

  function createSession(config) {
    const deal = getDeal(config.dealId);
    const arch = getArchetype(config.archetypeId);
    const outlier = config.outlier || sampleOutlier(config.distKey || 'kappa', deal.id);
    const baseScores = { empathy: 62, confidence: 62, listening: 62, valueFraming: 62 };
    baseScores.composite = computeComposite(baseScores);

    const openingText = buildOpeningMessage(deal, arch, config.buyerColor || 'blue', outlier);

    const session = {
      id: 'gym_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      createdAt: new Date().toISOString(),
      dealId: deal.id,
      repColor: config.repColor || 'yellow',
      buyerColor: config.buyerColor || 'blue',
      archetypeId: arch.id,
      distKey: outlier.distKey,
      outlier: outlier,
      turn: 1,
      maxTurns: 4,
      completed: false,
      scores: baseScores,
      lastDeltas: { empathy: 0, confidence: 0, listening: 0, valueFraming: 0, composite: 0 },
      messages: [
        {
          id: 'm_open',
          role: 'buyer',
          turn: 1,
          speaker: deal.buyerTitleByRole[arch.id],
          tag: 'Turn 1 · Opening',
          text: openingText,
          isShock: false
        }
      ],
      turnLog: []
    };

    return session;
  }

  function submitTurn(session, submission) {
    if (session.completed) return { session: session, buyerReply: null };

    const deal = getDeal(session.dealId);
    const arch = getArchetype(session.archetypeId);
    const prevScores = Object.assign({}, session.scores);
    const currentTurn = session.turn;

    // Identify last buyer prompt for FIFA Replay logging
    let lastBuyerMsg = '';
    for (let i = session.messages.length - 1; i >= 0; i--) {
      if (session.messages[i].role === 'buyer') {
        lastBuyerMsg = session.messages[i].text;
        break;
      }
    }

    let evalResult;
    let repText;
    let sourceMode;

    if (submission.type === 'card' && submission.card) {
      repText = submission.card.text;
      sourceMode = 'Tactical Card · ' + submission.card.label;
      // Apply subtle EASI & Outlier pressure modifier to card deltas
      const mult = currentTurn === 3 ? session.outlier.multiplier : 1.0;
      const scale = function (d) {
        if (d < 0) return Math.round(d * mult);
        return Math.round(d * (mult > 1.2 ? 1.08 : 1.0));
      };
      evalResult = {
        quality: submission.card.quality,
        deltas: {
          empathy: scale(submission.card.deltas.empathy),
          confidence: scale(submission.card.deltas.confidence),
          listening: scale(submission.card.deltas.listening),
          valueFraming: scale(submission.card.deltas.valueFraming)
        },
        chips: submission.card.chips.slice(),
        coachNote: submission.card.coachNote,
        modelReframe: submission.card.modelReframe
      };
    } else {
      repText = (submission.text || '').trim();
      sourceMode = submission.viaVoice ? 'Voice Dictation (Live)' : 'Custom Typed Response';
      evalResult = evaluateCustomText(repText, session);
    }

    // Update behavioral telemetry
    const nextScores = {
      empathy: clampScore(prevScores.empathy + evalResult.deltas.empathy),
      confidence: clampScore(prevScores.confidence + evalResult.deltas.confidence),
      listening: clampScore(prevScores.listening + evalResult.deltas.listening),
      valueFraming: clampScore(prevScores.valueFraming + evalResult.deltas.valueFraming)
    };
    nextScores.composite = computeComposite(nextScores);

    const actualDeltas = {
      empathy: nextScores.empathy - prevScores.empathy,
      confidence: nextScores.confidence - prevScores.confidence,
      listening: nextScores.listening - prevScores.listening,
      valueFraming: nextScores.valueFraming - prevScores.valueFraming,
      composite: nextScores.composite - prevScores.composite
    };

    session.scores = nextScores;
    session.lastDeltas = actualDeltas;

    // Append Rep Message with inline coaching
    session.messages.push({
      id: 'm_rep_' + currentTurn,
      role: 'rep',
      turn: currentTurn,
      speaker: 'You (' + EASI_PROFILES[session.repColor].name + ' Rep)',
      tag: 'Turn ' + currentTurn + ' · ' + sourceMode,
      text: repText,
      chips: evalResult.chips,
      coachNote: evalResult.coachNote
    });

    // Log turn telemetry for FIFA Replay
    session.turnLog.push({
      turn: currentTurn,
      phaseLabel: ['Opening & Reframe', 'Discovery & Authority', 'Outlier Shock Defence', 'Mutual Action Close'][currentTurn - 1],
      buyerPrompt: lastBuyerMsg,
      repResponse: repText,
      sourceMode: sourceMode,
      quality: evalResult.quality,
      deltas: actualDeltas,
      scoresAfter: Object.assign({}, nextScores),
      chips: evalResult.chips,
      coachNote: evalResult.coachNote,
      modelReframe: evalResult.modelReframe
    });

    // Generate adaptive Buyer Reply
    const reply = generateBuyerReply(session, evalResult.quality);

    // If entering Turn 3 with Stress/Black Swan, insert system shock marker
    if (currentTurn === 2 && session.outlier.tier !== 'baseline') {
      session.messages.push({
        id: 'm_sys_shock',
        role: 'system',
        turn: 3,
        isBlackSwan: session.outlier.tier === 'blackswan',
        text: '⚡ ' + session.outlier.tierLabel + ' Triggered (' + session.outlier.distLabel + ' · p' + session.outlier.percentile + '): ' + session.outlier.shock.title
      });
    }

    session.messages.push({
      id: 'm_buyer_' + (currentTurn + 1),
      role: 'buyer',
      turn: currentTurn + 1,
      speaker: deal.buyerTitleByRole[arch.id],
      tag: reply.tag,
      text: reply.text,
      isShock: reply.isShock
    });

    if (currentTurn >= session.maxTurns) {
      session.completed = true;
      session.completedAt = new Date().toISOString();
      saveCompletedSession(session);
    } else {
      session.turn = currentTurn + 1;
    }

    return {
      session: session,
      buyerReply: reply,
      turnRecord: session.turnLog[session.turnLog.length - 1]
    };
  }

  /* ==========================================================================
   * 8. FIFA-STYLE TURN-BY-TURN REPLAY & DEBRIEF BUILDER
   * ========================================================================== */

  function buildFifaDebrief(session) {
    const turns = session.turnLog || [];
    const deal = getDeal(session.dealId);
    const arch = getArchetype(session.archetypeId);
    const pairing = getEasiPairing(session.repColor, session.buyerColor);
    const finalScore = session.scores.composite;
    const grade = gradeFromScore(finalScore);

    if (turns.length === 0) {
      return null;
    }

    // Turning point: turn with largest absolute composite swing
    let turningPoint = turns[0];
    let bestMoment = turns[0];
    let weakestTurn = turns[0];

    for (let i = 0; i < turns.length; i++) {
      const t = turns[i];
      if (Math.abs(t.deltas.composite) >= Math.abs(turningPoint.deltas.composite)) {
        turningPoint = t;
      }
      if (t.deltas.composite > bestMoment.deltas.composite) {
        bestMoment = t;
      }
      if (t.deltas.composite < weakestTurn.deltas.composite) {
        weakestTurn = t;
      }
    }

    // Lowest behavioral metric for Missed EASI Cue
    const metricEntries = [
      { key: 'empathy', label: 'Empathy', val: session.scores.empathy },
      { key: 'confidence', label: 'Confidence', val: session.scores.confidence },
      { key: 'listening', label: 'Listening', val: session.scores.listening },
      { key: 'valueFraming', label: 'Value Framing', val: session.scores.valueFraming }
    ].sort(function (a, b) { return a.val - b.val; });

    const lowestMetric = metricEntries[0];

    // Recommended Next Drill preset
    let recDealId = session.dealId === 'acc_12269' ? 'acc_2899' : (session.dealId === 'acc_2899' ? 'acc_12007' : 'acc_12269');
    let recBuyerColor = session.buyerColor === 'blue' ? 'red' : 'blue';
    let recArchetypeId = lowestMetric.key === 'listening' ? 'talker' : (lowestMetric.key === 'valueFraming' ? 'blocker' : 'mobilizer');
    let recDistKey = session.distKey === 'kappa' ? 'weibull' : 'kappa';

    const recDeal = getDeal(recDealId);
    const recArch = getArchetype(recArchetypeId);

    const turningDeltaStr = (turningPoint.deltas.composite >= 0 ? '+' : '') + turningPoint.deltas.composite;
    const bestDeltaStr = (bestMoment.deltas.composite >= 0 ? '+' : '') + bestMoment.deltas.composite;

    return {
      grade: grade,
      finalScore: finalScore,
      deal: deal,
      archetype: arch,
      pairing: pairing,
      turningPoint: {
        turn: turningPoint.turn,
        title: 'Turn ' + turningPoint.turn + ' · ' + turningPoint.phaseLabel + ' (' + turningDeltaStr + ' pts)',
        body: turningPoint.deltas.composite >= 0
          ? 'Momentum shifted decisively in your favour on Turn ' + turningPoint.turn + '. ' + turningPoint.coachNote
          : 'Deal control slipped on Turn ' + turningPoint.turn + ' (' + turningDeltaStr + ' pts). ' + turningPoint.coachNote
      },
      bestMoment: {
        turn: bestMoment.turn,
        title: 'Turn ' + bestMoment.turn + ' · ' + bestMoment.phaseLabel + ' (' + bestDeltaStr + ' pts)',
        body: 'Highest behavioural lift against this ' + pairing.buyer.name + ' ' + arch.shortName + ': ' + bestMoment.coachNote
      },
      missedCue: {
        metric: lowestMetric.label,
        title: lowestMetric.label + ' (' + lowestMetric.val + '/100) · ' + pairing.rep.name + ' × ' + pairing.buyer.name + ' Watch-out',
        body: pairing.watchOut + ' Focus your next practice rep on elevating ' + lowestMetric.label + ' during Turn ' + weakestTurn.turn + '-style pressure.'
      },
      recommendedDrill: {
        title: recDeal.account + ' · ' + EASI_PROFILES[recBuyerColor].name + ' ' + recArch.shortName + ' (' + DISTRIBUTIONS[recDistKey].label + ')',
        body: 'Targets your lowest dimension (' + lowestMetric.label + ') under ' + DISTRIBUTIONS[recDistKey].label + ' tail pressure so you build repeatable Challenger reflexes.',
        preset: {
          dealId: recDealId,
          repColor: session.repColor,
          buyerColor: recBuyerColor,
          archetypeId: recArchetypeId,
          distKey: recDistKey
        }
      }
    };
  }

  /* ==========================================================================
   * 9. LOCALSTORAGE SESSION HISTORY (100% LOCAL · GDPR SAFE)
   * ========================================================================== */

  function loadSavedSessions() {
    try {
      const raw = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveCompletedSession(session) {
    try {
      if (!global.localStorage) return;
      const list = loadSavedSessions().filter(function (s) { return s.id !== session.id; });
      // Store compact snapshot (exclude dense curve array to keep localStorage tiny)
      const compactOutlier = {
        distKey: session.outlier.distKey,
        distLabel: session.outlier.distLabel,
        paramsLabel: session.outlier.paramsLabel,
        u: session.outlier.u,
        percentile: session.outlier.percentile,
        x: session.outlier.x,
        tier: session.outlier.tier,
        tierLabel: session.outlier.tierLabel,
        multiplier: session.outlier.multiplier,
        shock: session.outlier.shock,
        shockNarrative: session.outlier.shockNarrative
      };
      const snapshot = {
        id: session.id,
        createdAt: session.createdAt,
        completedAt: session.completedAt || new Date().toISOString(),
        dealId: session.dealId,
        repColor: session.repColor,
        buyerColor: session.buyerColor,
        archetypeId: session.archetypeId,
        distKey: session.distKey,
        outlier: compactOutlier,
        turn: session.turn,
        maxTurns: session.maxTurns,
        completed: true,
        scores: session.scores,
        lastDeltas: session.lastDeltas,
        turnLog: session.turnLog
      };
      list.unshift(snapshot);
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (e) {
      // Ignore storage quota / private-browsing errors gracefully
    }
  }

  function deleteSavedSession(id) {
    try {
      if (!global.localStorage) return [];
      const next = loadSavedSessions().filter(function (s) { return s.id !== id; });
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    } catch (e) {
      return [];
    }
  }

  function clearSavedSessions() {
    try {
      if (global.localStorage) global.localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // Ignore
    }
    return [];
  }

  /* ==========================================================================
   * 10. 3D GAUSSIAN OUTLIER LAB & SCIKIT-LEARN ESTIMATOR ENGINE
   *     (Implements Page 2 of Outliers Methodology: 3D Gaussian Cloud +
   *      Significant Outliers & scikit-learn Choosing the Right Estimator)
   * ========================================================================== */

  const GAUSSIAN_3D_AXES = {
    x: { key: 'x', label: 'Deal Velocity', shortLabel: 'Velocity' },
    y: { key: 'y', label: 'Stage-Prob Alignment', shortLabel: 'Stage-Prob' },
    z: { key: 'z', label: 'Value Exposure', shortLabel: 'Value' }
  };

  function randStandardNormal() {
    let u = 0;
    let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  function mapOutlierToSalesShock(x, y, z, sigmaDist, idx) {
    const ax = Math.abs(x);
    const ay = Math.abs(y);
    const az = Math.abs(z);

    let shock;
    let dealId;
    let archetypeId;
    let buyerColor;
    let dominantAxis;

    if (az >= ax && az >= ay) {
      dominantAxis = 'Value Exposure';
      if (z >= 0) {
        shock = OUTLIER_SHOCKS[0]; // Board Capex Freeze & 90-Day Break Clause
        dealId = 'acc_12269';
        archetypeId = 'blocker';
        buyerColor = 'blue';
      } else {
        shock = OUTLIER_SHOCKS[1]; // Competitor 25% Kamikaze Migration Bid
        dealId = 'acc_2899';
        archetypeId = 'blocker';
        buyerColor = 'red';
      }
    } else if (ay >= ax && ay >= az) {
      dominantAxis = 'Stage-Prob Alignment';
      if (y < 0) {
        shock = OUTLIER_SHOCKS[4]; // Executive Re-Org & Silent Consensus Collapse
        dealId = 'acc_12007';
        archetypeId = 'talker';
        buyerColor = 'yellow';
      } else {
        shock = OUTLIER_SHOCKS[3]; // Procurement EU Sovereignty & Security Veto
        dealId = 'acc_2899';
        archetypeId = 'blocker';
        buyerColor = 'blue';
      }
    } else {
      dominantAxis = 'Deal Velocity';
      if (x < 0) {
        shock = OUTLIER_SHOCKS[2]; // P1 Operational Incident & SLA Escalation
        dealId = 'acc_12269';
        archetypeId = 'mobilizer';
        buyerColor = 'green';
      } else {
        shock = OUTLIER_SHOCKS[idx % OUTLIER_SHOCKS.length];
        dealId = DEALS[idx % DEALS.length].id;
        archetypeId = 'blocker';
        buyerColor = 'blue';
      }
    }

    // Map 3D radial sigma distance (2.4σ..5.4σ) onto Kappa heavy-tail quantile u
    const mappedU = sigmaDist >= 3.25
      ? Math.min(0.992, 0.952 + ((sigmaDist - 3.25) / 2.2) * 0.038)
      : Math.min(0.946, 0.80 + ((sigmaDist - 2.3) / 1.0) * 0.14);

    const tierInfo = classifyTier(mappedU);
    const narrative = tierInfo.id === 'blackswan'
      ? shock.blackSwanNote
      : (tierInfo.id === 'stress' ? shock.stressNote : shock.baselineNote);

    return {
      shock: shock,
      shockId: shock.id,
      dealId: dealId,
      deal: getDeal(dealId),
      archetypeId: archetypeId,
      buyerColor: buyerColor,
      dominantAxis: dominantAxis,
      mappedU: +mappedU.toFixed(4),
      percentile: +(mappedU * 100).toFixed(1),
      tier: tierInfo.id,
      tierLabel: tierInfo.label,
      narrative: narrative
    };
  }

  function generateGaussian3DDataset(options) {
    const opts = options || {};
    const numPoints = Math.max(100, Math.min(500, Math.round(opts.numPoints || 280)));
    const numOutliers = Math.max(6, Math.min(36, Math.round(opts.numOutliers || 18)));
    const targetDist = Math.max(2.6, Math.min(5.0, Number(opts.outlierDist) || 3.6));

    const gaussianPoints = [];
    for (let i = 0; i < numPoints; i++) {
      // Sample 3D isotropic Gaussian N(0, I), gently clipped inside 2.35σ so outliers stand out clearly
      let gx = randStandardNormal();
      let gy = randStandardNormal();
      let gz = randStandardNormal();
      const r = Math.sqrt(gx * gx + gy * gy + gz * gz);
      if (r > 2.35) {
        const shrink = (1.65 + Math.random() * 0.62) / r;
        gx *= shrink;
        gy *= shrink;
        gz *= shrink;
      }
      const finalR = Math.sqrt(gx * gx + gy * gy + gz * gz);
      gaussianPoints.push({
        id: 'g_' + i,
        x: +gx.toFixed(3),
        y: +gy.toFixed(3),
        z: +gz.toFixed(3),
        r: +finalR.toFixed(3)
      });
    }

    const outliers = [];
    for (let j = 0; j < numOutliers; j++) {
      // Uniformly random direction on the 3D unit sphere via normalized Gaussian vector
      let dx = randStandardNormal();
      let dy = randStandardNormal();
      let dz = randStandardNormal();
      let norm = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (norm < 1e-6) {
        dx = 1; dy = 0; dz = 0; norm = 1;
      }
      dx /= norm;
      dy /= norm;
      dz /= norm;

      // Spread radial distance smoothly around targetDist while staying strictly outside 2σ shell
      const jitter = (Math.random() - 0.5) * 0.95;
      const dist = Math.max(2.45, Math.min(5.45, targetDist + jitter));
      const ox = +(dx * dist).toFixed(2);
      const oy = +(dy * dist).toFixed(2);
      const oz = +(dz * dist).toFixed(2);
      const sigmaDist = +Math.sqrt(ox * ox + oy * oy + oz * oz).toFixed(2);
      const mapped = mapOutlierToSalesShock(ox, oy, oz, sigmaDist, j);

      outliers.push({
        id: 'out_' + (j + 1),
        label: 'Outlier #' + (j + 1),
        x: ox,
        y: oy,
        z: oz,
        sigma: sigmaDist,
        shock: mapped.shock,
        shockId: mapped.shockId,
        dealId: mapped.dealId,
        dealAccount: mapped.deal.account,
        dealValue: mapped.deal.value,
        archetypeId: mapped.archetypeId,
        buyerColor: mapped.buyerColor,
        dominantAxis: mapped.dominantAxis,
        mappedU: mapped.mappedU,
        percentile: mapped.percentile,
        tier: mapped.tier,
        tierLabel: mapped.tierLabel,
        narrative: mapped.narrative
      });
    }

    // Sort outliers so Outlier #1..N stays indexed cleanly, and track max-sigma outlier index
    let maxIdx = 0;
    for (let k = 1; k < outliers.length; k++) {
      if (outliers[k].sigma > outliers[maxIdx].sigma) maxIdx = k;
    }

    return {
      axes: GAUSSIAN_3D_AXES,
      gaussianPoints: gaussianPoints,
      outliers: outliers,
      defaultSelectedIdx: maxIdx,
      stats: {
        numPoints: numPoints,
        numOutliers: numOutliers,
        targetDist: targetDist,
        maxSigma: outliers[maxIdx] ? outliers[maxIdx].sigma : targetDist
      }
    };
  }

  // 4 Helmsman ML Presets implementing scikit-learn "Choosing the Right Estimator"
  const ML_ESTIMATOR_PRESETS = {
    prob_anomaly: {
      id: 'prob_anomaly',
      label: 'Deal Win/Loss & ProbAnomaly',
      shortTag: 'Classification',
      sampleSize: '10k_100k',
      taskType: 'classification',
      isLabeled: true,
      fewFeatures: true,
      helmsmanContext: 'Scores stage-to-probability drift (e.g., CRM 80% vs Behavioural 34% on Account 12007) from anonymised deal telemetry to flag ProbAnomaly coaching drills — strictly advisory, zero HR automation.'
    },
    pipeline_forecast: {
      id: 'pipeline_forecast',
      label: 'Pipeline Forecast Regression',
      shortTag: 'Regression',
      sampleSize: '50_10k',
      taskType: 'regression',
      isLabeled: true,
      fewFeatures: true,
      helmsmanContext: 'Predicts continuous deal close-value exposure and quarterly slippage magnitude using sparse, interpretable drivers (velocity, multi-threading depth, stalled days) for CFO-ready forecast ranges.'
    },
    easi_clustering: {
      id: 'easi_clustering',
      label: 'EASI × Rep Persona Clustering',
      shortTag: 'Clustering',
      sampleSize: '50_10k',
      taskType: 'clustering',
      isLabeled: false,
      fewFeatures: true,
      helmsmanContext: 'Groups anonymised interaction patterns into behavioural coaching clusters (Red/Yellow/Green/Blue communication rhythms) to tailor Challenger roleplay prompts — never for employee ranking.'
    },
    outlier_projection: {
      id: 'outlier_projection',
      label: '3D Outlier Projection',
      shortTag: 'Dim. Reduction',
      sampleSize: '50_10k',
      taskType: 'dimred',
      isLabeled: false,
      fewFeatures: false,
      helmsmanContext: 'Projects high-dimensional deal signals (18+ CRM, email cadence, and risk features) down into the 3D Gaussian space (Velocity × Stage-Prob × Value Exposure) so 3σ+ Black Swan outliers jump off the canvas.'
    }
  };

  function resolveSklearnEstimator(params) {
    const p = params || {};
    const sampleSize = p.sampleSize || '10k_100k'; // 'lt50' | '50_10k' | '10k_100k' | 'gt100k'
    const taskType = p.taskType || 'classification'; // 'classification' | 'regression' | 'clustering' | 'dimred'
    const isLabeled = p.isLabeled !== false;
    const fewFeatures = !!p.fewFeatures;
    const presetKey = p.presetKey || null;

    const preset = presetKey && ML_ESTIMATOR_PRESETS[presetKey] ? ML_ESTIMATOR_PRESETS[presetKey] : null;

    // Branch 0: < 50 samples -> Get More Data (exact scikit-learn top gate)
    if (sampleSize === 'lt50') {
      return {
        quadrant: 'data_gate',
        quadrantLabel: 'Data Sufficiency Gate',
        pathSteps: ['START', '<50 samples', 'Get More Data'],
        pathText: 'START → <50 samples → Get More Data',
        primary: 'Collect More Samples (≥50)',
        fallback: 'Domain Priors / Rule-Based Challenger Heuristics',
        sklearnModule: 'Pre-ML Data Collection & Synthetic Bootstrapping',
        complexityBadge: 'Insufficient N (<50)',
        helmsmanUse: 'With fewer than 50 anonymised deals, statistical ML risks overfitting noise. Helmsman Vision combines deterministic Challenger/EASI coaching rules with Kappa heavy-tail simulation drills until ≥50 historical records accumulate.'
      };
    }

    const isOver100k = sampleSize === 'gt100k';
    const isUnder10k = sampleSize === '50_10k';

    // Branch 1: Classification (or Predict Category -> Unlabeled redirect to Clustering)
    if (taskType === 'classification') {
      if (!isLabeled) {
        if (isUnder10k) {
          return {
            quadrant: 'clustering',
            quadrantLabel: 'Clustering (Unlabeled Category)',
            pathSteps: ['START', '>50 samples', 'Predict Category', 'Unlabeled', 'Clustering', '<10K', fewFeatures ? 'Known Categories' : 'Unknown Categories', fewFeatures ? 'KMeans' : 'MeanShift / VBGMM'],
            pathText: 'START → >50 samples → Predict Category → Unlabeled → Clustering → <10K → ' + (fewFeatures ? 'KMeans' : 'MeanShift / VBGMM'),
            primary: fewFeatures ? 'KMeans' : 'MeanShift / VBGMM',
            fallback: fewFeatures ? 'Spectral Clustering / GMM' : 'Gaussian Mixture Model (GMM)',
            sklearnModule: fewFeatures ? 'sklearn.cluster.KMeans' : 'sklearn.cluster.MeanShift / BayesianGaussianMixture',
            complexityBadge: 'Unsupervised · <10K',
            helmsmanUse: 'Because outcome labels are absent, the scikit-learn flowchart routes category discovery into Clustering — letting Helmsman segment anonymised buyer behaviours and deal risk archetypes before supervision is available.'
          };
        }
        return {
          quadrant: 'clustering',
          quadrantLabel: 'Clustering (Unlabeled Category)',
          pathSteps: ['START', '>50 samples', 'Predict Category', 'Unlabeled', 'Clustering', '≥10K', 'MiniBatch KMeans'],
          pathText: 'START → >50 samples → Predict Category → Unlabeled → Clustering → ≥10K → MiniBatch KMeans',
          primary: 'MiniBatch KMeans',
          fallback: 'BIRCH / Streaming GMM',
          sklearnModule: 'sklearn.cluster.MiniBatchKMeans',
          complexityBadge: 'Unsupervised · ≥10K',
          helmsmanUse: 'Scales unsupervised deal & buyer archetype discovery across large anonymised enterprise datasets without waiting for closed-won/closed-lost labels.'
        };
      }

      if (isOver100k) {
        return {
          quadrant: 'classification',
          quadrantLabel: 'Classification (Large Scale)',
          pathSteps: ['START', '>50 samples', 'Predict Category', 'Labeled', '≥100K', 'SGD Classifier', 'Kernel Approximation'],
          pathText: 'START → >50 samples → Predict Category → Labeled → ≥100K → SGD Classifier → Kernel Approximation',
          primary: 'SGD Classifier',
          fallback: 'Kernel Approximation (Nystroem / RBFSampler) + Linear Model',
          sklearnModule: 'sklearn.linear_model.SGDClassifier',
          complexityBadge: 'Supervised · ≥100K',
          helmsmanUse: preset ? preset.helmsmanContext : 'Handles 100K+ anonymised historical pipeline events in streaming mini-batches to flag ProbAnomaly drift and stage slippage with low latency.'
        };
      }

      // Labeled Classification < 100K
      return {
        quadrant: 'classification',
        quadrantLabel: 'Classification',
        pathSteps: ['START', '>50 samples', 'Predict Category', 'Labeled', '<100K', 'Linear SVC', fewFeatures ? 'KNeighbors / SVC' : 'Naive Bayes (Text) / SVC', 'Ensemble Classifiers'],
        pathText: 'START → >50 samples → Predict Category → Labeled → <100K → Linear SVC → Ensemble Classifiers',
        primary: 'Linear SVC',
        fallback: fewFeatures ? 'KNeighborsClassifier → SVC / Ensemble Classifiers (RandomForest, HistGradientBoosting)' : 'Naive Bayes (Text/Call Notes) → SVC → Ensemble Classifiers',
        sklearnModule: 'sklearn.svm.LinearSVC → sklearn.ensemble.HistGradientBoostingClassifier',
        complexityBadge: 'Supervised · <100K',
        helmsmanUse: preset ? preset.helmsmanContext : 'Fast linear decision boundaries separate healthy enterprise deals from ProbAnomaly outliers, escalating to calibrated Ensemble Classifiers when non-linear stage-risk interactions matter.'
      };
    }

    // Branch 2: Regression (Predict Quantity)
    if (taskType === 'regression') {
      if (isOver100k) {
        return {
          quadrant: 'regression',
          quadrantLabel: 'Regression (Large Scale)',
          pathSteps: ['START', '>50 samples', 'Predict Quantity', '≥100K', 'SGD Regressor'],
          pathText: 'START → >50 samples → Predict Quantity → ≥100K → SGD Regressor',
          primary: 'SGD Regressor',
          fallback: 'HistGradientBoostingRegressor',
          sklearnModule: 'sklearn.linear_model.SGDRegressor',
          complexityBadge: 'Continuous · ≥100K',
          helmsmanUse: preset ? preset.helmsmanContext : 'Computes scalable rolling revenue & close-date slippage forecasts across enterprise-wide anonymised CRM telemetry.'
        };
      }

      if (fewFeatures) {
        return {
          quadrant: 'regression',
          quadrantLabel: 'Sparse Regression',
          pathSteps: ['START', '>50 samples', 'Predict Quantity', '<100K', 'Few Features Important', 'Lasso / ElasticNet'],
          pathText: 'START → >50 samples → Predict Quantity → <100K → Few Features Important → Lasso / ElasticNet',
          primary: 'Lasso / ElasticNet',
          fallback: 'RidgeRegression → Ensemble Regressors (GradientBoosting)',
          sklearnModule: 'sklearn.linear_model.ElasticNet',
          complexityBadge: 'Sparse Continuous · <100K',
          helmsmanUse: preset ? preset.helmsmanContext : 'Automatically zeros out noisy CRM fields and isolates the 3–5 high-signal drivers (Deal Velocity, Stage-Prob drift, Executive multi-threading) for transparent CFO forecast briefs.'
        };
      }

      return {
        quadrant: 'regression',
        quadrantLabel: 'Dense Regression',
        pathSteps: ['START', '>50 samples', 'Predict Quantity', '<100K', 'All Features Matter', 'RidgeRegression / SVR(linear)', 'SVR(rbf) / Ensemble Regressors'],
        pathText: 'START → >50 samples → Predict Quantity → <100K → RidgeRegression / SVR(linear) → Ensemble Regressors',
        primary: 'RidgeRegression / SVR (kernel="linear")',
        fallback: 'SVR (kernel="rbf") → Ensemble Regressors (RandomForest / GradientBoosting)',
        sklearnModule: 'sklearn.linear_model.Ridge → sklearn.ensemble.GradientBoostingRegressor',
        complexityBadge: 'Dense Continuous · <100K',
        helmsmanUse: preset ? preset.helmsmanContext : 'Combines many correlated pipeline, procurement, and support-ticket signals with L2 regularization to stabilise quarterly commit forecasts without overfitting.'
      };
    }

    // Branch 3: Clustering
    if (taskType === 'clustering') {
      if (!isUnder10k) {
        return {
          quadrant: 'clustering',
          quadrantLabel: 'Clustering (≥10K)',
          pathSteps: ['START', '>50 samples', 'Discover Structure', 'Unlabeled', '≥10K', 'MiniBatch KMeans'],
          pathText: 'START → >50 samples → Discover Structure → ≥10K → MiniBatch KMeans',
          primary: 'MiniBatch KMeans',
          fallback: 'BIRCH / Approximate Spectral Clustering',
          sklearnModule: 'sklearn.cluster.MiniBatchKMeans',
          complexityBadge: 'Unsupervised · ≥10K',
          helmsmanUse: preset ? preset.helmsmanContext : 'Clusters large volumes of anonymised interaction telemetry into coaching cohorts and outlier pockets in constant memory.'
        };
      }

      if (fewFeatures) {
        return {
          quadrant: 'clustering',
          quadrantLabel: 'Clustering (<10K · Known K)',
          pathSteps: ['START', '>50 samples', 'Discover Structure', 'Unlabeled', '<10K', 'Compact / Known Clusters', 'KMeans', 'Spectral Clustering / GMM'],
          pathText: 'START → >50 samples → Discover Structure → <10K → Known Clusters → KMeans → Spectral / GMM',
          primary: 'KMeans',
          fallback: 'Spectral Clustering → Gaussian Mixture Model (GMM)',
          sklearnModule: 'sklearn.cluster.KMeans → sklearn.mixture.GaussianMixture',
          complexityBadge: 'Unsupervised · <10K',
          helmsmanUse: preset ? preset.helmsmanContext : 'Partitions anonymised deal & buyer dynamics into clean, interpretable behavioural clusters (aligned with EASI 4-color archetypes) for targeted roleplay recommendations.'
        };
      }

      return {
        quadrant: 'clustering',
        quadrantLabel: 'Clustering (<10K · Unknown K)',
        pathSteps: ['START', '>50 samples', 'Discover Structure', 'Unlabeled', '<10K', 'Unknown Clusters', 'MeanShift / VBGMM'],
        pathText: 'START → >50 samples → Discover Structure → <10K → Unknown Clusters → MeanShift / VBGMM',
        primary: 'MeanShift / VBGMM',
        fallback: 'Gaussian Mixture Model (GMM) / DBSCAN',
        sklearnModule: 'sklearn.mixture.BayesianGaussianMixture',
        complexityBadge: 'Density / Bayesian · <10K',
        helmsmanUse: preset ? preset.helmsmanContext : 'Infers the natural number of hidden risk regimes automatically — isolating irregular outlier clusters outside the core 3D Gaussian deal distribution.'
      };
    }

    // Branch 4: Dimensionality Reduction ("Just Looking" / 3D Projection)
    if (isUnder10k) {
      return {
        quadrant: 'dimred',
        quadrantLabel: 'Dimensionality Reduction',
        pathSteps: ['START', '>50 samples', 'Just Looking (Structure)', 'Dimensionality Reduction', 'Randomised PCA', '<10K', 'Isomap / Spectral Embedding', 'LLE'],
        pathText: 'START → >50 samples → Just Looking → Dimensionality Reduction → Randomised PCA → Isomap / Spectral Embedding → LLE',
        primary: 'Randomised PCA',
        fallback: 'Isomap / Spectral Embedding → Locally Linear Embedding (LLE)',
        sklearnModule: 'sklearn.decomposition.PCA(svd_solver="randomized")',
        complexityBadge: 'Projection · <10K',
        helmsmanUse: preset ? preset.helmsmanContext : 'Compresses multi-metric pipeline risk vectors into orthogonal 3D axes (Deal Velocity, Stage-Prob Alignment, Value Exposure) so executives visually spot 3σ+ anomalies at a glance.'
      };
    }

    return {
      quadrant: 'dimred',
      quadrantLabel: 'Dimensionality Reduction (≥10K)',
      pathSteps: ['START', '>50 samples', 'Just Looking (Structure)', 'Dimensionality Reduction', 'Randomised PCA', '≥10K', 'Kernel Approximation'],
      pathText: 'START → >50 samples → Just Looking → Dimensionality Reduction → Randomised PCA → ≥10K → Kernel Approximation',
      primary: 'Randomised PCA',
      fallback: 'Kernel Approximation (Nystroem) / TruncatedSVD',
      sklearnModule: 'sklearn.decomposition.PCA(svd_solver="randomised") → sklearn.kernel_approximation',
      complexityBadge: 'Projection · ≥10K',
      helmsmanUse: preset ? preset.helmsmanContext : 'Projects 10K+ anonymised pipeline records rapidly into 3D Gaussian coordinates while preserving radial outlier geometry for real-time portfolio stress testing.'
    };
  }

  /* ==========================================================================
   * EXPORT PUBLIC API
   * ========================================================================== */

  const api = {
    DISTRIBUTIONS: DISTRIBUTIONS,
    OUTLIER_SHOCKS: OUTLIER_SHOCKS,
    EASI_PROFILES: EASI_PROFILES,
    DEALS: DEALS,
    ARCHETYPES: ARCHETYPES,
    GAUSSIAN_3D_AXES: GAUSSIAN_3D_AXES,
    ML_ESTIMATOR_PRESETS: ML_ESTIMATOR_PRESETS,
    generateDensityCurve: generateDensityCurve,
    sampleOutlier: sampleOutlier,
    generateGaussian3DDataset: generateGaussian3DDataset,
    resolveSklearnEstimator: resolveSklearnEstimator,
    getEasiPairing: getEasiPairing,
    getDeal: getDeal,
    getArchetype: getArchetype,
    getTacticalOptions: getTacticalOptions,
    evaluateCustomText: evaluateCustomText,
    createSession: createSession,
    submitTurn: submitTurn,
    buildFifaDebrief: buildFifaDebrief,
    gradeFromScore: gradeFromScore,
    loadSavedSessions: loadSavedSessions,
    saveCompletedSession: saveCompletedSession,
    deleteSavedSession: deleteSavedSession,
    clearSavedSessions: clearSavedSessions
  };

  global.HelmsmanGymEngine = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
