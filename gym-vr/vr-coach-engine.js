/* ============================================================================
 * Helmsman Vision — vr-coach-engine.js
 * Complete Client-Side Adaptive Coaching Engine:
 *   - EASI 4-Color Behavioral Profiles & Opposite-Pole Flex Matrix
 *   - Challenger Sale Personas (Blocker / Talker / Mobilizer)
 *   - Statistical Outlier Distributions (Normal / Lognormal / Weibull / Kappa)
 *   - 4-Turn Adaptive Boardroom Roleplay & Live Curveball Shock Injection
 *   - "What Would Top Performer ABC Do Here?" 3-Master Coach Generator
 *   - FIFA 0-99 Ultimate Seller Card + 6 Targeted Skill Games
 *   - Manager Stress-Test Index Calculator + Shareable #stress= URL Codec
 *   - 100% On-Device CRM CSV Row Anonymizer & Case Replicator
 * ============================================================================ */
(function (global) {
  "use strict";

  var EASI_PROFILES = {
    red: {
      id: "red",
      name: "Red",
      role: "Driver",
      opposite: "green",
      cue: "Decisive, ROI-obsessed, impatient with fluff. Lead with bottom-line impact and crisp trade-offs.",
      buyerVoice: "Cut to the commercial bottom line. I have twelve minutes before my board sync."
    },
    yellow: {
      id: "yellow",
      name: "Yellow",
      role: "Enthusiast",
      opposite: "blue",
      cue: "Visionary, momentum-driven, relationship-oriented. Anchor big strategic upside to concrete next steps.",
      buyerVoice: "I love the strategic vision, yet I need a story my executive committee will actually champion."
    },
    green: {
      id: "green",
      name: "Green",
      role: "Collaborator",
      opposite: "red",
      cue: "Consensus-seeking, risk-averse to team disruption. De-risk rollout, change management, and stakeholder harmony.",
      buyerVoice: "Our operations teams are stretched thin—how do we guarantee this won't destabilize Q3 delivery?"
    },
    blue: {
      id: "blue",
      name: "Blue",
      role: "Analyst",
      opposite: "yellow",
      cue: "Evidence-driven, skeptical of unverified claims. Bring audited benchmarks, downside math, and SLA governance.",
      buyerVoice: "Your ROI deck assumes linear adoption. Show me the audited downside model and SLA penalties."
    }
  };

  var CHALLENGER_ARCHETYPES = {
    blocker: {
      id: "blocker",
      label: "Blocker",
      description: "Actively protects status quo, demands steep concessions or stalls procurement sign-off.",
      tensionBias: 10
    },
    talker: {
      id: "talker",
      label: "Talker",
      description: "Friendly and conversational, yet lacks internal political clout and drifts away from concrete commitments.",
      tensionBias: 2
    },
    mobilizer: {
      id: "mobilizer",
      label: "Mobilizer",
      description: "High-leverage internal champion who challenges you hard because they must defend the business case to the CFO.",
      tensionBias: 4
    }
  };

  var OUTLIER_DISTRIBUTIONS = {
    normal: {
      id: "normal",
      name: "Normal",
      label: "Normal Baseline",
      tailRisk: "Low-Moderate",
      stressWeight: 6,
      description: "Symmetric forecast variance; predictable negotiation friction without extreme tail shocks."
    },
    lognormal: {
      id: "lognormal",
      name: "Lognormal",
      label: "Lognormal Skew",
      tailRisk: "Elevated",
      stressWeight: 12,
      description: "Right-skewed cycle slippage where hidden procurement and legal approvals stretch timelines."
    },
    weibull: {
      id: "weibull",
      name: "Weibull",
      label: "Weibull Hazard",
      tailRisk: "High Late-Stage",
      stressWeight: 18,
      description: "Increasing late-stage failure hazard—deals look healthy until a sudden CFO audit or SLA veto hits."
    },
    kappa: {
      id: "kappa",
      name: "Kappa",
      label: "Kappa Fat-Tail",
      tailRisk: "Extreme Black Swan",
      stressWeight: 24,
      description: "Heavy fat-tail outlier regime modelling compounded Black Swan disruptions (outages, sponsor exits, 30% lowballs)."
    }
  };

  var CURVEBALL_LIBRARY = {
    capex_freeze: {
      id: "capex_freeze",
      label: "Sudden 15% Capex Freeze",
      trustDelta: -10,
      tensionDelta: 18,
      prompt: "Hold everything—Group Finance just circulated an emergency 15% capex freeze across all Q4 initiatives. Unless we restructure this into self-funding opex or prove 90-day payback, this deal is parked until next fiscal year."
    },
    p1_outage: {
      id: "p1_outage",
      label: "P1 Support Outage #4812",
      trustDelta: -14,
      tensionDelta: 22,
      prompt: "Before we talk contract terms, our VP of Operations just escalated P1 Incident #4812 from your sandbox pilot—two hours of stalled telemetry right before our steering review. Why should I put my credibility behind this?"
    },
    sponsor_leaves: {
      id: "sponsor_leaves",
      label: "Executive Sponsor Leaves",
      trustDelta: -12,
      tensionDelta: 16,
      prompt: "Our SVP who championed this evaluation just announced their departure effective Friday. I'm stepping in cold, and frankly I see no urgency to inherit a £2M commitment I didn't originate."
    },
    competitor_lowball: {
      id: "competitor_lowball",
      label: "30% Competitor Lowball",
      trustDelta: -8,
      tensionDelta: 18,
      prompt: "Your main competitor just landed on my desk with a written offer 30% below your ACV plus free migration services. Match that discount today or Procurement closes the RFP in their favor."
    },
    procurement_break: {
      id: "procurement_break",
      label: "Procurement Break-Clause",
      trustDelta: -9,
      tensionDelta: 15,
      prompt: "Legal and Procurement are insisting on a unilateral 60-day termination-for-convenience break clause and zero minimum volume commitment. Without it, we don't sign."
    }
  };

  /* --------------------------------------------------------------------------
   * 6 Pre-Loaded Anonymized Enterprise CRM Cases (Zero Real PII)
   * -------------------------------------------------------------------------- */
  var CRM_CASES = [
    {
      id: "case-nordic-industrial-a",
      title: "Nordic Industrial Enterprise A",
      dealBand: "£1.5M–£2.0M",
      signal: "ProbAnomaly (80% Forecast vs Low Velocity)",
      stage: "Solution Proposed",
      buyerEasi: "blue",
      challenger: "blocker",
      distribution: "weibull",
      hostility: 7,
      discountPressure: 20,
      competitorLowball: 15,
      timerSeconds: 0,
      curveballId: "capex_freeze",
      summary: "High forecast confidence masks a silent Blue CFO Blocker demanding audited TCO math before releasing capex.",
      openingLine: "Your champion marked this 80% likely to close this month, yet I haven't seen a single audited sensitivity model showing how this pays back inside 12 months. Why shouldn't we push this to Q2?"
    },
    {
      id: "case-northern-logistics-b",
      title: "Northern Logistics Group B",
      dealBand: "£2.0M–£2.5M",
      signal: "Negotiate-to-Win + P1 Bug #4812",
      stage: "Negotiate to Win",
      buyerEasi: "red",
      challenger: "blocker",
      distribution: "kappa",
      hostility: 8,
      discountPressure: 25,
      competitorLowball: 20,
      timerSeconds: 60,
      curveballId: "p1_outage",
      summary: "Late-stage flagship renewal/expansion rattled by a P1 production incident and aggressive executive margin squeeze.",
      openingLine: "We were 48 hours from redline sign-off when P1 Ticket #4812 stalled our dispatch visibility. Give me a straight executive accountability plan and a 25% commercial credit, or we pause procurement."
    },
    {
      id: "case-dach-manufacturing-c",
      title: "DACH Manufacturing C",
      dealBand: "£2.0M–£2.5M",
      signal: "Stalled 28d · Champion Silent",
      stage: "Discovery",
      buyerEasi: "green",
      challenger: "talker",
      distribution: "lognormal",
      hostility: 5,
      discountPressure: 10,
      competitorLowball: 10,
      timerSeconds: 0,
      curveballId: "sponsor_leaves",
      summary: "Friendly plant director stalled for 28 days due to cross-functional consensus paralysis and fear of rollout friction.",
      openingLine: "We really enjoyed the earlier workshops, truly—but our works council and IT operations team feel we already have too many change programs running this quarter. Maybe we revisit in six months?"
    },
    {
      id: "case-benelux-maritime-d",
      title: "Benelux Maritime D",
      dealBand: "£1.2M–£1.6M",
      signal: "Closed-Lost Autopsy Replay (30% Lowball)",
      stage: "Negotiate to Win",
      buyerEasi: "red",
      challenger: "talker",
      distribution: "kappa",
      hostility: 8,
      discountPressure: 30,
      competitorLowball: 30,
      timerSeconds: 60,
      curveballId: "competitor_lowball",
      summary: "Replay of a real closed-lost pattern where an incumbent competitor dropped price 30% in the final 72 hours.",
      openingLine: "I'll be blunt: the incumbent just offered a 30% fee cut to stay put. Your team talks about 'strategic insight,' but my CFO only sees a £420k spread on paper. Convince me not to sign their renewal."
    },
    {
      id: "case-uk-finserv-e",
      title: "UK FinServ Infrastructure E",
      dealBand: "£1.8M–£2.2M",
      signal: "Renewal Defence · CFO Audit & Break-Clause",
      stage: "Renewal Defence",
      buyerEasi: "blue",
      challenger: "mobilizer",
      distribution: "weibull",
      hostility: 6,
      discountPressure: 15,
      competitorLowball: 15,
      timerSeconds: 90,
      curveballId: "procurement_break",
      summary: "Analytical Mobilizer wants to renew and expand, but Procurement is forcing a 60-day break-clause under audit pressure.",
      openingLine: "I want to defend this multi-year renewal in front of our Risk Committee, but Procurement inserted a 60-day break clause and questioned our realised utilization. Arm me with concrete proof or we shrink scope."
    },
    {
      id: "case-nordic-energy-f",
      title: "Nordic Energy Grid F",
      dealBand: "£2.5M–£3.0M",
      signal: "Multi-Thread Expansion · Sponsor Departure",
      stage: "Solution Proposed",
      buyerEasi: "yellow",
      challenger: "mobilizer",
      distribution: "lognormal",
      hostility: 6,
      discountPressure: 15,
      competitorLowball: 20,
      timerSeconds: 60,
      curveballId: "sponsor_leaves",
      summary: "Strategic transformation deal faces executive sponsor transition; requires rapid re-anchoring to board-level KPIs.",
      openingLine: "Our outgoing SVP loved your roadmap, and I like the energy—but the new Executive Committee wants hard milestones and visible 90-day wins before approving £2.5M+. How do we frame this so it survives Monday's board?"
    }
  ];

  /* --------------------------------------------------------------------------
   * 6 FIFA-Inspired Targeted Skill Games
   * -------------------------------------------------------------------------- */
  var FIFA_SKILL_GAMES = [
    {
      id: "sg-discovery",
      skillCode: "DIS",
      title: "Discovery Depth",
      difficulty: 3,
      targetScore: 78,
      description: "Uncover hidden Cost of Inaction with a guarded Blue/Blocker CFO before pitching a single product feature.",
      config: {
        title: "FIFA Drill · Discovery Depth (DIS)",
        dealBand: "£1.5M–£2.0M",
        stage: "Discovery",
        buyerEasi: "blue",
        challenger: "blocker",
        distribution: "lognormal",
        hostility: 6,
        discountPressure: 10,
        competitorLowball: 10,
        timerSeconds: 0,
        curveballId: "capex_freeze",
        focusSkill: "DIS",
        openingLine: "We already have two analytics dashboards and a CRM. Before I give your team another 30 minutes, tell me what exact blind spot you think we're missing—and why it costs us real EBITDA."
      }
    },
    {
      id: "sg-price",
      skillCode: "PRC",
      title: "Price & Margin Defence",
      difficulty: 4,
      targetScore: 80,
      description: "Protect ACV and trade value-for-value when a Red Driver demands a 25% discount against a lowball bid.",
      config: {
        title: "FIFA Drill · Price & Margin Defence (PRC)",
        dealBand: "£2.0M–£2.5M",
        stage: "Negotiate to Win",
        buyerEasi: "red",
        challenger: "blocker",
        distribution: "weibull",
        hostility: 8,
        discountPressure: 25,
        competitorLowball: 25,
        timerSeconds: 60,
        curveballId: "competitor_lowball",
        focusSkill: "PRC",
        openingLine: "Cut 25% off the annual licence fee and waive implementation, and I'll sign by 5 PM. Otherwise Procurement has a cheaper vendor ready to go."
      }
    },
    {
      id: "sg-challenger",
      skillCode: "CHL",
      title: "Challenger Reframe",
      difficulty: 3,
      targetScore: 78,
      description: "Disrupt polite status-quo inertia with a commercial teaching insight that creates constructive tension.",
      config: {
        title: "FIFA Drill · Challenger Reframe (CHL)",
        dealBand: "£1.2M–£1.6M",
        stage: "Solution Proposed",
        buyerEasi: "green",
        challenger: "talker",
        distribution: "normal",
        hostility: 5,
        discountPressure: 10,
        competitorLowball: 15,
        timerSeconds: 0,
        curveballId: "procurement_break",
        focusSkill: "CHL",
        openingLine: "Honestly, our current process is working fine—forecast accuracy is around 70% and nobody on the board is complaining. Why should we rock the boat right now?"
      }
    },
    {
      id: "sg-blackswan",
      skillCode: "SHK",
      title: "Black Swan Recovery",
      difficulty: 5,
      targetScore: 82,
      description: "Stabilise executive trust under a Kappa fat-tail shock: live P1 Outage #4812 plus a 60-second response clock.",
      config: {
        title: "FIFA Drill · Black Swan Recovery (SHK)",
        dealBand: "£2.0M–£2.5M",
        stage: "Negotiate to Win",
        buyerEasi: "red",
        challenger: "blocker",
        distribution: "kappa",
        hostility: 9,
        discountPressure: 20,
        competitorLowball: 15,
        timerSeconds: 60,
        curveballId: "p1_outage",
        autoShockOnStart: true,
        focusSkill: "SHK",
        openingLine: "Your platform just threw a P1 Outage (#4812) during our live executive pilot while our CFO is asking why we shouldn't freeze capex. You have 60 seconds—what happens next?"
      }
    },
    {
      id: "sg-easi-flex",
      skillCode: "EAS",
      title: "EASI Opposite-Pole Flex",
      difficulty: 4,
      targetScore: 78,
      description: "Intentionally flex across your opposite behavioural quadrant—calm precision for Blue, or decisive clarity for Red.",
      config: {
        title: "FIFA Drill · EASI Opposite-Pole Flex (EAS)",
        dealBand: "£1.8M–£2.2M",
        stage: "Solution Proposed",
        buyerEasi: "blue",
        challenger: "mobilizer",
        distribution: "weibull",
        hostility: 6,
        discountPressure: 15,
        competitorLowball: 10,
        timerSeconds: 90,
        curveballId: "capex_freeze",
        focusSkill: "EAS",
        openingLine: "I appreciate enthusiasm, but your last presenter talked in broad slogans. Walk me step-by-step through governance, audit trail compliance, and downside variance without skipping a single assumption."
      }
    },
    {
      id: "sg-exec-close",
      skillCode: "CLS",
      title: "Executive Close",
      difficulty: 4,
      targetScore: 82,
      description: "Convert executive alignment into a signed Mutual Action Plan, board sign-off date, and zero break-clause leakage.",
      config: {
        title: "FIFA Drill · Executive Close (CLS)",
        dealBand: "£2.5M–£3.0M",
        stage: "Negotiate to Win",
        buyerEasi: "yellow",
        challenger: "mobilizer",
        distribution: "weibull",
        hostility: 6,
        discountPressure: 20,
        competitorLowball: 15,
        timerSeconds: 60,
        curveballId: "procurement_break",
        focusSkill: "CLS",
        openingLine: "Look, we love where this is headed and want to get it done this quarter—let's just send the contract over to Legal and 'see how fast they turn it around,' okay?"
      }
    }
  ];

  var SKILL_KEYS = ["DIS", "PRC", "CHL", "SHK", "EAS", "CLS"];
  var SKILL_LABELS = {
    DIS: "Discovery Depth",
    PRC: "Price Defence",
    CHL: "Challenger Reframe",
    SHK: "Black Swan Recovery",
    EAS: "EASI Flex",
    CLS: "Executive Close"
  };

  /* --------------------------------------------------------------------------
   * Helpers
   * -------------------------------------------------------------------------- */
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function computeFriction(repEasi, buyerEasi) {
    if (repEasi === buyerEasi) {
      return { level: "Low", label: "Rep " + cap(repEasi) + " vs Buyer " + cap(buyerEasi) + " · Natural Rapport" };
    }
    var repP = EASI_PROFILES[repEasi] || EASI_PROFILES.yellow;
    if (repP.opposite === buyerEasi) {
      return { level: "High", label: "Rep " + cap(repEasi) + " vs Buyer " + cap(buyerEasi) + " · Opposite-Pole Friction" };
    }
    return { level: "Moderate", label: "Rep " + cap(repEasi) + " vs Buyer " + cap(buyerEasi) + " · Moderate Pace Gap" };
  }

  function cap(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
  }

  /* --------------------------------------------------------------------------
   * Manager Stress-Test Index Calculator (0-100) + URL Hash Codec
   * -------------------------------------------------------------------------- */
  function computeStressIndex(params) {
    var hostility = clamp(Number(params.hostility || 5), 1, 10);
    var discount = clamp(Number(params.discountPressure || 0), 0, 40);
    var lowball = clamp(Number(params.competitorLowball || 0), 0, 40);
    var timer = Number(params.timerSeconds || 0);
    var dist = OUTLIER_DISTRIBUTIONS[params.distribution] || OUTLIER_DISTRIBUTIONS.weibull;
    var arch = CHALLENGER_ARCHETYPES[params.challenger] || CHALLENGER_ARCHETYPES.blocker;

    var hostilityPts = Math.round((hostility / 10) * 32);
    var commercialPts = Math.round(((discount + lowball) / 80) * 28);
    var timePts = timer === 30 ? 18 : (timer === 60 ? 12 : (timer === 90 ? 6 : 0));
    var tailPts = Math.round((dist.stressWeight / 24) * 16) + (arch.id === "blocker" ? 6 : 2);

    var total = clamp(hostilityPts + commercialPts + timePts + tailPts, 10, 100);
    var tier = "Standard";
    var tierClass = "tier-standard";
    if (total >= 82) {
      tier = "Extreme Black Swan";
      tierClass = "tier-extreme";
    } else if (total >= 65) {
      tier = "High-Pressure";
      tierClass = "tier-high";
    } else if (total >= 45) {
      tier = "Elevated";
      tierClass = "tier-elevated";
    }

    return {
      score: total,
      tier: tier,
      tierClass: tierClass,
      breakdown: [
        { label: "Buyer Hostility", pct: Math.round((hostilityPts / 32) * 100) },
        { label: "Commercial Squeeze", pct: Math.round((commercialPts / 28) * 100) },
        { label: "Clock Pressure", pct: Math.round((timePts / 18) * 100) },
        { label: "Outlier Tail Risk", pct: Math.round((tailPts / 22) * 100) }
      ]
    };
  }

  function encodeStressConfig(cfg) {
    var payload = {
      t: String(cfg.title || "Custom Stress-Test").slice(0, 72),
      s: String(cfg.stage || "Negotiate to Win"),
      e: EASI_PROFILES[cfg.buyerEasi] ? cfg.buyerEasi : "blue",
      c: CHALLENGER_ARCHETYPES[cfg.challenger] ? cfg.challenger : "blocker",
      h: clamp(Number(cfg.hostility || 7), 1, 10),
      d: clamp(Number(cfg.discountPressure || 20), 0, 40),
      l: clamp(Number(cfg.competitorLowball || 15), 0, 40),
      tm: [0, 30, 60, 90].indexOf(Number(cfg.timerSeconds)) >= 0 ? Number(cfg.timerSeconds) : 60,
      o: OUTLIER_DISTRIBUTIONS[cfg.distribution] ? cfg.distribution : "weibull",
      cb: String(cfg.curveballId || "p1_outage"),
      ct: String(cfg.customCurveballText || "").slice(0, 220)
    };
    var json = JSON.stringify(payload);
    var encoded;
    if (typeof global.btoa === "function") {
      encoded = global.btoa(unescape(encodeURIComponent(json)));
    } else {
      encoded = encodeURIComponent(json);
    }
    return encoded.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeStressConfig(hashStr) {
    if (!hashStr) return null;
    var match = String(hashStr).match(/stress=([A-Za-z0-9\-_%]+)/);
    if (!match) return null;
    try {
      var raw = match[1].replace(/-/g, "+").replace(/_/g, "/");
      while (raw.length % 4 !== 0) raw += "=";
      var json;
      if (typeof global.atob === "function") {
        json = decodeURIComponent(escape(global.atob(raw)));
      } else {
        json = decodeURIComponent(match[1]);
      }
      var p = JSON.parse(json);
      if (!p || typeof p !== "object") return null;
      return {
        title: String(p.t || "Shared Manager Stress-Test").slice(0, 72),
        dealBand: "£1.5M–£2.5M",
        stage: ["Discovery", "Solution Proposed", "Negotiate to Win", "Renewal Defence"].indexOf(p.s) >= 0 ? p.s : "Negotiate to Win",
        buyerEasi: EASI_PROFILES[p.e] ? p.e : "blue",
        challenger: CHALLENGER_ARCHETYPES[p.c] ? p.c : "blocker",
        hostility: clamp(Number(p.h || 7), 1, 10),
        discountPressure: clamp(Number(p.d || 20), 0, 40),
        competitorLowball: clamp(Number(p.l || 15), 0, 40),
        timerSeconds: [0, 30, 60, 90].indexOf(Number(p.tm)) >= 0 ? Number(p.tm) : 60,
        distribution: OUTLIER_DISTRIBUTIONS[p.o] ? p.o : "weibull",
        curveballId: String(p.cb || "p1_outage"),
        customCurveballText: String(p.ct || "").slice(0, 220)
      };
    } catch (_) {
      return null;
    }
  }

  /* --------------------------------------------------------------------------
   * FIFA Ultimate Seller Card Engine
   * -------------------------------------------------------------------------- */
  function createDefaultFifaProfile() {
    return {
      callsign: "HELM-REP-07",
      repEasi: "yellow",
      stats: { DIS: 67, PRC: 66, CHL: 69, SHK: 65, EAS: 70, CLS: 68 },
      xp: 0,
      drillsCompleted: 0,
      streak: 0,
      bestScores: {}
    };
  }

  function computeOVR(stats) {
    var sum = 0;
    for (var i = 0; i < SKILL_KEYS.length; i++) {
      sum += clamp(Number(stats[SKILL_KEYS[i]] || 60), 0, 99);
    }
    return Math.round(sum / SKILL_KEYS.length);
  }

  function getFifaTier(ovr) {
    if (ovr >= 86) return { label: "PRO", cls: "tier-pro" };
    if (ovr >= 75) return { label: "GOLD", cls: "tier-gold" };
    if (ovr >= 65) return { label: "SILVER", cls: "tier-silver" };
    return { label: "BRONZE", cls: "tier-bronze" };
  }

  function applyDrillToFifaProfile(profile, session) {
    var next = JSON.parse(JSON.stringify(profile || createDefaultFifaProfile()));
    var avgScore = session.turnScores.length
      ? Math.round(session.turnScores.reduce(function (a, b) { return a + b; }, 0) / session.turnScores.length)
      : 70;

    var deltas = {};
    for (var i = 0; i < SKILL_KEYS.length; i++) {
      var k = SKILL_KEYS[i];
      var gain = Number(session.skillGains[k] || 0);
      if (session.config.focusSkill === k) {
        gain = Math.round(gain * 1.4);
      }
      var scaled = gain > 0 ? Math.max(1, Math.round(gain * 0.45)) : (gain < 0 ? -1 : 0);
      var before = next.stats[k];
      next.stats[k] = clamp(before + scaled, 40, 99);
      deltas[k] = next.stats[k] - before;
    }

    var xpEarned = Math.round(avgScore * (1 + (session.stressIndex / 120)));
    next.xp = (next.xp || 0) + xpEarned;
    next.drillsCompleted = (next.drillsCompleted || 0) + 1;
    next.streak = avgScore >= 72 ? (next.streak || 0) + 1 : 0;

    if (session.config.skillGameId) {
      var prevBest = next.bestScores[session.config.skillGameId] || 0;
      next.bestScores[session.config.skillGameId] = Math.max(prevBest, avgScore);
    }

    return {
      profile: next,
      avgScore: avgScore,
      xpEarned: xpEarned,
      statDeltas: deltas,
      ovr: computeOVR(next.stats)
    };
  }

  /* --------------------------------------------------------------------------
   * Adaptive 4-Turn Roleplay Session Engine
   * -------------------------------------------------------------------------- */
  function buildOpeningStatement(cfg) {
    if (cfg.openingLine) return cfg.openingLine;
    var easi = EASI_PROFILES[cfg.buyerEasi] || EASI_PROFILES.blue;
    var discountNote = cfg.discountPressure >= 20 ? " We also expect at least a " + cfg.discountPressure + "% commercial reduction" : "";
    var lowballNote = cfg.competitorLowball >= 15 ? " given your competitor came in " + cfg.competitorLowball + "% lower." : ".";
    return "[" + cfg.stage + "] " + easi.buyerVoice + discountNote + lowballNote + " Walk me through why we should move forward under your current proposal.";
  }

  function createSession(config, repEasi) {
    var cfg = Object.assign({
      title: CRM_CASES[0].title,
      dealBand: "£1.5M–£2.0M",
      stage: "Solution Proposed",
      buyerEasi: "blue",
      challenger: "blocker",
      distribution: "weibull",
      hostility: 7,
      discountPressure: 20,
      competitorLowball: 15,
      timerSeconds: 0,
      curveballId: "capex_freeze",
      customCurveballText: ""
    }, config || {});

    var stress = computeStressIndex(cfg);
    var startTrust = clamp(66 - cfg.hostility * 2.4 - (cfg.challenger === "blocker" ? 5 : 0), 28, 74);
    var startTension = clamp(24 + cfg.hostility * 3.8 + (cfg.discountPressure * 0.25), 25, 82);

    var session = {
      config: cfg,
      repEasi: EASI_PROFILES[repEasi] ? repEasi : "yellow",
      turn: 1,
      maxTurns: 4,
      completed: false,
      trust: Math.round(startTrust),
      tension: Math.round(startTension),
      stressIndex: stress.score,
      stressTier: stress.tier,
      activeCurveball: null,
      turnScores: [],
      skillGains: { DIS: 0, PRC: 0, CHL: 0, SHK: 0, EAS: 0, CLS: 0 },
      transcript: [
        {
          role: "buyer",
          turn: 1,
          speaker: "Executive Buyer (" + cap(cfg.buyerEasi) + " · " + cap(cfg.challenger) + ")",
          text: buildOpeningStatement(cfg)
        }
      ],
      lastCoachCue: "Anchor on executive economics and adapt pace to a " + cap(cfg.buyerEasi) + " " + (EASI_PROFILES[cfg.buyerEasi].role) + " before proposing concessions."
    };

    if (cfg.autoShockOnStart) {
      injectCurveball(session, cfg.curveballId, cfg.customCurveballText);
    }

    return session;
  }

  function injectCurveball(session, curveballId, customText) {
    var cb;
    if (curveballId === "custom" && customText && customText.trim()) {
      cb = {
        id: "custom",
        label: "Custom Manager Curveball",
        trustDelta: -11,
        tensionDelta: 19,
        prompt: customText.trim()
      };
    } else {
      var keys = Object.keys(CURVEBALL_LIBRARY);
      var key = CURVEBALL_LIBRARY[curveballId] ? curveballId : keys[Math.floor(Math.random() * keys.length)];
      cb = CURVEBALL_LIBRARY[key];
    }

    session.activeCurveball = cb;
    session.trust = clamp(session.trust + cb.trustDelta, 8, 98);
    session.tension = clamp(session.tension + cb.tensionDelta, 10, 99);
    session.transcript.push({
      role: "shock",
      turn: session.turn,
      speaker: "⚡ LIVE CURVEBALL · " + cb.label.toUpperCase(),
      text: cb.prompt,
      coachNote: "Black Swan shock triggered — acknowledge directly, contain operational risk, and re-anchor value before negotiating price."
    });
    session.lastCoachCue = "SHOCK CONTAINMENT: Acknowledge " + cb.label + " without defensiveness; convert the disruption into a structured executive governance plan.";
    return cb;
  }

  function getTacticalOptions(session) {
    var cfg = session.config;
    var buyerEasi = cfg.buyerEasi;
    var shock = session.activeCurveball;
    var turn = session.turn;

    // 3 distinct executive moves calibrated to Turn, EASI, Stage, and Shock
    if (shock && turn <= 3) {
      return [
        {
          id: "opt-contain-challenger",
          tag: "Challenger Containment",
          title: "Own Shock + Quantify Inaction Cost",
          line: "I hear the urgency on " + shock.label + ". Let's put an executive SLA & 30-day risk-mitigation milestone in writing today—because delaying the broader " + cfg.dealBand + " transformation costs 3x more in operational leakage than the short-term freeze.",
          trustDelta: 12,
          tensionDelta: -14,
          score: 89,
          skills: { SHK: 5, CHL: 4, PRC: 3, EAS: 2 },
          coachNote: "Elite Black Swan composure: owns accountability immediately while reframing delay as the larger financial risk."
        },
        {
          id: "opt-easi-bridge",
          tag: "EASI Behavioural Flex",
          title: "Mirror " + cap(buyerEasi) + " Priorities & Co-Design",
          line: buyerEasi === "blue"
            ? "Before we touch terms, let's inspect the audited root-cause log and run a downside stress test side-by-side so your Risk Committee sees verified mitigation math."
            : (buyerEasi === "red"
              ? "Two concrete actions by 4 PM: executive root-cause sign-off and a phased 90-day self-funding rollout so your EBITDA stays protected. Does that keep Friday's decision live?"
              : "Let's pause commercial pressure for ten minutes and align your operations leads on a zero-disruption stabilization plan so every team feels protected."),
          trustDelta: 14,
          tensionDelta: -16,
          score: 92,
          skills: { EAS: 5, SHK: 4, DIS: 3 },
          coachNote: "High-precision EASI adaptation calms room tension and builds immediate executive credibility."
        },
        {
          id: "opt-concede-trap",
          tag: "Discount Concession",
          title: "Offer Immediate 15% Relief Credit",
          line: "To make up for " + shock.label + ", I can ask our VP for an immediate 15% price cut if you'll keep us in the process.",
          trustDelta: -6,
          tensionDelta: 5,
          score: 48,
          skills: { PRC: -3, SHK: -1 },
          coachNote: "Margin-erosion trap: unilateral discounting under shock signals weak confidence without resolving root operational anxiety."
        }
      ];
    }

    if (turn === 1) {
      return [
        {
          id: "t1-discovery",
          tag: "Discovery Depth",
          title: "Diagnose Unstated Economic Risk",
          line: "Before we debate proposal mechanics, which single KPI is your Board watching most closely this quarter—and what happens to your forecast if current slippage continues another 90 days?",
          trustDelta: 11,
          tensionDelta: -9,
          score: 86,
          skills: { DIS: 5, EAS: 3, CHL: 2 },
          coachNote: "Strong diagnostic discipline: surfaces Board-level urgency before defending price or features."
        },
        {
          id: "t1-challenger",
          tag: "Challenger Teaching",
          title: "Reframe with Industry Benchmark",
          line: "Across similar " + cfg.dealBand + " peers, teams that rely on standard dashboards miss late-stage Weibull risk by 4–6 weeks—costing 14% in margin erosion. Can we test whether that blind spot exists in your pipeline?",
          trustDelta: 10,
          tensionDelta: -6,
          score: 88,
          skills: { CHL: 5, DIS: 3, PRC: 2 },
          coachNote: "Constructive commercial insight disrupts status-quo comfort and positions you as an executive advisor."
        },
        {
          id: "t1-feature-pitch",
          tag: "Premature Pitch",
          title: "Walk Through Feature & Discount Sheet",
          line: "Our platform has 40+ automated dashboards and we can sharpen the pricing right away if you're open to a quick demo.",
          trustDelta: -5,
          tensionDelta: 8,
          score: 51,
          skills: { DIS: -2, PRC: -2 },
          coachNote: "Premature pitching triggers buyer skepticism—especially with analytical or senior stakeholders."
        }
      ];
    }

    if (turn === 2) {
      return [
        {
          id: "t2-value-trade",
          tag: "Give-Get Margin Defence",
          title: "Hold ACV · Trade Scope/Terms",
          line: "We never discount core platform value—especially against stripped-down lowballs. If budget timing is the real constraint, we can phase rollout into a self-funding 90-day wave tied to a 36-month commitment.",
          trustDelta: 11,
          tensionDelta: -8,
          score: 90,
          skills: { PRC: 5, CHL: 3, CLS: 2 },
          coachNote: "Text-book executive give-get: defends unit economics while solving cash-flow friction creatively."
        },
        {
          id: "t2-easi-adapt",
          tag: "EASI Precision Flex",
          title: "Adapt Evidence to " + cap(buyerEasi) + " Buyer",
          line: buyerEasi === "blue"
            ? "Here is the conservative downside model—even at 50% adoption, payback hits month 7 with full EU AI Act auditability."
            : (buyerEasi === "green"
              ? "We assign a dedicated onboarding lead so your operations staff spend under 2 hours/week during rollout—zero team burnout."
              : "Let's isolate the 2 decisions that unlock fastest ROI so you look like the executive who de-risked Q4."),
          trustDelta: 12,
          tensionDelta: -11,
          score: 89,
          skills: { EAS: 5, DIS: 2, PRC: 2 },
          coachNote: "Speaking directly to the buyer's EASI decision driver dissolves resistance without giving up margin."
        },
        {
          id: "t2-defensive",
          tag: "Defensive Pushback",
          title: "Argue Competitor Quality",
          line: "Honestly, that competitor's architecture is outdated—you'll regret picking the cheaper bid once implementation starts.",
          trustDelta: -4,
          tensionDelta: 9,
          score: 54,
          skills: { CHL: -1, EAS: -2 },
          coachNote: "Trashing competitors raises defensiveness; let audited TCO math expose hidden competitor risk instead."
        }
      ];
    }

    // Turn 3 & Turn 4: Executive Close / Mutual Action Plan
    return [
      {
        id: "t4-map-close",
        tag: "Executive Mutual Action Plan",
        title: "Lock Board Sign-Off & Risk-Reversal",
        line: "Let's replace 'wait on Legal' with a 3-milestone Mutual Action Plan: CFO ROI sign-off Tuesday, redline review Thursday with our General Counsel, and go-live kick-off on the 15th backed by a 90-day adoption SLA. Who else needs to co-sign?",
        trustDelta: 13,
        tensionDelta: -12,
        score: 93,
        skills: { CLS: 5, PRC: 3, EAS: 3 },
        coachNote: "Elite executive close: secures multi-threaded accountability, concrete dates, and zero break-clause leakage."
      },
      {
        id: "t4-challenger-close",
        tag: "Executive Sponsorship Test",
        title: "Test Mobilizer Commitment Directly",
        line: "If we solve the governance clause tomorrow, are you personally ready to champion this at Monday's Executive Committee—or is there an unspoken blocker we should bring into this room right now?",
        trustDelta: 10,
        tensionDelta: -7,
        score: 88,
        skills: { CLS: 4, CHL: 4, DIS: 3 },
        coachNote: "Courageous executive qualification separates true Mobilizers from polite Talkers before quarter-end."
      },
      {
        id: "t4-soft-followup",
        tag: "Passive Follow-Up",
        title: "Send Proposal & Check Back Next Week",
        line: "Great conversation! I'll email the revised deck and check in next week once your team has had a chance to review internally.",
        trustDelta: -5,
        tensionDelta: 4,
        score: 49,
        skills: { CLS: -3, CHL: -1 },
        coachNote: "Passive 'check-in' hands control back to status-quo inertia—leading directly to 28-day deal stalls."
      }
    ];
  }

  /* --------------------------------------------------------------------------
   * Evaluate Tactical Choice OR Free-Text / Voice Response
   * -------------------------------------------------------------------------- */
  function scoreFreeTextResponse(session, text) {
    var lower = String(text || "").toLowerCase();
    var trustDelta = 3;
    var tensionDelta = -2;
    var score = 68;
    var skills = { DIS: 1, PRC: 1, CHL: 1, SHK: 1, EAS: 1, CLS: 1 };
    var notes = [];

    // Positive executive heuristics
    if (/\?/.test(text) && /(cost|risk|kpi|board|ebitda|impact|metric|delay|why|what happens)/.test(lower)) {
      trustDelta += 5; tensionDelta -= 4; score += 9; skills.DIS += 4;
      notes.push("Sharp diagnostic questioning");
    }
    if (/(benchmark|inaction|hidden|blind spot|reframe|slippage|weibull|audit|data|model|math)/.test(lower)) {
      trustDelta += 5; tensionDelta -= 3; score += 8; skills.CHL += 4;
      notes.push("Credible Challenger insight");
    }
    if (/(phase|trade|milestone|sla|value|roi|payback|tco|self-funding|36-month|scope)/.test(lower)) {
      trustDelta += 5; tensionDelta -= 4; score += 8; skills.PRC += 4;
      notes.push("Value-for-value margin defence");
    }
    if (/(mutual action|tuesday|thursday|friday|committee|co-sign|next step|date|decision|sign-off)/.test(lower)) {
      trustDelta += 4; tensionDelta -= 4; score += 7; skills.CLS += 4;
      notes.push("Concrete Executive Close commitment");
    }
    if (session.activeCurveball && /(acknowledge|own|root cause|stabilize|mitigat|sla|incident|plan|contain)/.test(lower)) {
      trustDelta += 6; tensionDelta -= 7; score += 9; skills.SHK += 5;
      notes.push("Composed Black Swan containment");
    }

    // EASI alignment bonus
    var bEasi = session.config.buyerEasi;
    if ((bEasi === "blue" && /(audit|math|evidence|model|compliance|downside|data)/.test(lower)) ||
        (bEasi === "red" && /(bottom line|ebitda|fast|decisive|action|today|roi)/.test(lower)) ||
        (bEasi === "green" && /(team|safe|smooth|support|align|onboarding|consensus)/.test(lower)) ||
        (bEasi === "yellow" && /(vision|win|board|champion|momentum|strategic)/.test(lower))) {
      trustDelta += 4; tensionDelta -= 4; score += 6; skills.EAS += 4;
      notes.push("Strong EASI-" + cap(bEasi) + " behavioural fit");
    }

    // Concession / weak language penalties
    if (/(discount|cut price|cheaper|match their price|15% off|20% off|25% off|30% off)/.test(lower) && !/(never discount|won't discount|instead of discount|rather than discount)/.test(lower)) {
      trustDelta -= 7; tensionDelta += 6; score -= 18; skills.PRC -= 3;
      notes.push("Warning: unilateral price concession weakens leverage");
    }
    if (text.trim().length < 24) {
      score -= 10;
      notes.push("Response too brief for C-suite boardroom depth");
    }

    return {
      title: "Custom Executive Response",
      line: text.trim(),
      trustDelta: clamp(trustDelta, -10, 15),
      tensionDelta: clamp(tensionDelta, -16, 12),
      score: clamp(score, 35, 96),
      skills: skills,
      coachNote: notes.length ? notes.join(" · ") + "." : "Solid professional tone—sharpen with quantified business impact and a concrete mutual next step."
    };
  }

  function generateBuyerReply(session, evalRes) {
    var cfg = session.config;
    var nextTurn = session.turn + 1;
    var highTrust = session.trust >= 68;
    var highTension = session.tension >= 66;

    if (nextTurn > session.maxTurns) {
      if (session.trust >= 66 && session.tension <= 54) {
        return "That is the sharpest executive framing we've heard all quarter. Send the Mutual Action Plan and SLA annex tonight—I'll personally walk our CFO through sign-off tomorrow morning.";
      }
      if (session.trust >= 50) {
        return "You recovered solid ground today. We're not signing yet, but I'll hold Procurement for 72 hours while our teams validate the phased business case you outlined.";
      }
      return "I still don't see enough proof to overrule Finance and Procurement. Let's pause here and revisit next quarter if your commercial structure changes.";
    }

    if (session.activeCurveball && evalRes.score >= 80) {
      return "Fair—I respect that you didn't dodge " + session.activeCurveball.label + ". If you put that SLA and phased payback structure on one page, how do we prevent Procurement from inserting a 60-day break clause?";
    }

    if (highTension || evalRes.score < 60) {
      return "That still sounds like vendor talk. My CFO is looking at a " + cfg.discountPressure + "% budget squeeze and a competitor sitting " + cfg.competitorLowball + "% cheaper. Give me hard downside protection or we stall this.";
    }

    if (highTrust) {
      return "Now we're talking executive reality. That directly addresses my biggest blind spot. Walk me through how we lock Legal, Finance, and Operations into a clean sign-off timeline without losing momentum.";
    }

    return "Interesting point—especially for a " + cfg.stage + " review. Still, our internal committee will challenge payback speed and implementation risk. How do you de-risk the first 90 days without discounting the core licence?";
  }

  function applyTurnResponse(session, choiceOrText) {
    if (session.completed) return null;

    var evalRes = typeof choiceOrText === "string"
      ? scoreFreeTextResponse(session, choiceOrText)
      : choiceOrText;

    session.trust = clamp(session.trust + evalRes.trustDelta, 5, 99);
    session.tension = clamp(session.tension + evalRes.tensionDelta, 5, 99);
    session.turnScores.push(evalRes.score);

    for (var i = 0; i < SKILL_KEYS.length; i++) {
      var k = SKILL_KEYS[i];
      if (evalRes.skills && evalRes.skills[k]) {
        session.skillGains[k] = (session.skillGains[k] || 0) + evalRes.skills[k];
      }
    }

    session.transcript.push({
      role: "rep",
      turn: session.turn,
      speaker: "You (Rep · " + cap(session.repEasi) + ")",
      text: evalRes.line,
      trustDelta: evalRes.trustDelta,
      tensionDelta: evalRes.tensionDelta,
      turnScore: evalRes.score,
      coachNote: evalRes.coachNote
    });

    var buyerReply = generateBuyerReply(session, evalRes);
    var isFinal = session.turn >= session.maxTurns;

    session.transcript.push({
      role: "buyer",
      turn: isFinal ? session.maxTurns : session.turn + 1,
      speaker: isFinal
        ? "Executive Buyer · Final Verdict"
        : "Executive Buyer (" + cap(session.config.buyerEasi) + " · " + cap(session.config.challenger) + ")",
      text: buyerReply
    });

    session.lastCoachCue = evalRes.coachNote;

    if (isFinal) {
      session.completed = true;
    } else {
      session.turn += 1;
    }

    return {
      evalRes: evalRes,
      buyerReply: buyerReply,
      completed: session.completed
    };
  }

  /* --------------------------------------------------------------------------
   * "What Would Top Performer ABC Do Here?" (3-Master Side-by-Side Playbooks)
   * -------------------------------------------------------------------------- */
  function getWhatWouldABCDo(session) {
    var cfg = session.config;
    var bEasi = EASI_PROFILES[cfg.buyerEasi] || EASI_PROFILES.blue;
    var shock = session.activeCurveball;
    var shockClause = shock ? "around " + shock.label : "in " + cfg.stage;

    return [
      {
        code: "A",
        badgeClass: "wwad-badge-a",
        archetype: "Master A · Challenger Master",
        focus: "Constructive Tension & Commercial Teaching",
        line: "Before we debate " + (shock ? shock.label : "pricing concessions") + ", look at the hidden Cost of Inaction: across comparable " + cfg.dealBand + " teams, delaying this decision one quarter erodes 12–15% in forecast slippage—far exceeding any short-term discount. Let's quantify that gap together right now.",
        why: "Shifts the boardroom frame from 'vendor fee' to 'unmanaged executive downside,' breaking Blocker inertia without discounting.",
        expectedImpact: "Trust +11 · Tension -9 · CHL/PRC Surge"
      },
      {
        code: "B",
        badgeClass: "wwad-badge-b",
        archetype: "Master B · EASI-Adaptive Diplomat",
        focus: "Behavioural Mirroring (" + bEasi.name + " · " + bEasi.role + ")",
        line: bEasi.id === "blue"
          ? "I respect your rigour " + shockClause + ". Let's put slogans aside and walk through the audited downside model, EU AI Act governance proof, and SLA penalty table line by line so you have zero blind spots."
          : (bEasi.id === "red"
            ? "Bottom line " + shockClause + ": two concrete actions by 4 PM—written SLA accountability and a self-funding 90-day rollout protecting your EBITDA. Does that clear us to proceed?"
            : (bEasi.id === "green"
              ? "Let's protect your team's bandwidth first " + shockClause + "—our onboarding squad absorbs 90% of setup lift so your operations leads see zero disruption while gaining immediate visibility."
              : "Let's turn this moment " + shockClause + " into a 90-day executive win you can showcase to the Board—backed by concrete milestones your CFO will co-sign.")),
        why: "Eliminates " + cap(session.repEasi) + "-to-" + bEasi.name + " communication friction by speaking directly in the buyer's native decision dialect.",
        expectedImpact: "Trust +14 · Tension -15 · EAS/SHK Surge"
      },
      {
        code: "C",
        badgeClass: "wwad-badge-c",
        archetype: "Master C · Executive Closer",
        focus: "CFO Economics, Risk-Reversal & MAP",
        line: "We won't cut core ACV or accept an open break clause—instead, let's tie a 90-day adoption SLA to a 36-month phased ramp and lock a 3-step Mutual Action Plan: CFO validation Tuesday, Legal redlines Thursday, and Board sign-off Friday.",
        why: "Protects gross margin, neutralizes lowball competitors via give-get structure, and secures verifiable calendar control.",
        expectedImpact: "Trust +12 · Tension -11 · CLS/PRC Surge"
      }
    ];
  }

  /* --------------------------------------------------------------------------
   * 100% On-Device CRM CSV Row Anonymizer & Case Replicator
   * Zero bytes leave the browser.
   * -------------------------------------------------------------------------- */
  function bucketCurrencyAmount(num) {
    if (!isFinite(num) || num <= 0) return "£1.0M–£1.5M";
    if (num < 250000) return "£100k–£250k";
    if (num < 500000) return "£250k–£500k";
    if (num < 1000000) return "£500k–£1.0M";
    if (num < 1500000) return "£1.0M–£1.5M";
    if (num < 2000000) return "£1.5M–£2.0M";
    if (num < 2500000) return "£2.0M–£2.5M";
    if (num < 3500000) return "£2.5M–£3.5M";
    return "£3.5M+ Enterprise";
  }

  function simpleHashCode(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 900 + 100).toString(16).toUpperCase();
  }

  function scrubCrmRow(rawInput) {
    var text = String(rawInput || "").trim();
    if (!text) return null;

    // Support multi-line CSV paste: pick first data row (skip header row if present)
    var lines = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var rowLine = lines.length > 1 && /company|account|email|stage|amount/i.test(lines[0]) ? lines[1] : lines[0];

    var scrubbedItems = [];
    var safeText = rowLine;

    // 1. Redact emails
    safeText = safeText.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, function (m) {
      scrubbedItems.push({ type: "Email PII", original: m, replacement: "[REDACTED-EMAIL]" });
      return "[REDACTED-EMAIL]";
    });

    // 2. Redact phone numbers
    safeText = safeText.replace(/(?:\+?\d[\d\s\-()]{7,}\d)/g, function (m) {
      // Avoid redacting pure deal amount numbers like 2150000
      if (/^\d{5,9}$/.test(m.trim())) return m;
      scrubbedItems.push({ type: "Phone PII", original: m.trim(), replacement: "[REDACTED-PHONE]" });
      return "[REDACTED-PHONE]";
    });

    // Split CSV columns respecting simple quotes
    var cols = safeText.split(",").map(function (c) { return c.trim().replace(/^["']|["']$/g, ""); });

    // 3. Scrub Company Name (Column 0 or corporate entity suffixes)
    var anonId = "ENT-" + simpleHashCode(rowLine);
    var anonCompany = "Anonymised Enterprise " + anonId;
    if (cols.length >= 1 && cols[0] && !/\[REDACTED/.test(cols[0]) && !/^\d/.test(cols[0])) {
      scrubbedItems.push({ type: "Company Name", original: cols[0], replacement: anonCompany });
      cols[0] = anonCompany;
    }

    // 4. Scrub personal names (e.g. Rep/Contact in cols 1..3 matching "First Last")
    for (var i = 1; i < Math.min(cols.length, 4); i++) {
      var val = cols[i];
      if (/^[A-Z][a-zA-Z\-']+\s+[A-Z][a-zA-Z\-']+$/.test(val) &&
          !/^(Negotiate|Solution|Discovery|Renewal|Closed|Enterprise|Nordic)/i.test(val)) {
        scrubbedItems.push({ type: "Person Name", original: val, replacement: "[REDACTED-PERSON]" });
        cols[i] = "[REDACTED-PERSON]";
      }
    }

    // 5. Extract & bucket deal amount
    var dealBand = "£1.5M–£2.0M";
    var amountMatch = rowLine.match(/(?:£|\$|€|EUR|GBP|USD)?\s*([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{5,9}|[0-9]+(?:\.[0-9]+)?\s*[mMkK])\b/);
    if (amountMatch) {
      var rawNumStr = amountMatch[1].replace(/,/g, "").trim();
      var parsed = parseFloat(rawNumStr);
      if (/[mM]$/.test(rawNumStr)) parsed *= 1000000;
      else if (/[kK]$/.test(rawNumStr)) parsed *= 1000;
      if (parsed >= 50000) {
        dealBand = bucketCurrencyAmount(parsed);
        scrubbedItems.push({ type: "Exact Deal Value", original: amountMatch[0].trim(), replacement: dealBand + " Band" });
      }
    }

    // 6. Infer Stage, Risk Signals, Curveball, EASI & Outlier Model
    var lower = rowLine.toLowerCase();
    var stage = "Solution Proposed";
    if (/negotiat|closing|redline|procurement/.test(lower)) stage = "Negotiate to Win";
    else if (/renew|churn|retention/.test(lower)) stage = "Renewal Defence";
    else if (/discover|qualif|early/.test(lower)) stage = "Discovery";

    var curveballId = "capex_freeze";
    var distribution = "weibull";
    var hostility = 6;
    var discountPressure = 15;
    var competitorLowball = 15;
    var buyerEasi = "blue";
    var challenger = "blocker";
    var signalFlags = [];

    if (/p1|outage|bug|incident|downtime/.test(lower)) {
      curveballId = "p1_outage";
      distribution = "kappa";
      hostility = 8;
      signalFlags.push("P1 Escalation");
    }
    if (/discount|price|margin|cheaper|lowball|competitor/.test(lower)) {
      if (curveballId === "capex_freeze") curveballId = "competitor_lowball";
      discountPressure = 25;
      competitorLowball = 25;
      buyerEasi = "red";
      signalFlags.push("Price Squeeze");
    }
    if (/stall|silent|delay|30|28|31|45/.test(lower)) {
      signalFlags.push("Cycle Velocity Stall");
      if (distribution === "weibull") distribution = "lognormal";
    }
    if (/break|clause|legal|audit/.test(lower)) {
      curveballId = "procurement_break";
      signalFlags.push("Procurement Clause");
    }
    if (/sponsor|left|depart|reorg/.test(lower)) {
      curveballId = "sponsor_leaves";
      signalFlags.push("Sponsor Transition");
    }
    if (!signalFlags.length) signalFlags.push("CRM Anomaly Replicated");

    var sanitizedNotes = cols.slice(4).join(" · ").replace(/£|\$|€/g, "").replace(/[0-9]{5,}/g, dealBand);
    var anonymizedCase = {
      id: "crm-scrub-" + Date.now(),
      title: anonCompany,
      dealBand: dealBand,
      signal: signalFlags.join(" · "),
      stage: stage,
      buyerEasi: buyerEasi,
      challenger: challenger,
      distribution: distribution,
      hostility: hostility,
      discountPressure: discountPressure,
      competitorLowball: competitorLowball,
      timerSeconds: hostility >= 8 ? 60 : 0,
      curveballId: curveballId,
      summary: "On-device anonymised case replicated from CRM row (" + signalFlags.join(", ") + "). Zero original identifiers retained.",
      openingLine: "We are reviewing this " + dealBand + " " + stage + " commitment under heightened scrutiny (" + signalFlags.join(", ") + "). Show me concrete economic proof and risk governance before we release approval."
    };

    return {
      scrubbedItems: scrubbedItems,
      anonymizedCase: anonymizedCase,
      sanitizedRow: cols.join(", "),
      sanitizedNotes: sanitizedNotes
    };
  }

  /* --------------------------------------------------------------------------
   * Public API Export
   * -------------------------------------------------------------------------- */
  global.HelmsmanVREngine = {
    EASI_PROFILES: EASI_PROFILES,
    CHALLENGER_ARCHETYPES: CHALLENGER_ARCHETYPES,
    OUTLIER_DISTRIBUTIONS: OUTLIER_DISTRIBUTIONS,
    CURVEBALL_LIBRARY: CURVEBALL_LIBRARY,
    CRM_CASES: CRM_CASES,
    FIFA_SKILL_GAMES: FIFA_SKILL_GAMES,
    SKILL_KEYS: SKILL_KEYS,
    SKILL_LABELS: SKILL_LABELS,
    computeFriction: computeFriction,
    computeStressIndex: computeStressIndex,
    encodeStressConfig: encodeStressConfig,
    decodeStressConfig: decodeStressConfig,
    createDefaultFifaProfile: createDefaultFifaProfile,
    computeOVR: computeOVR,
    getFifaTier: getFifaTier,
    applyDrillToFifaProfile: applyDrillToFifaProfile,
    createSession: createSession,
    injectCurveball: injectCurveball,
    getTacticalOptions: getTacticalOptions,
    applyTurnResponse: applyTurnResponse,
    getWhatWouldABCDo: getWhatWouldABCDo,
    scrubCrmRow: scrubCrmRow
  };
})(typeof window !== "undefined" ? window : globalThis);
