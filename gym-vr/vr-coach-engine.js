/* ============================================================================
 * Helmsman Vision — vr-coach-engine.js
 * Complete Client-Side Adaptive Coaching Engine:
 *   - EASI 4-Colour Behavioural Profiles & Opposite-Pole Flex Matrix
 *   - Challenger Customer 7 Sub-Archetypes (VR 3 MindMap) + 3 Groups
 *   - Live Character Customisation (Name, Role, EASI, Avatar Visual Style)
 *   - Live Character Mood Controller (6 Moods) & Programmable Avatar Reactions
 *   - Live Outside Incident / Meeting Disruption Director (6 Presets + Custom)
 *   - Statistical Outlier Distributions (Normal / Lognormal / Weibull / Kappa)
 *   - 4-Turn Adaptive Boardroom Roleplay & Live Curveball Shock Injection
 *   - "What Would Top Performer ABC Do Here?" 3-Master Coach Generator
 *   - FIFA 0-99 Ultimate Seller Card + 6 Targeted Skill Games
 *   - Manager Stress-Test Index Calculator + Shareable #stress= URL Codec
 *   - 100% On-Device CRM CSV Row Anonymiser & Case Replicator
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
      buyerVoice: "Our operations teams are stretched thin—how do we guarantee this won't destabilise Q3 delivery?"
    },
    blue: {
      id: "blue",
      name: "Blue",
      role: "Analyst",
      opposite: "yellow",
      cue: "Evidence-driven, sceptical of unverified claims. Bring audited benchmarks, downside math, and SLA governance.",
      buyerVoice: "Your ROI deck assumes linear adoption. Show me the audited downside model and SLA penalties."
    }
  };

  var CHALLENGER_ARCHETYPES = {
    blocker: {
      id: "blocker",
      label: "Blocker",
      description: "Actively protects the status quo, demands steep concessions or stalls procurement sign-off.",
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
      label: "Mobiliser",
      description: "High-leverage internal champion who challenges you hard because they must defend the business case to the CFO.",
      tensionBias: 4
    }
  };

  /* --------------------------------------------------------------------------
   * All 7 Challenger Customer Sub-Archetypes (VR 3 MindMap)
   * -------------------------------------------------------------------------- */
  var CHALLENGER_SUB_ORDER = [
    "go_getter",
    "teacher",
    "sceptic",
    "guide",
    "friend",
    "climber",
    "blocker"
  ];

  var CHALLENGER_SUB_ARCHETYPES = {
    go_getter: {
      id: "go_getter",
      name: "The Go-Getter",
      shortName: "Go-Getter",
      group: "mobilizer",
      groupLabel: "Mobiliser",
      tagline: "Gets it Done",
      defaultName: "Mads Lind",
      defaultRole: "VP of Operations",
      defaultEasi: "red",
      defaultAvatarStyle: "executive_formal",
      defaultMood: "impatient",
      tensionBias: 6,
      description: "Action-focused Mobiliser who drives internal consensus rapidly once convinced of measurable commercial impact.",
      voiceStyle: "Give me the hard operational upside and a crisp 90-day execution path—if this moves EBITDA, I will drive it through the committee myself."
    },
    teacher: {
      id: "teacher",
      name: "The Teacher",
      shortName: "Teacher",
      group: "mobilizer",
      groupLabel: "Mobiliser",
      tagline: "Sells the Vision",
      defaultName: "Sofie Nørgaard",
      defaultRole: "Chief Transformation Officer",
      defaultEasi: "yellow",
      defaultAvatarStyle: "boardroom_chair",
      defaultMood: "enthusiastic",
      tensionBias: 2,
      description: "Persuasive Mobiliser who loves bold commercial insights and excels at evangelising a compelling strategic narrative internally.",
      voiceStyle: "I like the disruptive angle, yet I need a sharp Board story with clear proof points so I can teach our leadership team why inaction is the real risk."
    },
    sceptic: {
      id: "sceptic",
      name: "The Sceptic",
      shortName: "Sceptic",
      group: "mobilizer",
      groupLabel: "Mobiliser",
      tagline: "Makes You Prove It",
      defaultName: "Henrik Dalgaard",
      defaultRole: "Group CFO",
      defaultEasi: "blue",
      defaultAvatarStyle: "nordic_pragmatist",
      defaultMood: "sceptical",
      tensionBias: 9,
      description: "Rigorous Mobiliser who interrogates every assumption—hardest to win over, but your strongest internal defender once proven right.",
      voiceStyle: "Do not give me marketing adjectives. Walk me through the conservative downside model, audited peer numbers, and contractual SLA remedies."
    },
    guide: {
      id: "guide",
      name: "The Guide",
      shortName: "Guide",
      group: "talker",
      groupLabel: "Talker",
      tagline: "Tells You Everything",
      defaultName: "Kasper Holm",
      defaultRole: "Head of Commercial Ops",
      defaultEasi: "green",
      defaultAvatarStyle: "nordic_pragmatist",
      defaultMood: "calm",
      tensionBias: 1,
      description: "Helpful insider Talker who shares rich organisational context openly, yet lacks authority to force a tough Board decision.",
      voiceStyle: "I am happy to share how Finance and IT are reacting behind the scenes, though getting everyone aligned before quarter-end will take careful choreography."
    },
    friend: {
      id: "friend",
      name: "The Friend",
      shortName: "Friend",
      group: "talker",
      groupLabel: "Talker",
      tagline: "Likes to Hang Out",
      defaultName: "Camilla Krogh",
      defaultRole: "Senior Programme Manager",
      defaultEasi: "yellow",
      defaultAvatarStyle: "tech_architect",
      defaultMood: "enthusiastic",
      tensionBias: 0,
      description: "Warm, affable Talker who enjoys meetings and rapport, creating a false sense of momentum while avoiding hard commercial commitments.",
      voiceStyle: "We always have such great conversations! Let's keep the energy going and maybe circle back next month once the team catches its breath."
    },
    climber: {
      id: "climber",
      name: "The Climber",
      shortName: "Climber",
      group: "talker",
      groupLabel: "Talker",
      tagline: "Out for Themselves",
      defaultName: "Anders Vester",
      defaultRole: "VP of Strategy",
      defaultEasi: "red",
      defaultAvatarStyle: "executive_formal",
      defaultMood: "distracted",
      tensionBias: 7,
      description: "Politically ambitious Talker focused primarily on personal visibility and quick wins rather than broader organisational consensus.",
      voiceStyle: "If I attach my name to this initiative before the Board review, what visible win can I put in front of the CEO within sixty days?"
    },
    blocker: {
      id: "blocker",
      name: "The Blocker",
      shortName: "Blocker",
      group: "blocker",
      groupLabel: "Blocker",
      tagline: "Protects the Status Quo",
      defaultName: "Klaus Becker",
      defaultRole: "Director of Procurement",
      defaultEasi: "blue",
      defaultAvatarStyle: "boardroom_chair",
      defaultMood: "defensive",
      tensionBias: 12,
      description: "Entrenched Blocker who resists disruption, weaponises procurement clauses, and stalls deals unless Cost of Inaction is irrefutable.",
      voiceStyle: "Our incumbent process works well enough and switching creates operational exposure. Unless you cut fees sharply and accept a break clause, we are staying put."
    }
  };

  /* --------------------------------------------------------------------------
   * 4 Visual Avatar Silhouettes / Styles
   * -------------------------------------------------------------------------- */
  var AVATAR_STYLES = {
    executive_formal: {
      id: "executive_formal",
      label: "Executive Formal",
      shortLabel: "Executive Formal",
      description: "Structured tailored blazer, crisp collar & tie, authoritative C-suite silhouette."
    },
    tech_architect: {
      id: "tech_architect",
      label: "Tech Architect",
      shortLabel: "Tech Architect",
      description: "Sleek dark mock-turtleneck under unstructured jacket, rimless spectacles, telemetry pin."
    },
    boardroom_chair: {
      id: "boardroom_chair",
      label: "Boardroom Chair",
      shortLabel: "Boardroom Chair",
      description: "Broad double-breasted executive silhouette, distinguished silver trim, gold lapel pin."
    },
    nordic_pragmatist: {
      id: "nordic_pragmatist",
      label: "Nordic Pragmatist",
      shortLabel: "Nordic Pragmatist",
      description: "Minimalist Scandinavian open-collar blazer over fine knit, clean understated profile."
    }
  };

  /* --------------------------------------------------------------------------
   * 6 Live Character Moods (Manager / Trainer Director Controls)
   * -------------------------------------------------------------------------- */
  var CHARACTER_MOODS = {
    calm: {
      id: "calm",
      label: "Calm",
      aura: "cyan",
      trustShift: 4,
      tensionShift: -8,
      cue: "Composed posture & steady eye contact",
      replyPrefix: "Let's look at this methodically. "
    },
    sceptical: {
      id: "sceptical",
      label: "Sceptical",
      aura: "amber",
      trustShift: -6,
      tensionShift: 9,
      cue: "Furrows brow & leans back",
      replyPrefix: "I remain unconvinced—prove that assumption. "
    },
    impatient: {
      id: "impatient",
      label: "Impatient",
      aura: "orange",
      trustShift: -5,
      tensionShift: 14,
      cue: "Glances at watch impatiently",
      replyPrefix: "Time is tight—get straight to the point. "
    },
    defensive: {
      id: "defensive",
      label: "Defensive",
      aura: "red",
      trustShift: -12,
      tensionShift: 19,
      cue: "Crosses arms & narrows gaze",
      replyPrefix: "Hold on—you are pushing too hard without addressing our risk. "
    },
    distracted: {
      id: "distracted",
      label: "Distracted",
      aura: "violet",
      trustShift: -6,
      tensionShift: 10,
      cue: "Checks phone & shifts gaze away",
      replyPrefix: "Sorry, my inbox is blowing up—keep this brief. "
    },
    enthusiastic: {
      id: "enthusiastic",
      label: "Enthusiastic",
      aura: "green",
      trustShift: 12,
      tensionShift: -12,
      cue: "Nods & leans forward intently",
      replyPrefix: "Now that resonates strongly—let's build on it. "
    }
  };

  /* --------------------------------------------------------------------------
   * Programmable Avatar Reaction Profile (Triggers x Responses x Intensity)
   * -------------------------------------------------------------------------- */
  var REACTION_INTENSITIES = {
    mild: { id: "mild", label: "Mild", mult: 0.75, stressAdd: 0 },
    sharp: { id: "sharp", label: "Sharp", mult: 1.15, stressAdd: 5 },
    walkout: { id: "walkout", label: "Walk-Out Risk", mult: 1.55, stressAdd: 12 }
  };

  var REACTION_TRIGGERS = {
    discount_offer: {
      id: "discount_offer",
      label: "Discount Offer",
      polarity: "negative",
      options: [
        { id: "sceptical_freeze", label: "Sceptical Freeze", mood: "sceptical", cue: "Furrows brow & leans back — questions initial pricing integrity", trust: -5, tension: 7, score: -8 },
        { id: "push_back_hard", label: "Demand Deeper Cut", mood: "impatient", cue: "Taps table & demands an extra 10% concession", trust: -7, tension: 11, score: -12 },
        { id: "walkout_warn", label: "Procurement Escalation", mood: "defensive", cue: "Closes notebook — threatens to hand deal straight to Procurement", trust: -10, tension: 15, score: -15 },
        { id: "cautious_nod", label: "Cautious Interest", mood: "calm", cue: "Nods cautiously — asks what trade-off is attached", trust: -1, tension: 2, score: -3 }
      ]
    },
    weak_roi: {
      id: "weak_roi",
      label: "Weak ROI Proof",
      polarity: "negative",
      options: [
        { id: "demand_proof", label: "Demand Audited Proof", mood: "sceptical", cue: "Furrows brow & leans back — demands audited downside math", trust: -6, tension: 9, score: -9 },
        { id: "brush_off", label: "Impatient Brush-Off", mood: "impatient", cue: "Glances at watch impatiently — dismisses vague claims", trust: -8, tension: 12, score: -11 },
        { id: "walkout_warn", label: "Walk-Out Threat", mood: "defensive", cue: "Pushes chair back — threatens to end meeting early", trust: -11, tension: 16, score: -15 },
        { id: "polite_drift", label: "Polite Disengagement", mood: "distracted", cue: "Glances down at phone — loses urgency", trust: -4, tension: 5, score: -6 }
      ]
    },
    empathetic_reframe: {
      id: "empathetic_reframe",
      label: "Empathetic Reframe",
      polarity: "positive",
      options: [
        { id: "warm_lean_in", label: "Warm & Lean In", mood: "enthusiastic", cue: "Relaxes shoulders & nods warmly — trust visibly rises", trust: 9, tension: -11, score: 8 },
        { id: "cautious_nod", label: "Cautious Nod", mood: "calm", cue: "Nods measuredly — tension softens across the table", trust: 6, tension: -7, score: 5 },
        { id: "test_deeper", label: "Appreciate & Probe", mood: "calm", cue: "Appreciates empathy, then asks for crisp next steps", trust: 5, tension: -5, score: 4 },
        { id: "still_guarded", label: "Stay Guarded", mood: "sceptical", cue: "Acknowledges courtesy, yet keeps posture guarded", trust: 2, tension: -2, score: 1 }
      ]
    },
    challenger_insight: {
      id: "challenger_insight",
      label: "Challenger Insight",
      polarity: "positive",
      options: [
        { id: "lean_in_engage", label: "Lean In & Engage", mood: "enthusiastic", cue: "Nods & leans forward intently — reframe lands cleanly", trust: 10, tension: -9, score: 9 },
        { id: "cautious_nod", label: "Respectful Challenge", mood: "calm", cue: "Raises eyebrow with respect — engages on Cost of Inaction", trust: 7, tension: -6, score: 6 },
        { id: "defensive_test", label: "Push Back First", mood: "sceptical", cue: "Tests your benchmark sharply before conceding the point", trust: 3, tension: 3, score: 4 },
        { id: "push_back_hard", label: "Defensive Pushback", mood: "defensive", cue: "Crosses arms — resists external benchmark comparison", trust: -2, tension: 7, score: 1 }
      ]
    },
    technical_bluff: {
      id: "technical_bluff",
      label: "Technical Bluff",
      polarity: "negative",
      options: [
        { id: "push_back_hard", label: "Call Out Bluff Hard", mood: "defensive", cue: "Narrows eyes & challenges unverified technical claim", trust: -9, tension: 14, score: -12 },
        { id: "demand_proof", label: "Demand Architecture Spec", mood: "sceptical", cue: "Furrows brow — asks for verified compliance documentation", trust: -6, tension: 9, score: -8 },
        { id: "walkout_warn", label: "Immediate Walk-Out Risk", mood: "defensive", cue: "Closes laptop sharply — questions vendor credibility", trust: -13, tension: 18, score: -16 },
        { id: "sceptical_freeze", label: "Cold Silence", mood: "sceptical", cue: "Falls quiet & jots down a red flag note", trust: -5, tension: 8, score: -7 }
      ]
    }
  };

  function createDefaultReactionProfile() {
    return {
      intensity: "sharp",
      triggers: {
        discount_offer: "sceptical_freeze",
        weak_roi: "demand_proof",
        empathetic_reframe: "warm_lean_in",
        challenger_insight: "lean_in_engage",
        technical_bluff: "push_back_hard"
      }
    };
  }

  /* --------------------------------------------------------------------------
   * Live Outside Incidents / Meeting Disruptions (VR 3 MindMap Unknown Factors)
   * -------------------------------------------------------------------------- */
  var OUTSIDE_INCIDENTS = {
    son_sick: {
      id: "son_sick",
      label: "Son / Family Sick Call",
      shortLabel: "Son / Family Sick",
      category: "Personal Emergency",
      banner: "FAMILY CALL · SON SICK",
      mood: "distracted",
      reactionCue: "Answers urgent phone call — visibly worried about family",
      trustDelta: -4,
      tensionDelta: 15,
      stressAdd: 10,
      prompt: "Excuse me for ten seconds—that's the school nurse calling. My son has just come down with a high fever and needs collecting within the hour. Look, my head is suddenly half out of this room—how do you want to handle the next two minutes?",
      coachNote: "EMPATHY & COMPOSURE TEST: Acknowledge their son and family immediately, offer to pause or compress to one essential next step—never pitch slides aggressively over a personal crisis."
    },
    cfo_budget_cut: {
      id: "cfo_budget_cut",
      label: "Sudden CFO Budget Cut (-20%)",
      shortLabel: "CFO Budget Cut -20%",
      category: "Finance Freeze",
      banner: "CFO ALERT · -20% BUDGET CUT",
      mood: "defensive",
      reactionCue: "Reads CFO message & crosses arms defensively",
      trustDelta: -11,
      tensionDelta: 20,
      stressAdd: 14,
      prompt: "Stop right there—Group Finance just posted an immediate 20% budget cut across all Q4 commercial initiatives. Unless we restructure this into a self-funding phased wave or prove rapid payback, this deal gets parked today.",
      coachNote: "BUDGET SHOCK: Do not panic-discount core value; quantify Cost of Inaction and propose a phased, self-funding structure tied to Board EBITDA protection."
    },
    black_swan_freight: {
      id: "black_swan_freight",
      label: "Black Swan Market / Freight Shock",
      shortLabel: "Black Swan Shock",
      category: "Macro Turbulence",
      banner: "BLACK SWAN · MARKET / FREIGHT SHOCK",
      mood: "sceptical",
      reactionCue: "Stares at breaking market alert & furrows brow",
      trustDelta: -9,
      tensionDelta: 21,
      stressAdd: 15,
      prompt: "Did you just see the breaking wire? Freight rates and raw material indices just jumped 35% overnight. Our Executive Committee is in emergency mode—why on earth would we commit capital right now when our margin outlook just shifted?",
      coachNote: "BLACK SWAN CONTAINMENT: Stay calm under macro turbulence; connect Helmsman directly to forecast resilience, margin protection, and early outlier detection."
    },
    urgent_ceo_call: {
      id: "urgent_ceo_call",
      label: "Urgent CEO Phone Call",
      shortLabel: "Urgent CEO Call",
      category: "Executive Interruption",
      banner: "INTERRUPTION · URGENT CEO CALL",
      mood: "distracted",
      reactionCue: "Checks urgent CEO message & glances at watch",
      trustDelta: -6,
      tensionDelta: 14,
      stressAdd: 10,
      prompt: "Hold on—that's the CEO pinging me about tomorrow's investor briefing. I have literally three minutes left before I have to step out of this boardroom. Give me the single sharpest reason this stays on Friday's executive agenda.",
      coachNote: "EXECUTIVE SCARCITY: Respect their time immediately; compress to one Board-level headline and lock a concrete follow-up slot before they leave."
    },
    p1_outage_alert: {
      id: "p1_outage_alert",
      label: "P1 Production Outage Alert",
      shortLabel: "P1 Outage Alert",
      category: "IT Escalation",
      banner: "IT ESCALATION · P1 PRODUCTION OUTAGE",
      mood: "defensive",
      reactionCue: "Receives P1 outage alert — leans back sharply",
      trustDelta: -14,
      tensionDelta: 23,
      stressAdd: 16,
      prompt: "Before we talk contract terms, our VP of Operations just escalated P1 Production Outage #4812 from the pilot environment—two hours of stalled telemetry right before our steering review. Why should I put my credibility behind this?",
      coachNote: "OPERATIONAL RECOVERY: Own accountability transparently, commit to written root-cause & SLA governance, and separate containment from long-term value."
    },
    competitor_20_email: {
      id: "competitor_20_email",
      label: "Competitor 20%-Off Email",
      shortLabel: "Competitor -20% Email",
      category: "Competitive Undercut",
      banner: "INBOX FLASH · COMPETITOR 20% OFF",
      mood: "impatient",
      reactionCue: "Reads competitor email & taps desk impatiently",
      trustDelta: -8,
      tensionDelta: 18,
      stressAdd: 12,
      prompt: "A written email just landed in my inbox from your main competitor offering 20% off annual licence fees plus waived onboarding if we sign by Thursday. Match that or explain why I shouldn't hand this straight to Procurement.",
      coachNote: "MARGIN DEFENCE: Refuse unilateral price matching; expose total cost of ownership risk and trade value-for-value terms."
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
      prompt: "Your main competitor just landed on my desk with a written offer 30% below your ACV plus free migration services. Match that discount today or Procurement closes the RFP in their favour."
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
   * 6 Pre-Loaded Anonymised Enterprise CRM Cases (Zero Real PII)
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
      subArchetype: "sceptic",
      characterName: "Henrik Dalgaard",
      characterRole: "Group CFO",
      avatarStyle: "nordic_pragmatist",
      characterMood: "sceptical",
      distribution: "weibull",
      hostility: 7,
      discountPressure: 20,
      competitorLowball: 15,
      timerSeconds: 0,
      curveballId: "capex_freeze",
      summary: "High forecast confidence masks a silent Blue CFO Sceptic demanding audited TCO math before releasing capex.",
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
      subArchetype: "blocker",
      characterName: "Klaus Becker",
      characterRole: "Director of Operations & Procurement",
      avatarStyle: "boardroom_chair",
      characterMood: "defensive",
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
      subArchetype: "guide",
      characterName: "Kasper Holm",
      characterRole: "Plant Operations Director",
      avatarStyle: "nordic_pragmatist",
      characterMood: "calm",
      distribution: "lognormal",
      hostility: 5,
      discountPressure: 10,
      competitorLowball: 10,
      timerSeconds: 0,
      curveballId: "sponsor_leaves",
      summary: "Friendly plant director stalled for 28 days due to cross-functional consensus paralysis and fear of rollout friction.",
      openingLine: "We really enjoyed the earlier workshops, truly—but our works council and IT operations team feel we already have too many change programmes running this quarter. Maybe we revisit in six months?"
    },
    {
      id: "case-benelux-maritime-d",
      title: "Benelux Maritime D",
      dealBand: "£1.2M–£1.6M",
      signal: "Closed-Lost Autopsy Replay (30% Lowball)",
      stage: "Negotiate to Win",
      buyerEasi: "red",
      challenger: "talker",
      subArchetype: "climber",
      characterName: "Anders Vester",
      characterRole: "VP of Commercial Strategy",
      avatarStyle: "executive_formal",
      characterMood: "impatient",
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
      subArchetype: "go_getter",
      characterName: "Mads Lind",
      characterRole: "VP of Enterprise Delivery",
      avatarStyle: "tech_architect",
      characterMood: "sceptical",
      distribution: "weibull",
      hostility: 6,
      discountPressure: 15,
      competitorLowball: 15,
      timerSeconds: 90,
      curveballId: "procurement_break",
      summary: "Analytical Mobiliser wants to renew and expand, but Procurement is forcing a 60-day break-clause under audit pressure.",
      openingLine: "I want to defend this multi-year renewal in front of our Risk Committee, but Procurement inserted a 60-day break clause and questioned our realised utilisation. Arm me with concrete proof or we shrink scope."
    },
    {
      id: "case-nordic-energy-f",
      title: "Nordic Energy Grid F",
      dealBand: "£2.5M–£3.0M",
      signal: "Multi-Thread Expansion · Sponsor Departure",
      stage: "Solution Proposed",
      buyerEasi: "yellow",
      challenger: "mobilizer",
      subArchetype: "teacher",
      characterName: "Sofie Nørgaard",
      characterRole: "Chief Transformation Officer",
      avatarStyle: "boardroom_chair",
      characterMood: "enthusiastic",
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
      description: "Uncover hidden Cost of Inaction with a guarded Blue Sceptic CFO before pitching a single product feature.",
      config: {
        title: "FIFA Drill · Discovery Depth (DIS)",
        dealBand: "£1.5M–£2.0M",
        stage: "Discovery",
        buyerEasi: "blue",
        challenger: "mobilizer",
        subArchetype: "sceptic",
        characterName: "Henrik Dalgaard",
        characterRole: "Group CFO",
        avatarStyle: "nordic_pragmatist",
        characterMood: "sceptical",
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
      description: "Protect ACV and trade value-for-value when a Red Go-Getter demands a 25% discount against a lowball bid.",
      config: {
        title: "FIFA Drill · Price & Margin Defence (PRC)",
        dealBand: "£2.0M–£2.5M",
        stage: "Negotiate to Win",
        buyerEasi: "red",
        challenger: "blocker",
        subArchetype: "blocker",
        characterName: "Klaus Becker",
        characterRole: "Director of Procurement",
        avatarStyle: "boardroom_chair",
        characterMood: "impatient",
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
        subArchetype: "friend",
        characterName: "Camilla Krogh",
        characterRole: "Senior Programme Manager",
        avatarStyle: "tech_architect",
        characterMood: "calm",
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
        subArchetype: "go_getter",
        characterName: "Mads Lind",
        characterRole: "VP of Operations",
        avatarStyle: "executive_formal",
        characterMood: "defensive",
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
        subArchetype: "sceptic",
        characterName: "Henrik Dalgaard",
        characterRole: "Group CFO",
        avatarStyle: "nordic_pragmatist",
        characterMood: "sceptical",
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
        subArchetype: "teacher",
        characterName: "Sofie Nørgaard",
        characterRole: "Chief Transformation Officer",
        avatarStyle: "boardroom_chair",
        characterMood: "enthusiastic",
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

  function cap(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
  }

  function getSubArchetypeForGroup(groupId) {
    if (groupId === "mobilizer") return "sceptic";
    if (groupId === "talker") return "guide";
    return "blocker";
  }

  function resolveSubArchetype(cfg) {
    if (cfg && cfg.subArchetype && CHALLENGER_SUB_ARCHETYPES[cfg.subArchetype]) {
      return CHALLENGER_SUB_ARCHETYPES[cfg.subArchetype];
    }
    var fallbackKey = getSubArchetypeForGroup(cfg ? cfg.challenger : "blocker");
    return CHALLENGER_SUB_ARCHETYPES[fallbackKey];
  }

  function mergeReactionProfile(raw) {
    var def = createDefaultReactionProfile();
    if (!raw || typeof raw !== "object") return def;
    var intensity = REACTION_INTENSITIES[raw.intensity] ? raw.intensity : def.intensity;
    var triggers = Object.assign({}, def.triggers);
    if (raw.triggers && typeof raw.triggers === "object") {
      for (var k in def.triggers) {
        if (Object.prototype.hasOwnProperty.call(raw.triggers, k) && REACTION_TRIGGERS[k]) {
          var validOpt = REACTION_TRIGGERS[k].options.some(function (o) { return o.id === raw.triggers[k]; });
          if (validOpt) triggers[k] = raw.triggers[k];
        }
      }
    }
    return { intensity: intensity, triggers: triggers };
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

  /* --------------------------------------------------------------------------
   * Manager Stress-Test Index Calculator (0-100) + Shareable #stress= URL Codec
   * -------------------------------------------------------------------------- */
  function computeStressIndex(params) {
    var hostility = clamp(Number(params.hostility || 5), 1, 10);
    var discount = clamp(Number(params.discountPressure || 0), 0, 40);
    var lowball = clamp(Number(params.competitorLowball || 0), 0, 40);
    var timer = Number(params.timerSeconds || 0);
    var dist = OUTLIER_DISTRIBUTIONS[params.distribution] || OUTLIER_DISTRIBUTIONS.weibull;
    var sub = resolveSubArchetype(params);
    var intensity = REACTION_INTENSITIES[params.reactionIntensity || (params.reactionProfile && params.reactionProfile.intensity)] || REACTION_INTENSITIES.sharp;
    var incident = OUTSIDE_INCIDENTS[params.incidentId];

    var hostilityPts = Math.round((hostility / 10) * 30);
    var commercialPts = Math.round(((discount + lowball) / 80) * 26);
    var timePts = timer === 30 ? 18 : (timer === 60 ? 12 : (timer === 90 ? 6 : 0));
    var tailPts = Math.round((dist.stressWeight / 24) * 14) + Math.round((sub.tensionBias / 12) * 6);
    var directorPts = Math.round((intensity.stressAdd || 0) * 0.45) + (incident ? Math.round((incident.stressAdd || 8) * 0.35) : 0);

    var total = clamp(hostilityPts + commercialPts + timePts + tailPts + directorPts, 10, 100);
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
        { label: "Buyer Hostility", pct: Math.min(100, Math.round((hostilityPts / 30) * 100)) },
        { label: "Commercial Squeeze", pct: Math.min(100, Math.round((commercialPts / 26) * 100)) },
        { label: "Clock Pressure", pct: Math.min(100, Math.round((timePts / 18) * 100)) },
        { label: "Outlier & Director Load", pct: Math.min(100, Math.round(((tailPts + directorPts) / 26) * 100)) }
      ]
    };
  }

  function encodeStressConfig(cfg) {
    var sub = resolveSubArchetype(cfg);
    var rp = mergeReactionProfile(cfg.reactionProfile || { intensity: cfg.reactionIntensity, triggers: cfg.reactionTriggers });
    var payload = {
      t: String(cfg.title || "Custom Stress-Test").slice(0, 72),
      s: String(cfg.stage || "Negotiate to Win"),
      e: EASI_PROFILES[cfg.buyerEasi] ? cfg.buyerEasi : sub.defaultEasi,
      c: CHALLENGER_ARCHETYPES[cfg.challenger] ? cfg.challenger : sub.group,
      sa: sub.id,
      cn: String(cfg.characterName || sub.defaultName).slice(0, 42),
      cr: String(cfg.characterRole || sub.defaultRole).slice(0, 48),
      av: AVATAR_STYLES[cfg.avatarStyle] ? cfg.avatarStyle : sub.defaultAvatarStyle,
      md: CHARACTER_MOODS[cfg.characterMood] ? cfg.characterMood : sub.defaultMood,
      ri: rp.intensity,
      rp: rp.triggers,
      inc: String(cfg.incidentId || ""),
      inct: String(cfg.customIncidentText || "").slice(0, 220),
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
      var subId = CHALLENGER_SUB_ARCHETYPES[p.sa] ? p.sa : getSubArchetypeForGroup(p.c);
      var sub = CHALLENGER_SUB_ARCHETYPES[subId];
      var rp = mergeReactionProfile({ intensity: p.ri, triggers: p.rp });
      var stageVal = p.s === "Renewal Defense" ? "Renewal Defence" : p.s;
      return {
        title: String(p.t || "Shared Manager Stress-Test").slice(0, 72),
        dealBand: "£1.5M–£2.5M",
        stage: ["Discovery", "Solution Proposed", "Negotiate to Win", "Renewal Defence"].indexOf(stageVal) >= 0 ? stageVal : "Negotiate to Win",
        buyerEasi: EASI_PROFILES[p.e] ? p.e : sub.defaultEasi,
        challenger: CHALLENGER_ARCHETYPES[p.c] ? p.c : sub.group,
        subArchetype: sub.id,
        characterName: String(p.cn || sub.defaultName).slice(0, 42),
        characterRole: String(p.cr || sub.defaultRole).slice(0, 48),
        avatarStyle: AVATAR_STYLES[p.av] ? p.av : sub.defaultAvatarStyle,
        characterMood: CHARACTER_MOODS[p.md] ? p.md : sub.defaultMood,
        reactionProfile: rp,
        reactionIntensity: rp.intensity,
        incidentId: OUTSIDE_INCIDENTS[p.inc] || p.inc === "custom" ? p.inc : "",
        customIncidentText: String(p.inct || "").slice(0, 220),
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
   * Mode A (Human Mentor Shadow Mode) & Mode B (Autonomous Surprise Agent)
   * -------------------------------------------------------------------------- */
  var MENTOR_WHISPER_PRESETS = [
    { id: "ack_personal", text: "Acknowledge the personal call first" },
    { id: "anchor_roi", text: "Anchor ROI — don't discount" },
    { id: "challenger_q", text: "Ask a Challenger commercial teaching question" },
    { id: "slow_listen", text: "Slow down & listen" }
  ];

  var MENTOR_BOOKMARK_PRESETS = [
    { id: "strong_recovery", label: "Strong Recovery", tone: "pos" },
    { id: "missed_signal", label: "Missed Buying Signal", tone: "warn" },
    { id: "great_empathy", label: "Great Empathy", tone: "pos" },
    { id: "premature_discount", label: "Premature Discount", tone: "neg" }
  ];

  var CHAOS_AGENT_LEVELS = {
    off: { id: "off", label: "OFF", description: "Manual Director / Mentor control only." },
    gentle: { id: "gentle", label: "Gentle", description: "Occasional supportive twists when coasting or a clear coaching gap emerges." },
    match_day: { id: "match_day", label: "Match-Day", description: "Realistic enterprise twists dynamically targeting your weakest skill." },
    championship: { id: "championship", label: "Championship", description: "High-stakes adaptive curveballs, mood shifts & Walk-Out Risk testing." }
  };

  function formatNowTime() {
    try {
      return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch (_) {
      return "Live";
    }
  }

  function addSessionIntervention(session, opts) {
    if (!session || !opts) return null;
    var entry = {
      id: "int-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      timestamp: formatNowTime(),
      turn: session.turn,
      source: opts.source || "Human Mentor",
      type: opts.type || "incident",
      label: String(opts.label || "Live Intervention"),
      reason: String(opts.reason || "Triggered live during coaching session."),
      recoveryScore: typeof opts.recoveryScore === "number" ? opts.recoveryScore : null,
      resolvedTurn: typeof opts.recoveryScore === "number" ? session.turn : null
    };
    session.interventions = session.interventions || [];
    session.interventions.push(entry);
    if (opts.expectRecovery !== false && entry.recoveryScore === null) {
      session.pendingTwistId = entry.id;
    }
    return entry;
  }

  function addSessionWhisper(session, text, sender) {
    if (!session || !text || !String(text).trim()) return null;
    var entry = {
      id: "wh-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      timestamp: formatNowTime(),
      turn: session.turn,
      sender: sender || "Mentor Ear-Piece",
      text: String(text).trim().slice(0, 220)
    };
    session.whispers = session.whispers || [];
    session.whispers.push(entry);
    return entry;
  }

  function addSessionBookmark(session, tag, note, source) {
    if (!session || !tag) return null;
    var preset = MENTOR_BOOKMARK_PRESETS.find(function (b) { return b.id === tag || b.label === tag; });
    var entry = {
      id: "bm-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      timestamp: formatNowTime(),
      turn: session.turn,
      tag: preset ? preset.label : String(tag),
      tone: preset ? preset.tone : "neu",
      note: String(note || "").trim().slice(0, 180),
      source: source || "Human Mentor"
    };
    session.bookmarks = session.bookmarks || [];
    session.bookmarks.push(entry);
    return entry;
  }

  function updateSessionMetricsFromTurn(session, repText, evalRes, reaction) {
    if (!session.metrics) {
      session.metrics = { empathy: 62, confidence: 64, listening: 60, valueFraming: 62 };
    }
    var m = session.metrics;
    var lower = String(repText || "").toLowerCase();

    // Empathy
    if (/(family|son|sorry to hear|health|understand|empathy|protect your team|respect your time|pause|reschedule)/.test(lower)) {
      m.empathy = clamp(m.empathy + 14, 15, 99);
    } else if (session.activeIncident && session.activeIncident.id === "son_sick") {
      m.empathy = clamp(m.empathy - 18, 15, 99);
    } else if (evalRes.score >= 82) {
      m.empathy = clamp(m.empathy + 4, 15, 99);
    } else if (evalRes.score < 58) {
      m.empathy = clamp(m.empathy - 6, 15, 99);
    }

    // Listening (diagnostic questions, mirroring buyer language, addressing shock)
    if (/\?/.test(repText) || /(i hear|you mentioned|before we|which single|let's inspect|your risk)/.test(lower)) {
      m.listening = clamp(m.listening + 11, 15, 99);
    } else if (/(slides|feature|40\+|demo|pricing tiers)/.test(lower)) {
      m.listening = clamp(m.listening - 12, 15, 99);
    } else if (evalRes.score < 60) {
      m.listening = clamp(m.listening - 7, 15, 99);
    }

    // Value Framing (ROI, TCO, Cost of Inaction, phased self-funding vs discounting)
    if (reaction && (reaction.triggerId === "discount_offer" || reaction.triggerId === "weak_roi" || reaction.triggerId === "technical_bluff")) {
      m.valueFraming = clamp(m.valueFraming - 15, 15, 99);
    } else if (/(ebitda|roi|tco|payback|cost of inaction|self-funding|benchmark|sla|downside|mutual action)/.test(lower)) {
      m.valueFraming = clamp(m.valueFraming + 12, 15, 99);
    }

    // Confidence (composure under stress, decisive framing, no passive stalls)
    if (/(check back next week|maybe|i guess|ask our vp for an immediate 15%)/.test(lower)) {
      m.confidence = clamp(m.confidence - 12, 15, 99);
    } else if (evalRes.score >= 80) {
      m.confidence = clamp(m.confidence + 9, 15, 99);
    } else if (evalRes.score < 55) {
      m.confidence = clamp(m.confidence - 9, 15, 99);
    }
  }

  /* --------------------------------------------------------------------------
   * AutonomousDirectorAgent ("Surprise / Chaos Director" AI Agent)
   * Strictly Advisory Coaching Only — adapts simulation difficulty to strengthen
   * the seller's weakest live skill without automated HR evaluation.
   * -------------------------------------------------------------------------- */
  var AutonomousDirectorAgent = {
    evaluate: function (session, lastTurnResult, forceCheck) {
      if (!session || session.completed) {
        return { triggered: false, reason: "Session already complete." };
      }
      var mode = session.chaosMode || "off";
      if (mode === "off" && !forceCheck) {
        return { triggered: false, reason: "Autonomous Surprise Agent is OFF." };
      }
      var activeLevel = mode === "off" ? "match_day" : mode;
      var m = session.metrics || { empathy: 62, confidence: 64, listening: 60, valueFraming: 62 };
      var lastScore = lastTurnResult && lastTurnResult.evalRes ? lastTurnResult.evalRes.score : null;
      var lastReaction = lastTurnResult ? lastTurnResult.reaction : null;
      var fired = session.incidentHistory || [];

      // 1. Positive Reinforcement when recovering strongly from a recent twist
      if (!forceCheck && lastTurnResult && lastTurnResult.recoveredTwist && lastScore >= 82) {
        var nextMood = session.currentMood === "defensive" ? "calm" : "enthusiastic";
        setSessionMood(session, nextMood);
        session.lastReactionCue = "Nods warmly — impressed by your composed recovery";
        var praiseReason = "Seller recovered strongly (" + lastScore + "/100) from prior twist — softening buyer mood to " + CHARACTER_MOODS[nextMood].label + " to reinforce executive composure.";
        var praiseEntry = addSessionIntervention(session, {
          source: "Surprise Agent",
          type: "positive_reinforcement",
          label: "Strong Recovery Reward → " + CHARACTER_MOODS[nextMood].label,
          reason: praiseReason,
          recoveryScore: lastScore,
          expectRecovery: false
        });
        return {
          triggered: true,
          actionType: "praise",
          label: praiseEntry.label,
          reason: praiseReason,
          mood: nextMood,
          entry: praiseEntry
        };
      }

      // 2. Discounting / Weak ROI Proof / Bluff -> Escalate Reaction Intensity & Defensive Mood
      if ((lastReaction && (lastReaction.triggerId === "discount_offer" || lastReaction.triggerId === "weak_roi" || lastReaction.triggerId === "technical_bluff")) || m.valueFraming < 54) {
        var targetIntensity = activeLevel === "gentle" ? "sharp" : "walkout";
        var rp = mergeReactionProfile(session.config.reactionProfile);
        rp.intensity = targetIntensity;
        updateSessionCharacter(session, { reactionProfile: rp });
        setSessionMood(session, "defensive");
        session.lastReactionCue = targetIntensity === "walkout"
          ? "⚠ Crosses arms sharply — Walk-Out Risk escalated by weak commercial proof"
          : "Furrows brow & demands stronger commercial value proof";
        var discReason = "Detected discounting / weak ROI proof (Value Framing " + m.valueFraming + "/100) — escalated Reaction Intensity to " + REACTION_INTENSITIES[targetIntensity].label + " and shifted buyer to Defensive to train margin discipline.";
        var discEntry = addSessionIntervention(session, {
          source: "Surprise Agent",
          type: "escalation",
          label: "Escalate → Defensive + " + REACTION_INTENSITIES[targetIntensity].label,
          reason: discReason
        });
        return {
          triggered: true,
          actionType: "escalation",
          label: discEntry.label,
          reason: discReason,
          mood: "defensive",
          reactionIntensity: targetIntensity,
          entry: discEntry
        };
      }

      // 3. Low Empathy or Listening -> Inject Son / Family Sick Call or Distracted Mood
      if (m.empathy < 58 || m.listening < 58) {
        if (fired.indexOf("son_sick") < 0) {
          var empReason = "Low Empathy/Listening telemetry (Empathy " + m.empathy + ", Listening " + m.listening + ") — injecting Son / Family Sick Call to practise human composure & active listening.";
          var incEmp = injectOutsideIncident(session, "son_sick", "");
          var empEntry = addSessionIntervention(session, {
            source: "Surprise Agent",
            type: "incident",
            label: "Twist: " + incEmp.label,
            reason: empReason
          });
          return {
            triggered: true,
            actionType: "incident",
            label: empEntry.label,
            reason: empReason,
            incident: incEmp,
            mood: incEmp.mood,
            entry: empEntry
          };
        } else {
          setSessionMood(session, "distracted");
          var distReason = "Empathy/Listening remains under target (" + m.empathy + "/" + m.listening + ") — shifting buyer mood to Distracted to test active re-engagement.";
          var distEntry = addSessionIntervention(session, {
            source: "Surprise Agent",
            type: "mood",
            label: "Mood Shift → Distracted",
            reason: distReason
          });
          return {
            triggered: true,
            actionType: "mood",
            label: distEntry.label,
            reason: distReason,
            mood: "distracted",
            entry: distEntry
          };
        }
      }

      // 4. Seller Coasting Comfortably (Trust >= 62 && Tension <= 45) -> Commercial Shock or Impatient Shift
      if (session.trust >= 62 && session.tension <= 45) {
        if (fired.indexOf("cfo_budget_cut") < 0) {
          var coastReason = "Seller coasting comfortably (Trust " + session.trust + "%, Tension " + session.tension + "%) — injecting Sudden CFO Budget Cut (-20%) to test adaptability under sudden commercial pressure.";
          var incBudget = injectOutsideIncident(session, "cfo_budget_cut", "");
          var coastEntry = addSessionIntervention(session, {
            source: "Surprise Agent",
            type: "incident",
            label: "Twist: " + incBudget.label,
            reason: coastReason
          });
          return {
            triggered: true,
            actionType: "incident",
            label: coastEntry.label,
            reason: coastReason,
            incident: incBudget,
            mood: incBudget.mood,
            entry: coastEntry
          };
        }
        if (fired.indexOf("competitor_20_email") < 0) {
          var compReason = "Seller maintaining high comfort (Trust " + session.trust + "%, Tension " + session.tension + "%) — injecting Competitor 20%-Off Email to stress-test value defence.";
          var incComp = injectOutsideIncident(session, "competitor_20_email", "");
          var compEntry = addSessionIntervention(session, {
            source: "Surprise Agent",
            type: "incident",
            label: "Twist: " + incComp.label,
            reason: compReason
          });
          return {
            triggered: true,
            actionType: "incident",
            label: compEntry.label,
            reason: compReason,
            incident: incComp,
            mood: incComp.mood,
            entry: compEntry
          };
        }
        setSessionMood(session, "impatient");
        var impReason = "Seller coasting comfortably (Trust " + session.trust + "%, Tension " + session.tension + "%) — shifting buyer mood to Impatient to force concise executive framing.";
        var impEntry = addSessionIntervention(session, {
          source: "Surprise Agent",
          type: "mood",
          label: "Mood Shift → Impatient",
          reason: impReason
        });
        return {
          triggered: true,
          actionType: "mood",
          label: impEntry.label,
          reason: impReason,
          mood: "impatient",
          entry: impEntry
        };
      }

      // 5. Championship / Explicit Manual Agent Check -> Target Weakest Metric with Fresh Unexpected Twist
      if (forceCheck || activeLevel === "championship" || (activeLevel === "match_day" && session.turn === 2 && fired.length === 0)) {
        var weakestKey = "valueFraming";
        var weakestVal = m.valueFraming;
        ["empathy", "listening", "confidence", "valueFraming"].forEach(function (k) {
          if (m[k] < weakestVal) { weakestVal = m[k]; weakestKey = k; }
        });

        var pickId = "cfo_budget_cut";
        if (weakestKey === "empathy" && fired.indexOf("son_sick") < 0) pickId = "son_sick";
        else if (weakestKey === "listening" && fired.indexOf("urgent_ceo_call") < 0) pickId = "urgent_ceo_call";
        else if (weakestKey === "confidence" && fired.indexOf("black_swan_freight") < 0) pickId = "black_swan_freight";
        else {
          var pool = ["cfo_budget_cut", "competitor_20_email", "urgent_ceo_call", "son_sick", "black_swan_freight", "p1_outage_alert"];
          pickId = pool.find(function (id) { return fired.indexOf(id) < 0; }) || "urgent_ceo_call";
        }

        var metricNames = { empathy: "Empathy", listening: "Listening", confidence: "Confidence", valueFraming: "Value Framing" };
        var incPick = injectOutsideIncident(session, pickId, "");
        var adaptReason = "Targeting weakest live skill (" + metricNames[weakestKey] + " " + weakestVal + "/100 · " + CHAOS_AGENT_LEVELS[activeLevel].label + " Mode) — injecting " + incPick.label + ".";
        var adaptEntry = addSessionIntervention(session, {
          source: "Surprise Agent",
          type: "incident",
          label: "Twist: " + incPick.label,
          reason: adaptReason
        });
        return {
          triggered: true,
          actionType: "incident",
          label: adaptEntry.label,
          reason: adaptReason,
          incident: incPick,
          mood: incPick.mood,
          entry: adaptEntry
        };
      }

      return { triggered: false, reason: "Telemetry balanced — monitoring next turn." };
    }
  };

  /* --------------------------------------------------------------------------
   * Adaptive 4-Turn Roleplay Session Engine + Live Director Controls
   * -------------------------------------------------------------------------- */
  function buildSpeakerLabel(cfg) {
    var sub = resolveSubArchetype(cfg);
    var name = cfg.characterName || sub.defaultName;
    var role = cfg.characterRole || sub.defaultRole;
    return name + " · " + role + " (" + sub.shortName + " · " + cap(cfg.buyerEasi) + ")";
  }

  function buildOpeningStatement(cfg) {
    if (cfg.openingLine) return cfg.openingLine;
    var sub = resolveSubArchetype(cfg);
    var easi = EASI_PROFILES[cfg.buyerEasi] || EASI_PROFILES.blue;
    var discountNote = cfg.discountPressure >= 20 ? " We also expect at least a " + cfg.discountPressure + "% commercial reduction" : "";
    var lowballNote = cfg.competitorLowball >= 15 ? " given your competitor came in " + cfg.competitorLowball + "% lower." : ".";
    return "[" + cfg.stage + "] " + sub.voiceStyle + " " + easi.buyerVoice + discountNote + lowballNote;
  }

  function createSession(config, repEasi) {
    var raw = config || {};
    var sub = resolveSubArchetype(raw);
    var rp = mergeReactionProfile(raw.reactionProfile || { intensity: raw.reactionIntensity, triggers: raw.reactionTriggers });
    var moodKey = CHARACTER_MOODS[raw.characterMood] ? raw.characterMood : sub.defaultMood;

    var cfg = Object.assign({
      title: CRM_CASES[0].title,
      dealBand: "£1.5M–£2.0M",
      stage: "Solution Proposed",
      buyerEasi: sub.defaultEasi,
      challenger: sub.group,
      subArchetype: sub.id,
      characterName: sub.defaultName,
      characterRole: sub.defaultRole,
      avatarStyle: sub.defaultAvatarStyle,
      characterMood: moodKey,
      reactionProfile: rp,
      reactionIntensity: rp.intensity,
      incidentId: "",
      customIncidentText: "",
      distribution: "weibull",
      hostility: 7,
      discountPressure: 20,
      competitorLowball: 15,
      timerSeconds: 0,
      curveballId: "capex_freeze",
      customCurveballText: ""
    }, raw, {
      subArchetype: sub.id,
      challenger: sub.group,
      characterName: raw.characterName || sub.defaultName,
      characterRole: raw.characterRole || sub.defaultRole,
      avatarStyle: AVATAR_STYLES[raw.avatarStyle] ? raw.avatarStyle : sub.defaultAvatarStyle,
      characterMood: moodKey,
      reactionProfile: rp,
      reactionIntensity: rp.intensity
    });

    var moodObj = CHARACTER_MOODS[moodKey] || CHARACTER_MOODS.calm;
    var stress = computeStressIndex(cfg);
    var startTrust = clamp(64 - cfg.hostility * 2.2 - (sub.group === "blocker" ? 5 : 0) + Math.round(moodObj.trustShift * 0.4), 22, 82);
    var startTension = clamp(24 + cfg.hostility * 3.5 + (cfg.discountPressure * 0.22) + Math.round(moodObj.tensionShift * 0.4), 18, 86);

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
      currentMood: moodKey,
      lastReactionCue: moodObj.cue,
      lastReactionTrigger: null,
      activeCurveball: null,
      activeIncident: null,
      incidentHistory: [],
      chaosMode: CHAOS_AGENT_LEVELS[raw.chaosMode] ? raw.chaosMode : "off",
      metrics: { empathy: 62, confidence: 64, listening: 60, valueFraming: 62 },
      interventions: [],
      whispers: [],
      bookmarks: [],
      pendingTwistId: null,
      turnScores: [],
      skillGains: { DIS: 0, PRC: 0, CHL: 0, SHK: 0, EAS: 0, CLS: 0 },
      transcript: [
        {
          role: "buyer",
          turn: 1,
          speaker: buildSpeakerLabel(cfg),
          text: buildOpeningStatement(cfg)
        }
      ],
      lastCoachCue: "Engage " + cfg.characterName + " (" + sub.name + " · " + sub.tagline + ") using " + cap(cfg.buyerEasi) + " " + EASI_PROFILES[cfg.buyerEasi].role + " framing before discussing concessions."
    };

    if (cfg.incidentId && (OUTSIDE_INCIDENTS[cfg.incidentId] || (cfg.incidentId === "custom" && cfg.customIncidentText))) {
      injectOutsideIncident(session, cfg.incidentId, cfg.customIncidentText);
    } else if (cfg.autoShockOnStart) {
      injectCurveball(session, cfg.curveballId, cfg.customCurveballText);
    }

    return session;
  }

  /* --------------------------------------------------------------------------
   * Live Director Console Mutations (No Session Reset Needed)
   * -------------------------------------------------------------------------- */
  function updateSessionCharacter(session, patch) {
    if (!session || !patch) return null;
    var cfg = session.config;

    if (patch.subArchetype && CHALLENGER_SUB_ARCHETYPES[patch.subArchetype]) {
      var sub = CHALLENGER_SUB_ARCHETYPES[patch.subArchetype];
      cfg.subArchetype = sub.id;
      cfg.challenger = sub.group;
      if (patch.applyArchetypeDefaults) {
        cfg.characterName = sub.defaultName;
        cfg.characterRole = sub.defaultRole;
        cfg.buyerEasi = sub.defaultEasi;
        cfg.avatarStyle = sub.defaultAvatarStyle;
        cfg.characterMood = sub.defaultMood;
        session.currentMood = sub.defaultMood;
        session.lastReactionCue = CHARACTER_MOODS[sub.defaultMood].cue + " (" + sub.name + ")";
      }
    }

    if (typeof patch.characterName === "string") {
      cfg.characterName = patch.characterName.trim().slice(0, 42) || resolveSubArchetype(cfg).defaultName;
    }
    if (typeof patch.characterRole === "string") {
      cfg.characterRole = patch.characterRole.trim().slice(0, 48) || resolveSubArchetype(cfg).defaultRole;
    }
    if (patch.buyerEasi && EASI_PROFILES[patch.buyerEasi]) {
      cfg.buyerEasi = patch.buyerEasi;
    }
    if (patch.avatarStyle && AVATAR_STYLES[patch.avatarStyle]) {
      cfg.avatarStyle = patch.avatarStyle;
    }
    if (patch.reactionProfile) {
      cfg.reactionProfile = mergeReactionProfile(patch.reactionProfile);
      cfg.reactionIntensity = cfg.reactionProfile.intensity;
    }

    var st = computeStressIndex(cfg);
    session.stressIndex = clamp(st.score + (session.incidentHistory.length * 6), 10, 100);
    session.stressTier = session.stressIndex >= 82 ? "Extreme Black Swan" : (session.stressIndex >= 65 ? "High-Pressure" : (session.stressIndex >= 45 ? "Elevated" : "Standard"));

    var activeSub = resolveSubArchetype(cfg);
    session.lastCoachCue = "DIRECTOR UPDATE: Now engaging " + cfg.characterName + " (" + activeSub.name + " — " + activeSub.tagline + ") · EASI " + cap(cfg.buyerEasi) + " · Mood: " + CHARACTER_MOODS[session.currentMood].label + ".";
    return cfg;
  }

  function setSessionMood(session, moodId) {
    if (!session || !CHARACTER_MOODS[moodId]) return null;
    var mood = CHARACTER_MOODS[moodId];
    session.currentMood = moodId;
    session.config.characterMood = moodId;
    session.lastReactionCue = mood.cue;
    session.trust = clamp(session.trust + Math.round(mood.trustShift * 0.45), 6, 98);
    session.tension = clamp(session.tension + Math.round(mood.tensionShift * 0.45), 6, 99);
    session.lastCoachCue = "LIVE MOOD SHIFT → " + mood.label + ": " + mood.cue + ". Adapt your tone and pacing immediately.";
    return mood;
  }

  function injectOutsideIncident(session, incidentId, customText) {
    var inc;
    if (incidentId === "custom" && customText && customText.trim()) {
      var trimmed = customText.trim().slice(0, 260);
      inc = {
        id: "custom",
        label: "Custom Live Disturbance",
        shortLabel: "Custom Disturbance",
        category: "Manager Director Injection",
        banner: "LIVE DISTURBANCE · MANAGER INJECTION",
        mood: "distracted",
        reactionCue: "Interrupted mid-sentence — shifts focus abruptly",
        trustDelta: -8,
        tensionDelta: 18,
        stressAdd: 12,
        prompt: "Hold everything—an urgent situation just interrupted our meeting: " + trimmed + " How do you respond to that right now?",
        coachNote: "CUSTOM INCIDENT: Acknowledge the live interruption directly, demonstrate executive composure, and anchor the next constructive step."
      };
    } else {
      inc = OUTSIDE_INCIDENTS[incidentId] || OUTSIDE_INCIDENTS.black_swan_freight;
    }

    session.activeIncident = inc;
    session.activeCurveball = {
      id: inc.id,
      label: inc.label,
      prompt: inc.prompt,
      trustDelta: inc.trustDelta,
      tensionDelta: inc.tensionDelta
    };
    session.incidentHistory.push(inc.id);
    session.currentMood = inc.mood;
    session.config.characterMood = inc.mood;
    session.lastReactionCue = inc.reactionCue;
    session.trust = clamp(session.trust + inc.trustDelta, 6, 98);
    session.tension = clamp(session.tension + inc.tensionDelta, 10, 99);
    session.stressIndex = clamp(session.stressIndex + (inc.stressAdd || 10), 10, 100);
    session.stressTier = session.stressIndex >= 82 ? "Extreme Black Swan" : (session.stressIndex >= 65 ? "High-Pressure" : (session.stressIndex >= 45 ? "Elevated" : "Standard"));

    session.transcript.push({
      role: "shock",
      turn: session.turn,
      speaker: "⚡ OUTSIDE INCIDENT · " + inc.label.toUpperCase() + " (" + session.config.characterName + ")",
      text: inc.prompt,
      coachNote: inc.coachNote
    });
    session.lastCoachCue = inc.coachNote;
    return inc;
  }

  function injectCurveball(session, curveballId, customText) {
    if (OUTSIDE_INCIDENTS[curveballId]) {
      return injectOutsideIncident(session, curveballId, customText);
    }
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
    session.currentMood = "defensive";
    session.config.characterMood = "defensive";
    session.lastReactionCue = "Reacted sharply to " + cb.label;
    session.trust = clamp(session.trust + cb.trustDelta, 8, 98);
    session.tension = clamp(session.tension + cb.tensionDelta, 10, 99);
    session.stressIndex = clamp(session.stressIndex + 10, 10, 100);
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

  /* --------------------------------------------------------------------------
   * Evaluate Avatar Reaction Profile against Rep's Turn
   * -------------------------------------------------------------------------- */
  function evaluateAvatarReaction(session, repText, evalRes) {
    var lower = String(repText || "").toLowerCase();
    var rp = mergeReactionProfile(session.config.reactionProfile);
    var intensityObj = REACTION_INTENSITIES[rp.intensity] || REACTION_INTENSITIES.sharp;
    var triggerId = null;

    if (/(discount|cut price|cheaper|match their price|15% off|20% off|25% off|30% off|price cut|relief credit)/.test(lower) &&
        !/(never discount|won't discount|instead of discount|rather than discount)/.test(lower)) {
      triggerId = "discount_offer";
    } else if (/(guarantee 100%|zero risk ever|magic|unlimited ai|instant overnight|trust me|obviously works|no problem at all)/.test(lower)) {
      triggerId = "technical_bluff";
    } else if (/(family|son|hope he|health first|step away|reschedule|pause|two minutes|human|understand how stressful|hear the urgency|empathy|respect your time|protect your team)/.test(lower)) {
      triggerId = "empathetic_reframe";
    } else if (/(cost of inaction|benchmark|blind spot|weibull|reframe|slippage|audited|downside model|self-funding|mutual action)/.test(lower)) {
      triggerId = "challenger_insight";
    } else if (evalRes.score < 64 || (/(feature|dashboard|demo|deck|check back next week)/.test(lower) && !/(ebitda|payback|roi|tco|audit|cost)/.test(lower))) {
      triggerId = "weak_roi";
    }

    if (!triggerId) return null;

    var trigDef = REACTION_TRIGGERS[triggerId];
    var chosenOptId = rp.triggers[triggerId];
    var opt = trigDef.options.find(function (o) { return o.id === chosenOptId; }) || trigDef.options[0];
    var mult = intensityObj.mult;

    var extraTrust = Math.round(opt.trust * mult * 0.55);
    var extraTension = Math.round(opt.tension * mult * 0.55);
    var extraScore = Math.round(opt.score * mult * 0.45);
    var walkoutRisk = (rp.intensity === "walkout" && trigDef.polarity === "negative");

    var cueText = opt.cue;
    if (walkoutRisk) {
      cueText = "⚠ WALK-OUT RISK: " + opt.cue;
    }

    return {
      triggerId: triggerId,
      triggerLabel: trigDef.label,
      optionLabel: opt.label,
      newMood: opt.mood,
      cue: cueText,
      trustDelta: extraTrust,
      tensionDelta: extraTension,
      scoreDelta: extraScore,
      walkoutRisk: walkoutRisk
    };
  }

  /* --------------------------------------------------------------------------
   * Adaptive 3 Tactical Moves (Aware of Outside Incidents & 7 Sub-Archetypes)
   * -------------------------------------------------------------------------- */
  function getTacticalOptions(session) {
    var cfg = session.config;
    var buyerEasi = cfg.buyerEasi;
    var inc = session.activeIncident;
    var shock = session.activeCurveball;
    var turn = session.turn;

    // Dedicated empathy & human composure options when Son / Family Sick Call is active
    if (inc && inc.id === "son_sick" && turn <= 3) {
      return [
        {
          id: "opt-empathy-first",
          tag: "Human Empathy & Executive Reset",
          title: "Prioritise Their Son & Offer Clean 60-Second Reset",
          line: "Please go look after your son immediately—family always comes first. Let's pause right here; I will send a three-bullet summary tonight and hold a 15-minute slot Thursday once he is feeling better. Does Thursday morning work?",
          trustDelta: 16,
          tensionDelta: -19,
          score: 95,
          skills: { EAS: 5, SHK: 5, CLS: 3 },
          coachNote: "Gold-standard executive humanity: protects long-term trust and earns deep personal credibility without losing deal momentum."
        },
        {
          id: "opt-respectful-compress",
          tag: "Empathetic 90-Second Compression",
          title: "Acknowledge Family & Distil One Decision",
          line: "I am so sorry to hear your son has a fever—please get to him. Before you dash out, just confirm whether Finance should review our one-page payback brief while you are away so you have zero extra burden tonight.",
          trustDelta: 11,
          tensionDelta: -11,
          score: 86,
          skills: { SHK: 4, EAS: 4, DIS: 2 },
          coachNote: "Respectful compression that keeps governance moving quietly without adding stress to a worried parent."
        },
        {
          id: "opt-tone-deaf-push",
          tag: "Tone-Deaf Push",
          title: "Keep Pitching Pricing Slides Anyway",
          line: "I understand, this will only take ten more minutes—let me quickly finish walking through slides 14 to 22 and our pricing tiers before you leave.",
          trustDelta: -14,
          tensionDelta: 16,
          score: 36,
          skills: { EAS: -4, SHK: -3, CLS: -2 },
          coachNote: "Severe empathy failure: pitching slides over a family medical emergency destroys executive trust instantly."
        }
      ];
    }

    // Dedicated options for Urgent CEO Call
    if (inc && inc.id === "urgent_ceo_call" && turn <= 3) {
      return [
        {
          id: "opt-ceo-headline",
          tag: "3-Minute Board Headline",
          title: "Deliver One Crisp Board-Level Metric & Release Them",
          line: "Go take the CEO's call—here is the one number for tomorrow's briefing: eliminating late-stage pipeline slippage protects 14% EBITDA margin within 90 days. I will email the one-page Board brief now and speak Thursday at 09:00.",
          trustDelta: 14,
          tensionDelta: -16,
          score: 93,
          skills: { SHK: 5, CHL: 4, CLS: 3, EAS: 3 },
          coachNote: "Superb executive brevity: arms the buyer for their CEO conversation and secures a firm follow-up."
        },
        {
          id: "opt-ceo-challenger",
          tag: "Executive Reframe",
          title: "Connect Deal Directly to Investor Briefing",
          line: "Because the CEO is preparing for investors, forecast predictability is likely top of mind—can I send you two benchmark charts in the next five minutes you can drop straight into the briefing?",
          trustDelta: 12,
          tensionDelta: -12,
          score: 89,
          skills: { CHL: 4, DIS: 3, SHK: 4 },
          coachNote: "Turns an interruption into strategic relevance by helping the buyer shine with their CEO."
        },
        {
          id: "opt-ceo-stall",
          tag: "Rushed Discount Pitch",
          title: "Throw in a Quick 15% Discount to Close Fast",
          line: "Before you answer the CEO, if you verbally sign off right now I can knock 15% off the annual fee!",
          trustDelta: -9,
          tensionDelta: 10,
          score: 44,
          skills: { PRC: -4, EAS: -2 },
          coachNote: "Desperate discounting under time pressure erodes authority and triggers scepticism."
        }
      ];
    }

    // General Live Shock / Outside Incident options
    if ((shock || inc) && turn <= 3) {
      var activeLabel = inc ? inc.label : shock.label;
      return [
        {
          id: "opt-contain-challenger",
          tag: "Challenger Containment",
          title: "Own Shock + Quantify Cost of Inaction",
          line: "I hear the urgency on " + activeLabel + ". Let's put an executive SLA & 30-day risk-mitigation milestone in writing today—because delaying the broader " + cfg.dealBand + " transformation costs 3x more in operational leakage than the short-term shock.",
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
              : "Let's pause commercial pressure for ten minutes and align your operations leads on a zero-disruption stabilisation plan so every team feels protected."),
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
          line: "To make up for " + activeLabel + ", I can ask our VP for an immediate 15% price cut if you'll keep us in the process.",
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
          coachNote: "Premature pitching triggers buyer scepticism—especially with analytical or senior stakeholders."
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
          coachNote: "Textbook executive give-get: defends unit economics while solving cash-flow friction creatively."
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
        title: "Test Mobiliser Commitment Directly",
        line: "If we solve the governance clause tomorrow, are you personally ready to champion this at Monday's Executive Committee—or is there an unspoken blocker we should bring into this room right now?",
        trustDelta: 10,
        tensionDelta: -7,
        score: 88,
        skills: { CLS: 4, CHL: 4, DIS: 3 },
        coachNote: "Courageous executive qualification separates true Mobilisers from polite Talkers before quarter-end."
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
    if ((session.activeCurveball || session.activeIncident) && /(acknowledge|own|root cause|stabilis|stabiliz|mitigat|sla|incident|plan|contain|resilience)/.test(lower)) {
      trustDelta += 6; tensionDelta -= 7; score += 9; skills.SHK += 5;
      notes.push("Composed shock containment");
    }

    // Empathy check when Son / Family Sick Call is active
    if (session.activeIncident && session.activeIncident.id === "son_sick") {
      if (/(son|family|fever|go|pause|reschedule|health|take care|sorry to hear|hope he|look after)/.test(lower)) {
        trustDelta += 9; tensionDelta -= 12; score += 14; skills.EAS += 5; skills.SHK += 4;
        notes.push("Authentic empathy during family emergency");
      } else {
        trustDelta -= 9; tensionDelta += 10; score -= 18; skills.EAS -= 3;
        notes.push("Missed human empathy moment—always acknowledge a sick child before business");
      }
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
      trustDelta: clamp(trustDelta, -14, 16),
      tensionDelta: clamp(tensionDelta, -19, 16),
      score: clamp(score, 30, 97),
      skills: skills,
      coachNote: notes.length ? notes.join(" · ") + "." : "Solid professional tone—sharpen with quantified business impact and a concrete mutual next step."
    };
  }

  function generateBuyerReply(session, evalRes, reaction) {
    var cfg = session.config;
    var sub = resolveSubArchetype(cfg);
    var mood = CHARACTER_MOODS[session.currentMood] || CHARACTER_MOODS.calm;
    var nextTurn = session.turn + 1;
    var highTrust = session.trust >= 68;
    var highTension = session.tension >= 66;

    if (reaction && reaction.walkoutRisk) {
      return "Wait a moment—I am genuinely considering ending this meeting right here. " +
        (reaction.triggerId === "technical_bluff"
          ? "Do not bluff technical governance in front of my committee."
          : "That approach undermines credibility with Finance.") +
        " Give me concrete, verifiable proof on your next sentence or we wrap up early.";
    }

    if (session.activeIncident && session.activeIncident.id === "son_sick" && evalRes.score >= 82) {
      return "Thank you—genuinely. Not many vendors read the room like a human being. Send that concise brief tonight and I will personally prioritise our Thursday follow-up.";
    }

    if (nextTurn > session.maxTurns) {
      if (session.trust >= 66 && session.tension <= 54) {
        return mood.replyPrefix + "That is the sharpest executive framing we've heard all quarter. Send the Mutual Action Plan and SLA annex tonight—I'll personally walk our CFO through sign-off tomorrow morning.";
      }
      if (session.trust >= 50) {
        return mood.replyPrefix + "You recovered solid ground today. We're not signing yet, but I'll hold Procurement for 72 hours while our teams validate the phased business case you outlined.";
      }
      return mood.replyPrefix + "I still don't see enough proof to overrule Finance and Procurement. Let's pause here and revisit next quarter if your commercial structure changes.";
    }

    if ((session.activeCurveball || session.activeIncident) && evalRes.score >= 80) {
      var label = session.activeIncident ? session.activeIncident.label : session.activeCurveball.label;
      return mood.replyPrefix + "Fair—I respect how you handled " + label + ". As " + sub.name + ", if you put that SLA and phased payback structure on one page, how do we stop Procurement inserting a 60-day break clause?";
    }

    if (highTension || evalRes.score < 60) {
      return mood.replyPrefix + "That still sounds like vendor talk. My CFO is looking at a " + cfg.discountPressure + "% budget squeeze and a competitor sitting " + cfg.competitorLowball + "% cheaper. Give me hard downside protection or we stall this.";
    }

    if (highTrust) {
      return mood.replyPrefix + "Now we're talking executive reality. That directly addresses my biggest blind spot. Walk me through how we lock Legal, Finance, and Operations into a clean sign-off timeline without losing momentum.";
    }

    return mood.replyPrefix + "Interesting point for a " + cfg.stage + " review—yet remember my focus (" + sub.tagline + "). How do you de-risk the first 90 days without discounting the core licence?";
  }

  function applyTurnResponse(session, choiceOrText) {
    if (session.completed) return null;

    var baseEval = typeof choiceOrText === "string"
      ? scoreFreeTextResponse(session, choiceOrText)
      : Object.assign({}, choiceOrText);

    // Evaluate Manager-configured Avatar Reaction Profile
    var reaction = evaluateAvatarReaction(session, baseEval.line, baseEval);
    var combinedTrustDelta = baseEval.trustDelta + (reaction ? reaction.trustDelta : 0);
    var combinedTensionDelta = baseEval.tensionDelta + (reaction ? reaction.tensionDelta : 0);
    var combinedScore = clamp(baseEval.score + (reaction ? reaction.scoreDelta : 0), 25, 99);

    session.trust = clamp(session.trust + combinedTrustDelta, 5, 99);
    session.tension = clamp(session.tension + combinedTensionDelta, 5, 99);
    session.turnScores.push(combinedScore);

    // Update live 4-dimension coaching metrics for Mentor Monitor & Surprise Agent
    updateSessionMetricsFromTurn(session, baseEval.line, Object.assign({}, baseEval, { score: combinedScore }), reaction);

    // If a Human Mentor or Surprise Agent twist was pending, record Seller's Recovery Score
    var recoveredTwist = null;
    if (session.pendingTwistId && session.interventions && session.interventions.length) {
      for (var iv = session.interventions.length - 1; iv >= 0; iv--) {
        if (session.interventions[iv].id === session.pendingTwistId) {
          session.interventions[iv].recoveryScore = combinedScore;
          session.interventions[iv].resolvedTurn = session.turn;
          recoveredTwist = session.interventions[iv];
          break;
        }
      }
      session.pendingTwistId = null;
    }

    if (reaction) {
      session.currentMood = reaction.newMood;
      session.config.characterMood = reaction.newMood;
      session.lastReactionCue = reaction.cue;
      session.lastReactionTrigger = reaction;
    } else {
      // Natural mood drift from trust/tension
      var driftMood = session.tension >= 72 ? "defensive" : (session.trust >= 70 && session.tension <= 44 ? "enthusiastic" : (session.tension >= 54 ? "sceptical" : "calm"));
      session.currentMood = driftMood;
      session.config.characterMood = driftMood;
      session.lastReactionCue = CHARACTER_MOODS[driftMood].cue;
      session.lastReactionTrigger = null;
    }

    for (var i = 0; i < SKILL_KEYS.length; i++) {
      var k = SKILL_KEYS[i];
      if (baseEval.skills && baseEval.skills[k]) {
        session.skillGains[k] = (session.skillGains[k] || 0) + baseEval.skills[k];
      }
    }

    var fullCoachNote = baseEval.coachNote + (reaction ? " [Avatar Reaction: " + reaction.triggerLabel + " → " + reaction.optionLabel + "]" : "");

    session.transcript.push({
      role: "rep",
      turn: session.turn,
      speaker: "You (Rep · " + cap(session.repEasi) + ")",
      text: baseEval.line,
      trustDelta: combinedTrustDelta,
      tensionDelta: combinedTensionDelta,
      turnScore: combinedScore,
      coachNote: fullCoachNote,
      reactionCue: reaction ? reaction.cue : ""
    });

    var buyerReply = generateBuyerReply(session, Object.assign({}, baseEval, { score: combinedScore }), reaction);
    var isFinal = session.turn >= session.maxTurns;

    session.transcript.push({
      role: "buyer",
      turn: isFinal ? session.maxTurns : session.turn + 1,
      speaker: isFinal
        ? session.config.characterName + " · Final Verdict"
        : buildSpeakerLabel(session.config),
      text: buyerReply
    });

    session.lastCoachCue = fullCoachNote;

    if (isFinal) {
      session.completed = true;
    } else {
      session.turn += 1;
    }

    return {
      evalRes: Object.assign({}, baseEval, {
        trustDelta: combinedTrustDelta,
        tensionDelta: combinedTensionDelta,
        score: combinedScore
      }),
      reaction: reaction,
      recoveredTwist: recoveredTwist,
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
    var sub = resolveSubArchetype(cfg);
    var shock = session.activeIncident || session.activeCurveball;
    var shockClause = shock ? "around " + shock.label : "in " + cfg.stage;

    if (session.activeIncident && session.activeIncident.id === "son_sick") {
      return [
        {
          code: "A",
          badgeClass: "wwad-badge-a",
          archetype: "Master A · Executive Humanist",
          focus: "Empathy First + Clean Governance Reset",
          line: "Please go straight to your son—nothing in this deck matters more than family. I will send a three-bullet note tonight so you don't have to remember a thing, and let's reconnect for 15 minutes Thursday morning once he's better.",
          why: "Builds unforgettable executive trust; high-performing leaders never lose a deal by showing authentic human judgement.",
          expectedImpact: "Trust +16 · Tension -19 · EAS/SHK Surge"
        },
        {
          code: "B",
          badgeClass: "wwad-badge-b",
          archetype: "Master B · EASI-Adaptive Diplomat",
          focus: "Zero-Friction Continuity (" + bEasi.name + ")",
          line: "Please take care of your son right now. With your permission, I'll share the conservative one-page payback model with your deputy so Finance isn't blocked while you focus 100% on home.",
          why: "Respects personal crisis while preventing unnecessary administrative stall across the wider committee.",
          expectedImpact: "Trust +13 · Tension -14 · EAS/CLS Surge"
        },
        {
          code: "C",
          badgeClass: "wwad-badge-c",
          archetype: "Master C · Executive Closer",
          focus: "60-Second Anchor & Respectful Exit",
          line: "Go look after your family—I wish your son a fast recovery. Let's lock a quick 10-minute checkpoint Thursday at 09:30 to confirm whether Finance has any open questions. Take care today.",
          why: "Combines genuine warmth with calm calendar stewardship so the deal stays cleanly on track.",
          expectedImpact: "Trust +14 · Tension -15 · CLS/SHK Surge"
        }
      ];
    }

    return [
      {
        code: "A",
        badgeClass: "wwad-badge-a",
        archetype: "Master A · Challenger Master",
        focus: "Constructive Tension vs " + sub.name,
        line: "Before we debate " + (shock ? shock.label : "pricing concessions") + ", look at the hidden Cost of Inaction: across comparable " + cfg.dealBand + " teams, delaying this decision one quarter erodes 12–15% in forecast slippage—far exceeding any short-term discount. Let's quantify that gap together right now.",
        why: "Shifts the boardroom frame from 'vendor fee' to 'unmanaged executive downside,' breaking inertia without discounting.",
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
        why: "Eliminates " + cap(session.repEasi) + "-to-" + bEasi.name + " communication friction by speaking directly in " + cfg.characterName + "'s native decision dialect.",
        expectedImpact: "Trust +14 · Tension -15 · EAS/SHK Surge"
      },
      {
        code: "C",
        badgeClass: "wwad-badge-c",
        archetype: "Master C · Executive Closer",
        focus: "CFO Economics, Risk-Reversal & MAP",
        line: "We won't cut core ACV or accept an open break clause—instead, let's tie a 90-day adoption SLA to a 36-month phased ramp and lock a 3-step Mutual Action Plan: CFO validation Tuesday, Legal redlines Thursday, and Board sign-off Friday.",
        why: "Protects gross margin, neutralises lowball competitors via give-get structure, and secures verifiable calendar control.",
        expectedImpact: "Trust +12 · Tension -11 · CLS/PRC Surge"
      }
    ];
  }

  /* --------------------------------------------------------------------------
   * 100% On-Device CRM CSV Row Anonymiser & Case Replicator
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

    var lines = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var rowLine = lines.length > 1 && /company|account|email|stage|amount/i.test(lines[0]) ? lines[1] : lines[0];

    var scrubbedItems = [];
    var safeText = rowLine;

    safeText = safeText.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, function (m) {
      scrubbedItems.push({ type: "Email PII", original: m, replacement: "[REDACTED-EMAIL]" });
      return "[REDACTED-EMAIL]";
    });

    safeText = safeText.replace(/(?:\+?\d[\d\s\-()]{7,}\d)/g, function (m) {
      if (/^\d{5,9}$/.test(m.trim())) return m;
      scrubbedItems.push({ type: "Phone PII", original: m.trim(), replacement: "[REDACTED-PHONE]" });
      return "[REDACTED-PHONE]";
    });

    var cols = safeText.split(",").map(function (c) { return c.trim().replace(/^["']|["']$/g, ""); });

    var anonId = "ENT-" + simpleHashCode(rowLine);
    var anonCompany = "Anonymised Enterprise " + anonId;
    if (cols.length >= 1 && cols[0] && !/\[REDACTED/.test(cols[0]) && !/^\d/.test(cols[0])) {
      scrubbedItems.push({ type: "Company Name", original: cols[0], replacement: anonCompany });
      cols[0] = anonCompany;
    }

    for (var i = 1; i < Math.min(cols.length, 4); i++) {
      var val = cols[i];
      if (/^[A-Z][a-zA-Z\-']+\s+[A-Z][a-zA-Z\-']+$/.test(val) &&
          !/^(Negotiate|Solution|Discovery|Renewal|Closed|Enterprise|Nordic)/i.test(val)) {
        scrubbedItems.push({ type: "Person Name", original: val, replacement: "[REDACTED-PERSON]" });
        cols[i] = "[REDACTED-PERSON]";
      }
    }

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
    var subArchetype = "sceptic";
    var signalFlags = [];

    if (/p1|outage|bug|incident|downtime/.test(lower)) {
      curveballId = "p1_outage";
      distribution = "kappa";
      hostility = 8;
      subArchetype = "blocker";
      signalFlags.push("P1 Escalation");
    }
    if (/discount|price|margin|cheaper|lowball|competitor/.test(lower)) {
      if (curveballId === "capex_freeze") curveballId = "competitor_lowball";
      discountPressure = 25;
      competitorLowball = 25;
      buyerEasi = "red";
      subArchetype = "go_getter";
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

    var subObj = CHALLENGER_SUB_ARCHETYPES[subArchetype] || CHALLENGER_SUB_ARCHETYPES.sceptic;
    var sanitizedNotes = cols.slice(4).join(" · ").replace(/£|\$|€/g, "").replace(/[0-9]{5,}/g, dealBand);
    var anonymizedCase = {
      id: "crm-scrub-" + Date.now(),
      title: anonCompany,
      dealBand: dealBand,
      signal: signalFlags.join(" · "),
      stage: stage,
      buyerEasi: buyerEasi,
      challenger: subObj.group,
      subArchetype: subObj.id,
      characterName: subObj.defaultName,
      characterRole: subObj.defaultRole,
      avatarStyle: subObj.defaultAvatarStyle,
      characterMood: subObj.defaultMood,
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
    CHALLENGER_SUB_ORDER: CHALLENGER_SUB_ORDER,
    CHALLENGER_SUB_ARCHETYPES: CHALLENGER_SUB_ARCHETYPES,
    AVATAR_STYLES: AVATAR_STYLES,
    CHARACTER_MOODS: CHARACTER_MOODS,
    REACTION_INTENSITIES: REACTION_INTENSITIES,
    REACTION_TRIGGERS: REACTION_TRIGGERS,
    OUTSIDE_INCIDENTS: OUTSIDE_INCIDENTS,
    MENTOR_WHISPER_PRESETS: MENTOR_WHISPER_PRESETS,
    MENTOR_BOOKMARK_PRESETS: MENTOR_BOOKMARK_PRESETS,
    CHAOS_AGENT_LEVELS: CHAOS_AGENT_LEVELS,
    AutonomousDirectorAgent: AutonomousDirectorAgent,
    OUTLIER_DISTRIBUTIONS: OUTLIER_DISTRIBUTIONS,
    CURVEBALL_LIBRARY: CURVEBALL_LIBRARY,
    CRM_CASES: CRM_CASES,
    FIFA_SKILL_GAMES: FIFA_SKILL_GAMES,
    SKILL_KEYS: SKILL_KEYS,
    SKILL_LABELS: SKILL_LABELS,
    createDefaultReactionProfile: createDefaultReactionProfile,
    getSubArchetypeForGroup: getSubArchetypeForGroup,
    addSessionIntervention: addSessionIntervention,
    addSessionWhisper: addSessionWhisper,
    addSessionBookmark: addSessionBookmark,
    computeFriction: computeFriction,
    computeStressIndex: computeStressIndex,
    encodeStressConfig: encodeStressConfig,
    decodeStressConfig: decodeStressConfig,
    createDefaultFifaProfile: createDefaultFifaProfile,
    computeOVR: computeOVR,
    getFifaTier: getFifaTier,
    applyDrillToFifaProfile: applyDrillToFifaProfile,
    createSession: createSession,
    updateSessionCharacter: updateSessionCharacter,
    setSessionMood: setSessionMood,
    injectOutsideIncident: injectOutsideIncident,
    injectCurveball: injectCurveball,
    evaluateAvatarReaction: evaluateAvatarReaction,
    getTacticalOptions: getTacticalOptions,
    applyTurnResponse: applyTurnResponse,
    getWhatWouldABCDo: getWhatWouldABCDo,
    scrubCrmRow: scrubCrmRow
  };
})(typeof window !== "undefined" ? window : globalThis);
