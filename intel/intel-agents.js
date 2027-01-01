/* ============================================================================
 * Helmsman Vision — intel-agents.js
 * Client-Side 5-Agent Cybernetic Active Intelligence Orchestrator Engine:
 *   Agent 01: News & RSS Scanner (External Wires + Internal Support/Finance)
 *   Agent 02: Account & Champion Matcher (6 Anonymized Enterprise CRM Accounts)
 *   Agent 03: Jazz Channel Subscription Filter & 2-Pass Cybernetic Validation Gate
 *   Agent 04: Pain (Save Money) / Gain (Growth) / Black Swan Classification Brain
 *   Agent 05: Peer Suggestor, HITL Outreach Drafter & VR Skills Gym #stress= Linker
 *   + Self-Learning Channel Weight Calibration & HITL Audit Trail (Zero PII)
 * ============================================================================ */
(function (global) {
  "use strict";

  /* --------------------------------------------------------------------------
   * Canonical Anonymized Enterprise CRM Portfolio (Aligned with ../gym-vr/)
   * -------------------------------------------------------------------------- */
  var CRM_ACCOUNTS = [
    {
      id: "acct-nordic-industrial-a",
      name: "Nordic Industrial Enterprise A",
      sector: "Heavy Manufacturing & Steel",
      region: "Nordics",
      dealBand: "£1.5M–£2.0M",
      exposureMid: 1.75,
      stage: "Negotiate to Win",
      championRole: "VP Supply Chain",
      buyerEasi: "blue",
      challenger: "blocker",
      distribution: "weibull",
      keywords: ["nordic", "steel", "industrial", "capex", "factory", "plant", "tariff", "energy", "machinery"]
    },
    {
      id: "acct-northern-logistics-b",
      name: "Northern Logistics Group B",
      sector: "Freight & Cold-Chain Logistics",
      region: "Northern Europe",
      dealBand: "£2.0M–£2.5M",
      exposureMid: 2.25,
      stage: "Negotiate to Win",
      championRole: "Chief Operating Officer",
      buyerEasi: "red",
      challenger: "blocker",
      distribution: "kappa",
      keywords: ["logistics", "freight", "shipping", "supply chain", "port", "fleet", "outage", "p1", "dispatch", "coo"]
    },
    {
      id: "acct-dach-manufacturing-c",
      name: "DACH Manufacturing C",
      sector: "Precision Engineering",
      region: "DACH",
      dealBand: "£2.0M–£2.5M",
      exposureMid: 2.25,
      stage: "Discovery",
      championRole: "Plant Operations Director",
      buyerEasi: "green",
      challenger: "talker",
      distribution: "lognormal",
      keywords: ["dach", "germany", "manufacturing", "automotive", "automation", "works council", "expansion", "oem"]
    },
    {
      id: "acct-benelux-maritime-d",
      name: "Benelux Maritime D",
      sector: "Maritime & Port Infrastructure",
      region: "Benelux",
      dealBand: "£1.2M–£1.6M",
      exposureMid: 1.4,
      stage: "Negotiate to Win",
      championRole: "SVP Commercial Fleet",
      buyerEasi: "red",
      challenger: "talker",
      distribution: "kappa",
      keywords: ["maritime", "benelux", "vessel", "port", "rotterdam", "lowball", "competitor", "rival", "pricing", "fx"]
    },
    {
      id: "acct-uk-finserv-e",
      name: "UK FinServ Infrastructure E",
      sector: "Regulated Financial Services",
      region: "UK & Ireland",
      dealBand: "£1.8M–£2.2M",
      exposureMid: 2.0,
      stage: "Renewal Defence",
      championRole: "Head of Risk Governance",
      buyerEasi: "blue",
      challenger: "mobilizer",
      distribution: "weibull",
      keywords: ["uk", "bank", "finserv", "fca", "ai act", "audit", "compliance", "regulatory", "legal", "gdpr", "rate", "ecb", "boe"]
    },
    {
      id: "acct-nordic-energy-f",
      name: "Nordic Energy Grid F",
      sector: "Clean Energy & Grid Systems",
      region: "Nordics",
      dealBand: "£2.5M–£3.0M",
      exposureMid: 2.75,
      stage: "Solution Proposed",
      championRole: "EVP Grid Transformation",
      buyerEasi: "yellow",
      challenger: "mobilizer",
      distribution: "lognormal",
      keywords: ["energy", "grid", "wind", "solar", "green", "subsidy", "grant", "eu", "transformation", "growth", "acquisition"]
    }
  ];

  /* --------------------------------------------------------------------------
   * Jazz Channel Catalog (External & Internal Signal Streams)
   * -------------------------------------------------------------------------- */
  var CHANNELS = [
    {
      id: "reuters_global",
      label: "Reuters & Global News",
      scope: "External",
      description: "Global macro wires, industrial earnings, M&A, and executive announcements.",
      defaultEnabled: true,
      defaultWeight: 1.0
    },
    {
      id: "fx_markets",
      label: "Financial Markets & FX",
      scope: "External",
      description: "Central bank policy shocks, EUR/GBP/SEK swings, credit & capex indices.",
      defaultEnabled: true,
      defaultWeight: 1.0
    },
    {
      id: "eu_legal",
      label: "EU Legal & Regulatory",
      scope: "External",
      description: "EU AI Act deadlines, CSRD reporting mandates, procurement & trade tariffs.",
      defaultEnabled: true,
      defaultWeight: 1.0
    },
    {
      id: "champion_moves",
      label: "Champion Job Changes",
      scope: "External · CRM",
      description: "Promotions, board appointments, and executive departures across target accounts.",
      defaultEnabled: true,
      defaultWeight: 1.05
    },
    {
      id: "competitor_moves",
      label: "Competitor Moves",
      scope: "External",
      description: "Rival price hikes, lowball campaigns, service outages, and leadership churn.",
      defaultEnabled: true,
      defaultWeight: 1.0
    },
    {
      id: "support_finance",
      label: "Support & Finance Alerts",
      scope: "Internal",
      description: "P1 pilot incidents, invoice disputes, SLA telemetry spikes, and renewal friction.",
      defaultEnabled: true,
      defaultWeight: 1.05
    }
  ];

  /* --------------------------------------------------------------------------
   * Executive Role Lenses (Re-weights Edge Relevance by Decision Role)
   * -------------------------------------------------------------------------- */
  var ROLE_LENSES = {
    cso_cro: {
      id: "cso_cro",
      label: "CSO / CRO",
      subtitle: "Prioritises Black Swans, £2M+ forecast risk, and board-level macro shifts.",
      categoryBoosts: { black_swan: 8, pain: 5, gain: 3, champion: 4, good_story: 1 }
    },
    regional_mgr: {
      id: "regional_mgr",
      label: "Regional Manager",
      subtitle: "Prioritises late-stage deal stalls, competitor lowballs, and coaching triggers.",
      categoryBoosts: { pain: 6, champion: 6, black_swan: 5, gain: 3, good_story: 2 }
    },
    sales_rep: {
      id: "sales_rep",
      label: "Sales Rep",
      subtitle: "Prioritises immediate buyer triggers, champion promotions, and warm outreach hooks.",
      categoryBoosts: { champion: 7, gain: 6, pain: 5, good_story: 5, black_swan: 3 }
    },
    cmo_marketing: {
      id: "cmo_marketing",
      label: "CMO / Marketing",
      subtitle: "Prioritises Good Stories, industry benchmarks, EU regulatory narratives, and growth signals.",
      categoryBoosts: { good_story: 8, gain: 7, black_swan: 4, pain: 2, champion: 2 }
    }
  };

  /* --------------------------------------------------------------------------
   * Category Definitions
   * -------------------------------------------------------------------------- */
  var CATEGORIES = {
    pain: {
      id: "pain",
      label: "Pain · Save Money",
      shortLabel: "Pain · Save Money",
      macroType: "pain"
    },
    gain: {
      id: "gain",
      label: "Gain · Growth",
      shortLabel: "Gain · Growth",
      macroType: "gain"
    },
    champion: {
      id: "champion",
      label: "Champion Move",
      shortLabel: "Champion Move",
      macroType: "gain"
    },
    black_swan: {
      id: "black_swan",
      label: "Black Swan",
      shortLabel: "Black Swan",
      macroType: "pain"
    },
    good_story: {
      id: "good_story",
      label: "Good Story",
      shortLabel: "Good Story",
      macroType: "gain"
    }
  };

  /* --------------------------------------------------------------------------
   * Initial Curated Signal Pool (Rich, Grounded, Anonymized)
   * -------------------------------------------------------------------------- */
  var INITIAL_SIGNALS = [
    {
      id: "sig-init-01",
      headline: "Nordic Industrial Peer Index signals 14% Q4 Capex Tightening amid Energy Spread",
      source: "Reuters Nordic Wire",
      channel: "fx_markets",
      category: "pain",
      baseEdge: 88,
      validationScore: 95,
      validationPass: 2,
      validationDetail: "Cross-verified across Nordic PMI release, SEK industrial swap curve, and Q3 capex filings.",
      accountId: "acct-nordic-industrial-a",
      minutesAgo: 6,
      whyNow: "CFO committees across Nordic heavy manufacturing are freezing discretionary capex unless projects prove sub-9-month payback. Repositioning from capital purchase to self-funding opex efficiency protects the £1.5M–£2.0M deal before Friday's investment board.",
      peerSuggestor: {
        performer: "Top Performer A (Nordic Enterprise)",
        proof: "Won £1.8M under a Q4 capex freeze using this exact angle",
        angle: "Lead with a 90-day opex-funded pilot wave that captures 11% hidden margin leakage before any multi-year capital release."
      },
      draft: {
        subject: "Protecting Q4 EBITDA under Nordic capex tightening — 90-day self-funding path",
        body: "Hi [VP Supply Chain],\n\nSaw this morning's Nordic industrial capex guidance tightening across the sector. Rather than asking your CFO to approve a full capital tranche right now, I prepared a 1-page sensitivity model showing how Wave 1 self-funds inside 90 days out of operational variance savings.\n\nCan we spend 12 minutes Thursday reviewing the downside math ahead of your steering review?\n\nBest regards,\n[Your Name]",
        callOpener: "I saw the Q4 Nordic capex tightening bulletin this morning and didn't want your team stuck defending a traditional capital request—can I walk you through a 90-day opex structure your CFO can approve this month?"
      },
      vrScenario: {
        hostility: 8,
        discountPressure: 20,
        competitorLowball: 15,
        timerSeconds: 60,
        curveballText: "Breaking Intel: Nordic Industrial capex tightening just triggered a 14% Q4 freeze. Your Blue CFO demands a self-funding 90-day payback model or freezes this £1.75M deal until next fiscal year."
      },
      tags: ["Capex Freeze", "EBITDA", "Nordics"]
    },
    {
      id: "sig-init-02",
      headline: "Black Swan Alert: Emergency EU Freight Corridor Rerouting & Port Congestion Spike (+38% Delay)",
      source: "Reuters Logistics & Maritime Desk",
      channel: "reuters_global",
      category: "black_swan",
      baseEdge: 94,
      validationScore: 97,
      validationPass: 2,
      validationDetail: "2nd-pass corroborated via European Port Authority telemetry and live North Sea AIS transit indices.",
      accountId: "acct-northern-logistics-b",
      minutesAgo: 14,
      whyNow: "A sudden 38% North Sea transit delay immediately invalidates static quarterly dispatch plans and amplifies penalty risk across Northern Logistics Group B's cold-chain SLA contracts. Immediate executive outreach positions Helmsman Vision as the crisis-response radar.",
      peerSuggestor: {
        performer: "Top Performer B (Northern Europe)",
        proof: "Accelerated a £2.2M Negotiate-to-Win cycle by 3 weeks during a logistics disruption",
        angle: "Offer an immediate 48-hour 'Has The World Changed?' scenario overlay on their live dispatch SLA risk—zero sales pitch, pure executive utility."
      },
      draft: {
        subject: "Urgent North Sea transit disruption (+38% delay) — 48-hour SLA risk briefing",
        body: "Hi [Chief Operating Officer],\n\nWith North Sea corridor delays spiking 38% this morning, your dispatch teams are likely absorbing cascading SLA exposure. We ran a rapid Weibull tail-risk template for cold-chain routes so you can see where contract penalties concentrate over the next 14 days.\n\nHappy to share the 3-slide executive briefing today—no commercial agenda, just decision clarity.\n\nBest regards,\n[Your Name]",
        callOpener: "Given this morning's 38% North Sea corridor delay spike, I put together a quick 14-day SLA exposure brief for your operations team—worth 10 minutes today before the weekend dispatch schedule locks?"
      },
      vrScenario: {
        hostility: 9,
        discountPressure: 25,
        competitorLowball: 20,
        timerSeconds: 60,
        curveballText: "BLACK SWAN: North Sea freight corridors just spiked +38% in transit delays while your pilot shows a P1 telemetry warning. The Red COO gives you 60 seconds to prove executive accountability without cutting ACV."
      },
      tags: ["Black Swan", "Supply Chain", "SLA Risk"]
    },
    {
      id: "sig-init-03",
      headline: "Champion Move: Former Mobilizer Appointed EVP of Grid Transformation at Nordic Energy Grid F",
      source: "Executive Registry & Board Wire",
      channel: "champion_moves",
      category: "champion",
      baseEdge: 91,
      validationScore: 94,
      validationPass: 1,
      validationDetail: "Verified via official corporate governance filing and Nordic corporate registry update.",
      accountId: "acct-nordic-energy-f",
      minutesAgo: 23,
      whyNow: "A proven internal sponsor who previously championed analytics-led forecasting just took executive ownership of a £2.5M–£3.0M grid modernisation mandate. First-90-day executives establish strategic vendor anchors within their first 30 days.",
      peerSuggestor: {
        performer: "Top Performer C (Strategic Accounts)",
        proof: "Closed £2.4M expansion within 45 days of a Champion executive promotion",
        angle: "Congratulate sincerely without pitching; offer a tailored 'First 90-Day Executive Visibility Brief' mapped to their new board KPIs."
      },
      draft: {
        subject: "Congratulations on the EVP Grid Transformation appointment — 90-day executive brief",
        body: "Hi [EVP Grid Transformation],\n\nWarm congratulations on stepping into the EVP Grid Transformation seat—well deserved after your results on regional forecasting last year.\n\nAs you shape your first 90-day priorities for the board, I'd love to share a concise benchmark on how peer European grid operators de-risked multi-year expansion pipelines without adding reporting drag.\n\nLet me know if a brief coffee or 15-minute sync next week works.\n\nBest regards,\n[Your Name]",
        callOpener: "Congratulations on the new EVP mandate—knowing how intense the first 30 days with the board are, I wanted to share a 2-page peer benchmark on grid transformation KPIs with zero pitch attached."
      },
      vrScenario: {
        hostility: 6,
        discountPressure: 15,
        competitorLowball: 15,
        timerSeconds: 90,
        curveballText: "Breaking Intel: Your champion just stepped into the EVP Grid Transformation seat, but the new Board wants visible 90-day wins before approving £2.75M. Re-anchor the expansion narrative now."
      },
      tags: ["Champion Move", "Grid Modernisation", "Expansion"]
    },
    {
      id: "sig-init-04",
      headline: "EU AI Act Enforcement Timeline Clarified: Mandatory Human-in-the-Loop Audit Trails for Commercial AI",
      source: "EU Official Regulatory Bulletin",
      channel: "eu_legal",
      category: "gain",
      baseEdge: 85,
      validationScore: 98,
      validationPass: 2,
      validationDetail: "Validated against EU AI Office published compliance schedule and UK/EU financial governance guidance.",
      accountId: "acct-uk-finserv-e",
      minutesAgo: 37,
      whyNow: "UK FinServ Infrastructure E's Risk Committee is scrutinizing autonomous AI tools during their £1.8M–£2.2M renewal. Helmsman Vision's strict HITL audit trail and coaching-only architecture turns regulatory scrutiny into a decisive renewal advantage over 'black-box' competitors.",
      peerSuggestor: {
        performer: "Top Performer A (Regulated FinServ)",
        proof: "Eliminated a 60-day procurement break-clause and won a 3-year £2.1M renewal",
        angle: "Hand the Head of Risk Governance a pre-built EU AI Act Human-Oversight Compliance Checklist they can drop directly into their Risk Committee pack."
      },
      draft: {
        subject: "EU AI Act human-oversight guidance — ready-to-use Risk Committee appendix",
        body: "Hi [Head of Risk Governance],\n\nFollowing today's EU AI Act clarification on mandatory human-in-the-loop auditability, I pulled together a 2-page compliance appendix mapping Helmsman Vision's zero-autonomous-send architecture directly to your Risk Committee's governance rubric.\n\nThis should make defending the multi-year renewal—and removing Procurement's break-clause—far simpler on Monday.\n\nBest regards,\n[Your Name]",
        callOpener: "Today's EU AI Act oversight bulletin actually strengthens your renewal case—I built a 2-page governance appendix your Risk Committee can sign off on directly. Want me to send it over before Procurement meets?"
      },
      vrScenario: {
        hostility: 6,
        discountPressure: 15,
        competitorLowball: 15,
        timerSeconds: 90,
        curveballText: "Breaking Intel: New EU AI Act human-oversight audit rules just landed on the Risk Committee's desk during your £2.0M renewal. Procurement wants a 60-day break-clause unless you prove audited governance."
      },
      tags: ["EU AI Act", "Compliance", "Renewal Defence"]
    },
    {
      id: "sig-init-05",
      headline: "Incumbent Rival Raises Enterprise Renewal Tiers 18% While Suffering 6-Hour Reporting Outage",
      source: "Competitor Intelligence Wire",
      channel: "competitor_moves",
      category: "good_story",
      baseEdge: 82,
      validationScore: 91,
      validationPass: 2,
      validationDetail: "Corroborated via public status-page incident postmortem and 2 anonymised enterprise pricing notices.",
      accountId: "acct-benelux-maritime-d",
      minutesAgo: 51,
      whyNow: "Benelux Maritime D was tempted by an incumbent's short-term lowball discount, but the rival's stealth 18% renewal escalator and reliability outage expose severe hidden 3-year TCO risk. Ideal warm 'Good Story' comparison for the SVP Commercial Fleet.",
      peerSuggestor: {
        performer: "Top Performer B (Maritime & Industrial)",
        proof: "Reversed a 30% competitor lowball and closed £1.45M at full ACV",
        angle: "Never bash the rival—share the 3-year TCO & uptime benchmark calmly and ask: 'Where is the price-cap protection in their Year-2 renewal clause?'"
      },
      draft: {
        subject: "3-year TCO note ahead of Benelux Maritime vendor decision",
        body: "Hi [SVP Commercial Fleet],\n\nWith your procurement review wrapping up this week, I wanted to share one quick TCO checkpoint: several European fleet operators renewing with legacy incumbents this quarter saw 18% Year-2 fee escalators after introductory discounts expired.\n\nHappy to walk through our locked 3-year rate guarantee and 99.95% uptime SLA side-by-side in 10 minutes.\n\nBest regards,\n[Your Name]",
        callOpener: "Before Procurement locks in the incumbent's Year-1 discount, have they confirmed whether the 18% Year-2 escalator clause circulating in the market applies to your contract?"
      },
      vrScenario: {
        hostility: 8,
        discountPressure: 30,
        competitorLowball: 30,
        timerSeconds: 60,
        curveballText: "Breaking Intel: The incumbent offered a 30% Year-1 lowball to Benelux Maritime D despite quietly raising Year-2 renewals 18% after an outage. Defend full ACV against a skeptical Red buyer."
      },
      tags: ["Competitor Move", "TCO", "Margin Defence"]
    },
    {
      id: "sig-init-06",
      headline: "DACH Industrial Automation Grant (€420M Fund) Opens for Mid-Market Precision Manufacturers",
      source: "EU Industrial Growth Feed",
      channel: "eu_legal",
      category: "gain",
      baseEdge: 79,
      validationScore: 93,
      validationPass: 1,
      validationDetail: "Verified via German Federal Economic Ministry & EU Digital Industry portal notice.",
      accountId: "acct-dach-manufacturing-c",
      minutesAgo: 68,
      whyNow: "DACH Manufacturing C has been stalled 28 days due to internal budget hesitation and works-council caution. A co-funded automation modernisation grant provides non-dilutive budget and a compelling positive catalyst to re-engage the Plant Operations Director.",
      peerSuggestor: {
        performer: "Top Performer C (DACH Manufacturing)",
        proof: "Re-awakened a 30-day stalled £2.1M Discovery deal in 72 hours",
        angle: "Frame the grant as a zero-disruption pilot subsidy that protects operations staff bandwidth while funding executive visibility."
      },
      draft: {
        subject: "New €420M DACH industrial modernisation grant — relevant to Q4 plant roadmap",
        body: "Hi [Plant Operations Director],\n\nThought of your operations team immediately when the €420M DACH digital manufacturing grant window opened this morning—especially since qualifying analytics programs can offset initial rollout effort without straining plant headcount.\n\nWould it help if I sent a 1-page eligibility summary for your next leadership huddle?\n\nBest regards,\n[Your Name]",
        callOpener: "I know your plant teams are protecting bandwidth right now, so I didn't call to push a timeline—a new €420M DACH modernisation grant just opened that could co-fund a low-friction pilot."
      },
      vrScenario: {
        hostility: 5,
        discountPressure: 10,
        competitorLowball: 10,
        timerSeconds: 0,
        curveballText: "Breaking Intel: A €420M DACH grant just opened, creating a growth window, yet DACH Manufacturing C's Green Plant Director fears works-council friction and rollout overload. Re-ignite stalled Discovery."
      },
      tags: ["Growth Grant", "DACH", "Stall Recovery"]
    },
    {
      id: "sig-init-07",
      headline: "Internal Telemetry Alert: Pilot Latency Threshold Breached (Ticket #4812) at Northern Logistics B",
      source: "Internal Support & Finance Bus",
      channel: "support_finance",
      category: "pain",
      baseEdge: 90,
      validationScore: 99,
      validationPass: 2,
      validationDetail: "Real-time cross-check between P1 Support Queue, Engineering RCA log, and CRM Deal Stage (Negotiate to Win).",
      accountId: "acct-northern-logistics-b",
      minutesAgo: 19,
      whyNow: "Waiting for the customer to escalate P1 Ticket #4812 during final redlines destroys executive trust. Proactive transparency paired with an engineering remediation ETA converts operational friction into proof of partnership maturity.",
      peerSuggestor: {
        performer: "Top Performer B (Enterprise Closers)",
        proof: "Saved a £2.4M deal after a sandbox incident by calling the COO 20 minutes before their review",
        angle: "Call first with root-cause ownership, exact fix timestamp, and an automated SLA safeguard—never offer panicked price discounts."
      },
      draft: {
        subject: "Proactive executive update: Pilot Ticket #4812 root-cause & fix verified",
        body: "Hi [Chief Operating Officer],\n\nBefore your steering review begins, I wanted to flag transparently that our telemetry caught a latency spike in your sandbox environment (Ticket #4812). Engineering isolated the queue bottleneck and deployed the patch within 38 minutes—zero data loss.\n\nI have our VP Engineering available for a 5-minute walkthrough if helpful so your team has full confidence heading into sign-off.\n\nBest regards,\n[Your Name]",
        callOpener: "I'm calling proactively before your review—our monitoring caught Pilot Ticket #4812, engineering has already deployed the fix, and I wanted to give you the verified root-cause timeline directly."
      },
      vrScenario: {
        hostility: 9,
        discountPressure: 25,
        competitorLowball: 15,
        timerSeconds: 60,
        curveballText: "Breaking Internal Alert: P1 Support Ticket #4812 stalled pilot telemetry 48 hours before contract signature at Northern Logistics Group B. Contain the Red COO without giving up a 25% discount."
      },
      tags: ["P1 Alert", "Support Telemetry", "Trust Defence"]
    }
  ];

  /* --------------------------------------------------------------------------
   * Streaming Pool for Live Scans & 15s Real-Time Auto-Scan (Endless Realistic Variety)
   * -------------------------------------------------------------------------- */
  var LIVE_STREAM_POOL = [
    {
      headline: "EUR/SEK FX Volatility Hits 18-Month High Following Surprise Nordic Central Bank Commentary",
      source: "Reuters FX & Rates Desk",
      channel: "fx_markets",
      category: "black_swan",
      baseEdge: 91,
      validationScore: 95,
      validationPass: 2,
      validationDetail: "2nd-pass corroborated across ECB reference rates, OMX Nordic industrials, and FX desk spreads.",
      accountId: "acct-nordic-industrial-a",
      whyNow: "Sudden currency swings squeeze cross-border procurement budgets for Nordic Industrial Enterprise A. Offering multi-currency billing certainty and a fast-payback cost-control wave differentiates immediately.",
      peerSuggestor: {
        performer: "Top Performer A (Nordic Enterprise)",
        proof: "Protected £1.6M ACV during a 6% FX swing by locking local-currency milestone billing",
        angle: "Bring CFO-ready FX sensitivity math showing how operational forecast accuracy offsets 3x the currency variance."
      },
      draft: {
        subject: "Navigating today's EUR/SEK swing — protecting forecast & margin visibility",
        body: "Hi [VP Supply Chain],\n\nWith EUR/SEK volatility jumping to an 18-month high today, cross-border margin planning just got markedly harder. We modelled a local-currency phased option so your finance team removes FX uncertainty while accelerating margin protection in Q4.\n\nWorth a brief 10-minute look tomorrow morning?\n\nBest regards,\n[Your Name]",
        callOpener: "Today's EUR/SEK move puts sudden pressure on Q4 import margins—I put together a quick local-currency phasing option so your CFO doesn't have to absorb FX drag on top of capex scrutiny."
      },
      vrScenario: {
        hostility: 8,
        discountPressure: 20,
        competitorLowball: 15,
        timerSeconds: 60,
        curveballText: "BLACK SWAN FX SHOCK: EUR/SEK hit an 18-month volatility peak this morning. Nordic Industrial Enterprise A's CFO demands a 20% price cut to offset currency exposure."
      },
      tags: ["FX Shock", "Black Swan", "EBITDA"]
    },
    {
      headline: "Customer Success Milestone: Peer Maritime Operator Cuts Forecast Variance 41% in 60 Days",
      source: "Internal Good Stories Wire",
      channel: "reuters_global",
      category: "good_story",
      baseEdge: 83,
      validationScore: 96,
      validationPass: 1,
      validationDetail: "Audited anonymised deployment benchmark signed off by Value Engineering.",
      accountId: "acct-benelux-maritime-d",
      whyNow: "Concrete peer proof from an analogous European maritime fleet counters competitor lowball claims with audited ROI velocity—especially potent for commercial executives demanding hard proof.",
      peerSuggestor: {
        performer: "Top Performer B (Benelux)",
        proof: "Won £1.5M head-to-head RFP using an anonymised 60-day peer variance benchmark",
        angle: "Lead with the 41% variance reduction outcome first, then invite their team to test the same diagnostic on 20 live deals."
      },
      draft: {
        subject: "Good story from European maritime: 41% forecast variance drop in 60 days",
        body: "Hi [SVP Commercial Fleet],\n\nThought you'd appreciate a concrete peer result we just validated: a European maritime operator cut late-stage forecast variance by 41% in their first 60 days—paying back the annual platform investment before Quarter 2 closed.\n\nHappy to share the anonymised 1-page breakdown before your final vendor scorecard.\n\nBest regards,\n[Your Name]",
        callOpener: "We just audited a 60-day benchmark from a peer European maritime fleet—41% reduction in late-stage forecast slippage. Mind if I send over the 1-page math before your CFO compares vendor bids?"
      },
      vrScenario: {
        hostility: 7,
        discountPressure: 25,
        competitorLowball: 25,
        timerSeconds: 60,
        curveballText: "Breaking Intel: You have a verified 41% maritime peer benchmark, yet Benelux Maritime D's Red buyer insists on matching a 25% rival lowball today."
      },
      tags: ["Good Story", "Maritime", "ROI Benchmark"]
    },
    {
      headline: "CFO Transition Notice: Interim CFO Appointed at DACH Manufacturing C Ahead of Q1 Audit",
      source: "Corporate Governance Wire",
      channel: "champion_moves",
      category: "champion",
      baseEdge: 87,
      validationScore: 93,
      validationPass: 2,
      validationDetail: "2nd-pass verified via Bundesanzeiger registry filing and executive press notice.",
      accountId: "acct-dach-manufacturing-c",
      minutesAgo: 2,
      whyNow: "An interim CFO stepping in before Q1 audit immediately scrutinizes stalled evaluations for quick EBITDA wins and audit cleanliness. Re-engaging now with a crisp Cost-of-Inaction brief beats waiting until budget lock.",
      peerSuggestor: {
        performer: "Top Performer C (DACH Enterprise)",
        proof: "Converted a stalled £2.3M account into executive sponsorship during a CFO handover",
        angle: "Equip your Plant Operations Director with a CFO-ready 1-page audit & payback memo so they look proactive to the new Interim CFO."
      },
      draft: {
        subject: "Supporting your Q1 briefing for the new Interim CFO",
        body: "Hi [Plant Operations Director],\n\nSaw the announcement of your Interim CFO appointment ahead of Q1 audit. Transitions like this usually trigger an immediate review of operational visibility and payback timelines.\n\nI drafted a 1-page executive summary tailored to finance priorities so you can present a low-disruption, self-funding case if it comes up next week.\n\nBest regards,\n[Your Name]",
        callOpener: "With an Interim CFO stepping in ahead of Q1 audit, I wanted to help you stay ahead of the inevitable ROI review—I built a 1-page finance brief tailored for your operations roadmap."
      },
      vrScenario: {
        hostility: 7,
        discountPressure: 15,
        competitorLowball: 10,
        timerSeconds: 60,
        curveballText: "Breaking Intel: An Interim CFO just took over at DACH Manufacturing C ahead of Q1 audit and wants to cancel all stalled Discovery initiatives unless you prove hard downside ROI."
      },
      tags: ["Champion Move", "CFO Transition", "DACH"]
    },
    {
      headline: "Internal Finance Alert: Multi-Year Renewal Invoice Query Flagged on UK FinServ Infrastructure E",
      source: "Internal Support & Finance Bus",
      channel: "support_finance",
      category: "pain",
      baseEdge: 86,
      validationScore: 98,
      validationPass: 1,
      validationDetail: "Directly verified from ERP billing exception queue linked to active Renewal Defence account.",
      accountId: "acct-uk-finserv-e",
      whyNow: "Unresolved billing friction during Renewal Defence hands Procurement ammunition to demand punitive break-clauses. Resolving the seat-reconciliation query proactively signals high-trust governance.",
      peerSuggestor: {
        performer: "Top Performer A (UK FinServ)",
        proof: "Protected £2.0M renewal & expanded 14% by resolving a billing discrepancy proactively",
        angle: "Own the reconciliation cleanly, deliver an audited utilisation ledger, and transition directly to multi-year volume tier benefits."
      },
      draft: {
        subject: "Proactive reconciliation complete — UK FinServ utilisation & renewal schedule",
        body: "Hi [Head of Risk Governance],\n\nOur finance operations monitor flagged a minor seat-reconciliation query on your current billing schedule. Rather than letting it slow down your renewal review, we audited utilisation line-by-line and prepared a clean credit-adjusted schedule for Procurement.\n\nWould you like me to review the 1-page reconciliation with you before we send it to AP?\n\nBest regards,\n[Your Name]",
        callOpener: "Our internal finance alert caught a minor seat-reconciliation item on your account—we already audited and cleaned it up so Procurement has zero friction heading into renewal sign-off."
      },
      vrScenario: {
        hostility: 7,
        discountPressure: 15,
        competitorLowball: 15,
        timerSeconds: 90,
        curveballText: "Breaking Internal Alert: A billing reconciliation discrepancy just surfaced right before UK FinServ Infrastructure E's £2.0M renewal committee. Defend renewal scope and remove the 60-day break-clause."
      },
      tags: ["Finance Alert", "Renewal Defence", "Governance"]
    },
    {
      headline: "Nordic Clean Grid Investment Package Approved: €1.8B Capex Acceleration Through 2027",
      source: "Reuters Energy & Infrastructure",
      channel: "reuters_global",
      category: "gain",
      baseEdge: 89,
      validationScore: 96,
      validationPass: 2,
      validationDetail: "2nd-pass corroborated against Nordic Energy Ministry release and grid operator capex outlook.",
      accountId: "acct-nordic-energy-f",
      whyNow: "Fresh €1.8B public-private infrastructure funding dramatically expands Nordic Energy Grid F's execution scope—creating immediate urgency for portfolio-wide deal and supplier intelligence.",
      peerSuggestor: {
        performer: "Top Performer C (Nordic Energy)",
        proof: "Expanded a £1.8M proposal to £2.8M multi-region scope following a national grid funding release",
        angle: "Connect the €1.8B rollout acceleration directly to executive board visibility: faster capital deployment demands real-time variance radar."
      },
      draft: {
        subject: "€1.8B Nordic grid acceleration — scaling executive visibility across Wave 1–3",
        body: "Hi [EVP Grid Transformation],\n\nWith this morning's €1.8B Nordic grid investment approval, deployment velocity across regional projects is set to double. I updated our proposed rollout roadmap to include a phased multi-region governance layer so your executive committee tracks capital milestones cleanly from Day 1.\n\nCan we align on the expanded scope during Thursday's review?\n\nBest regards,\n[Your Name]",
        callOpener: "Congratulations on the €1.8B Nordic grid funding approval—that likely accelerates your 2026–2027 milestones significantly. I put together a quick view on keeping board visibility tight as volume doubles."
      },
      vrScenario: {
        hostility: 6,
        discountPressure: 15,
        competitorLowball: 20,
        timerSeconds: 60,
        curveballText: "Breaking Intel: €1.8B Nordic grid funding just accelerated timelines 2x, and a rival vendor is pitching a stripped-down tool at 20% less. Lock in the £2.75M expansion with the Yellow Mobilizer."
      },
      tags: ["Grid Modernisation", "Growth", "Nordics"]
    },
    {
      headline: "Competitor Discontinues Regional European Support Desk — Shifts Mid-Tier Accounts to Automated Bots",
      source: "Competitor Intelligence Wire",
      channel: "competitor_moves",
      category: "pain",
      baseEdge: 84,
      validationScore: 92,
      validationPass: 2,
      validationDetail: "Corroborated via customer transition memo and European regional restructuring announcement.",
      accountId: "acct-nordic-industrial-a",
      whyNow: "European industrial buyers value accountable human partnership—especially during mission-critical quarter-end reviews. A rival's shift to bot-only support strengthens Helmsman Vision's human-in-the-loop differentiation.",
      peerSuggestor: {
        performer: "Top Performer A (Nordic Enterprise)",
        proof: "Displaced a legacy incumbent on £1.7M contract using guaranteed executive SLA support",
        angle: "Highlight Helmsman Vision's dedicated regional onboarding & human-in-the-loop governance as an operational risk shield."
      },
      draft: {
        subject: "Human-in-the-loop support guarantee vs. automated support shifts",
        body: "Hi [VP Supply Chain],\n\nWith several legacy software vendors moving European enterprise customers to automated support tiers this week, I wanted to confirm in writing that our proposal includes dedicated regional onboarding and direct human escalation SLAs.\n\nHappy to attach the SLA schedule to your procurement pack today.\n\nBest regards,\n[Your Name]",
        callOpener: "You may have seen your incumbent vendor restructuring European support to automated queues—I wanted to make sure our written human-escalation SLA guarantee is front and centre for your committee."
      },
      vrScenario: {
        hostility: 7,
        discountPressure: 20,
        competitorLowball: 15,
        timerSeconds: 60,
        curveballText: "Breaking Intel: A major competitor just cut European human support desks, yet Nordic Industrial Enterprise A's Blocker CFO still pushes for a 20% fee reduction. Trade SLA certainty for full ACV."
      },
      tags: ["Competitor Move", "Human-in-the-Loop", "SLA"]
    }
  ];

  /* --------------------------------------------------------------------------
   * Simulated Noisy Items Blocked by Agent 03 (Jazz Channel Noise Gate)
   * -------------------------------------------------------------------------- */
  var NOISY_SAMPLES = [
    "Generic SaaS conference press release (Edge 28 · Blocked)",
    "Unverified social rumour on consumer retail stock (Edge 31 · Blocked)",
    "Broad market daily wrap without account exposure (Edge 39 · Blocked)",
    "Duplicate RSS syndication of prior week's commentary (Edge 22 · Blocked)",
    "Low-relevance regional sports sponsorship announcement (Edge 19 · Blocked)",
    "Unconfirmed blog speculation lacking 2nd-pass source (Edge 42 · Blocked)"
  ];

  /* --------------------------------------------------------------------------
   * Utility Functions & Base64URL Codec (100% Compatible with ../gym-vr/)
   * -------------------------------------------------------------------------- */
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function toUtf8Bytes(str) {
    var encoded = encodeURIComponent(str);
    var bytes = [];
    for (var i = 0; i < encoded.length; i++) {
      var ch = encoded.charAt(i);
      if (ch === "%") {
        bytes.push(parseInt(encoded.slice(i + 1, i + 3), 16));
        i += 2;
      } else {
        bytes.push(encoded.charCodeAt(i));
      }
    }
    return bytes;
  }

  function base64EncodeBytes(bytes) {
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var out = "";
    for (var i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i];
      var b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
      var b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
      var triplet = (b0 << 16) | (b1 << 8) | b2;
      out += chars.charAt((triplet >> 18) & 63);
      out += chars.charAt((triplet >> 12) & 63);
      out += i + 1 < bytes.length ? chars.charAt((triplet >> 6) & 63) : "=";
      out += i + 2 < bytes.length ? chars.charAt(triplet & 63) : "=";
    }
    return out;
  }

  /**
   * Matches ../gym-vr/vr-coach-engine.js decodeStressConfig(hashStr) EXACTLY.
   * Produces a Base64URL string suitable for `../gym-vr/#stress=<encoded>`.
   */
  function encodeStressShare(cfg) {
    var validStages = ["Discovery", "Solution Proposed", "Negotiate to Win", "Renewal Defence"];
    var validEasi = ["red", "yellow", "green", "blue"];
    var validChallenger = ["blocker", "talker", "mobilizer"];
    var validDist = ["normal", "lognormal", "weibull", "kappa"];
    var validTimers = [0, 30, 60, 90];

    var payload = {
      t: String(cfg.title || "Intel Breaking Shock").slice(0, 72),
      s: validStages.indexOf(cfg.stage) >= 0 ? cfg.stage : "Negotiate to Win",
      e: validEasi.indexOf(cfg.buyerEasi) >= 0 ? cfg.buyerEasi : "blue",
      c: validChallenger.indexOf(cfg.challenger) >= 0 ? cfg.challenger : "blocker",
      h: clamp(Number(cfg.hostility || 7), 1, 10),
      d: clamp(Number(cfg.discountPressure || 20), 0, 40),
      l: clamp(Number(cfg.competitorLowball || 15), 0, 40),
      tm: validTimers.indexOf(Number(cfg.timerSeconds)) >= 0 ? Number(cfg.timerSeconds) : 60,
      o: validDist.indexOf(cfg.distribution) >= 0 ? cfg.distribution : "weibull",
      cb: String(cfg.curveballId || "custom"),
      ct: String(cfg.customCurveballText || "").slice(0, 220)
    };

    var json = JSON.stringify(payload);
    var b64;
    if (typeof global.btoa === "function") {
      b64 = global.btoa(unescape(encodeURIComponent(json)));
    } else {
      b64 = base64EncodeBytes(toUtf8Bytes(json));
    }
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function buildVrGymUrl(signal) {
    var acct = getAccountById(signal.accountId);
    var vr = signal.vrScenario || {};
    var isBlackSwan = signal.category === "black_swan";
    var encoded = encodeStressShare({
      title: (acct ? acct.name : "Enterprise Account") + " · Intel Drill",
      stage: acct ? acct.stage : "Negotiate to Win",
      buyerEasi: acct ? acct.buyerEasi : "blue",
      challenger: acct ? acct.challenger : "blocker",
      hostility: vr.hostility != null ? vr.hostility : (isBlackSwan ? 9 : 7),
      discountPressure: vr.discountPressure != null ? vr.discountPressure : (signal.category === "pain" || isBlackSwan ? 20 : 15),
      competitorLowball: vr.competitorLowball != null ? vr.competitorLowball : 15,
      timerSeconds: vr.timerSeconds != null ? vr.timerSeconds : (isBlackSwan ? 60 : 90),
      distribution: isBlackSwan ? "kappa" : (acct ? acct.distribution : "weibull"),
      curveballId: "custom",
      customCurveballText: vr.curveballText || ("Breaking Intel: " + signal.headline + ". Re-anchor executive value for " + (acct ? acct.name : "this account") + " without conceding core ACV.")
    });
    return "../gym-vr/#stress=" + encoded;
  }

  function getAccountById(id) {
    for (var i = 0; i < CRM_ACCOUNTS.length; i++) {
      if (CRM_ACCOUNTS[i].id === id) return CRM_ACCOUNTS[i];
    }
    return CRM_ACCOUNTS[0];
  }

  function getChannelById(id) {
    for (var i = 0; i < CHANNELS.length; i++) {
      if (CHANNELS[i].id === id) return CHANNELS[i];
    }
    return CHANNELS[0];
  }

  /* --------------------------------------------------------------------------
   * Agent 02 + Agent 04 + Agent 05: Custom Breaking News Processor
   * Processes ANY arbitrary executive headline typed by a user in real time!
   * -------------------------------------------------------------------------- */
  function matchAccountForHeadline(headline, forcedAccountId) {
    if (forcedAccountId && forcedAccountId !== "auto") {
      return getAccountById(forcedAccountId);
    }
    var lower = String(headline || "").toLowerCase();
    var bestAcct = CRM_ACCOUNTS[0];
    var bestHits = -1;
    for (var i = 0; i < CRM_ACCOUNTS.length; i++) {
      var acct = CRM_ACCOUNTS[i];
      var hits = 0;
      for (var k = 0; k < acct.keywords.length; k++) {
        if (lower.indexOf(acct.keywords[k]) >= 0) hits++;
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestAcct = acct;
      }
    }
    return bestAcct;
  }

  function classifyHeadline(headline, sourceChannel) {
    var lower = String(headline || "").toLowerCase();

    var blackSwanTerms = ["black swan", "crisis", "shock", "war", "embargo", "bankrupt", "collapse", "emergency", "tariff", "strike", "50bp", "rate hike", "surge", "disruption", "crash", "sanction"];
    var painTerms = ["cut", "freeze", "capex", "layoff", "downturn", "outage", "p1", "bug", "delay", "loss", "margin", "cost", "drop", "fine", "audit", "debt", "inflation", "squeeze", "decline", "recession"];
    var championTerms = ["promoted", "appointed", "ceo", "cfo", "coo", "vp", "svp", "leaves", "departs", "resigns", "joins", "hired", "board", "champion", "sponsor"];
    var goodStoryTerms = ["won", "milestone", "award", "record", "benchmark", "case study", "success", "raises fees", "price hike"];
    var gainTerms = ["growth", "grant", "funding", "expansion", "invest", "acquisition", "launches", "ai act", "regulation", "mandate", "subsidy", "approved", "record revenue"];

    function hasAny(arr) {
      for (var i = 0; i < arr.length; i++) {
        if (lower.indexOf(arr[i]) >= 0) return true;
      }
      return false;
    }

    if (hasAny(blackSwanTerms)) return "black_swan";
    if (sourceChannel === "champion_moves" || hasAny(championTerms)) return "champion";
    if (hasAny(painTerms) || sourceChannel === "support_finance") return "pain";
    if (hasAny(goodStoryTerms)) return "good_story";
    if (hasAny(gainTerms)) return "gain";
    return sourceChannel === "competitor_moves" ? "pain" : "gain";
  }

  function processBreakingNewsEvent(input) {
    var rawHeadline = String((input && input.headline) || "").trim();
    if (!rawHeadline) {
      rawHeadline = "Nordic Steel Corp announces 15% capex cut across Q4 operations";
    }
    var channelId = (input && input.channel && getChannelById(input.channel).id) || "reuters_global";
    var sourceLabel = (input && input.sourceLabel) || getChannelById(channelId).label;
    var acct = matchAccountForHeadline(rawHeadline, input && input.accountId);
    var category = classifyHeadline(rawHeadline, channelId);

    // Deterministic high-edge scoring for breaking injected events
    var baseEdge = category === "black_swan" ? 95 : (category === "pain" ? 91 : (category === "champion" ? 90 : 86));
    var valScore = category === "black_swan" ? 96 : 93;

    var whyNowMap = {
      black_swan: "Macro shock alert affecting " + acct.name + " (" + acct.dealBand + ", " + acct.stage + "). Executive priorities just shifted overnight — immediate 'Has The World Changed?' briefing protects pipeline velocity and positions your team as a trusted radar.",
      pain: "Direct cost/risk pressure hitting " + acct.name + " (" + acct.dealBand + "). Buyers in " + acct.stage + " freeze traditional spend under this trigger unless you reframe immediately around fast payback, EBITDA defence, and self-funding execution.",
      gain: "Strategic growth catalyst for " + acct.name + " (" + acct.dealBand + "). Capital and executive focus are actively opening — move now to anchor Helmsman Vision to the newly funded KPIs before competitors react.",
      champion: "Executive stakeholder shift connected to " + acct.name + " (" + acct.dealBand + "). Leadership transitions reset internal political capital inside 30 days — re-anchor your sponsor or equip them with a board-ready brief immediately.",
      good_story: "High-leverage proof point relevant to " + acct.name + " (" + acct.dealBand + "). Use this narrative to reinforce long-term TCO, reliability, and human-in-the-loop governance without sounding defensive."
    };

    var peerMap = {
      black_swan: {
        performer: "Top Performer A (Crisis Playbook)",
        proof: "Retained £2.1M deal during a sudden macro shock with zero ACV concession",
        angle: "Deliver a 3-bullet impact briefing within 2 hours and propose a phased 90-day risk containment wave."
      },
      pain: {
        performer: "Top Performer A (Nordic Enterprise)",
        proof: "Won £1.6M despite a 15% capex freeze using opex-funded payback math",
        angle: "Acknowledge the budget squeeze head-on, quantify Cost of Inaction, and offer a self-funding Wave 1 structure."
      },
      gain: {
        performer: "Top Performer C (Strategic Growth)",
        proof: "Expanded proposal value 35% by tying directly to new board growth mandates",
        angle: "Map the announcement straight to their 90-day executive scorecard and propose a Mutual Action Plan."
      },
      champion: {
        performer: "Top Performer B (Executive Threading)",
        proof: "Accelerated close by 24 days following a senior executive move",
        angle: "Send a crisp, zero-pitch executive briefing tailored to their new mandate and ask for a 12-minute alignment sync."
      },
      good_story: {
        performer: "Top Performer B (Value Defence)",
        proof: "Defeated a 25% rival lowball using verified peer outcomes",
        angle: "Share the concise TCO story neutrally and invite Finance to compare 3-year total risk."
      }
    };

    var subjectPrefix = category === "black_swan"
      ? "Executive impact brief"
      : (category === "pain" ? "Protecting Q4 ROI amid" : "Strategic note on");

    var shortHeadline = rawHeadline.length > 68 ? rawHeadline.slice(0, 65) + "..." : rawHeadline;

    var draft = {
      subject: subjectPrefix + ": " + shortHeadline,
      body: "Hi [" + acct.championRole + "],\n\nFollowing the breaking update — \"" + rawHeadline + "\" — I immediately modelled how this impacts your " + acct.stage + " priorities at " + acct.name + ".\n\n" +
        (category === "pain" || category === "black_swan"
          ? "Rather than letting budget or operational pressure stall momentum, we structured a self-funding 90-day risk-mitigation path that protects EBITDA without heavy upfront capex."
          : "This creates a clear window to accelerate your Q4/Q1 KPIs with audited human-in-the-loop governance from Day 1.") +
        "\n\nCan we spend 10 minutes tomorrow reviewing the 1-page briefing?\n\nBest regards,\n[Your Name]",
      callOpener: "I saw the breaking news — \"" + shortHeadline + "\" — and built a 1-page impact view for " + acct.name + " so your team stays ahead of the board conversation. Worth 10 minutes today?"
    };

    var curveballText = "Breaking News Shock: " + rawHeadline + ". As " + acct.championRole + " at " + acct.name + " (" + acct.dealBand + "), challenge the rep to justify moving forward now without a steep discount.";

    var nowId = "sig-live-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
    return {
      id: nowId,
      headline: rawHeadline,
      source: sourceLabel + " · Live Inject",
      channel: channelId,
      category: category,
      baseEdge: baseEdge,
      validationScore: valScore,
      validationPass: 2,
      validationDetail: "2nd-pass cybernetic validation completed: entity matched to " + acct.name + ", macro sentiment scored, and HITL outreach drafted.",
      accountId: acct.id,
      createdAt: Date.now(),
      minutesAgo: 0,
      isNew: true,
      isCustomInjected: true,
      whyNow: whyNowMap[category],
      peerSuggestor: peerMap[category],
      draft: draft,
      vrScenario: {
        hostility: category === "black_swan" ? 9 : (category === "pain" ? 8 : 6),
        discountPressure: category === "pain" || category === "black_swan" ? 20 : 15,
        competitorLowball: 15,
        timerSeconds: category === "black_swan" ? 60 : 90,
        curveballText: curveballText.slice(0, 220)
      },
      tags: ["Live Breaking", CATEGORIES[category].shortLabel, acct.region]
    };
  }

  /* --------------------------------------------------------------------------
   * Agent 03: Edge Scoring & Jazz Channel Evaluation
   * -------------------------------------------------------------------------- */
  function computeEffectiveEdge(signal, state) {
    var role = ROLE_LENSES[state.role] || ROLE_LENSES.cso_cro;
    var chWeight = (state.channelWeights && state.channelWeights[signal.channel]) || 1.0;
    var roleBoost = (role.categoryBoosts && role.categoryBoosts[signal.category]) || 0;

    // Check custom topic subscriptions
    var matchedTopics = [];
    var haystack = (signal.headline + " " + signal.whyNow + " " + (signal.tags || []).join(" ")).toLowerCase();
    var topics = state.customTopics || [];
    for (var i = 0; i < topics.length; i++) {
      var t = String(topics[i] || "").trim();
      if (t && haystack.indexOf(t.toLowerCase()) >= 0) {
        matchedTopics.push(t);
      }
    }

    var topicBoost = matchedTopics.length > 0 ? Math.min(8, matchedTopics.length * 5) : 0;
    var valBonus = signal.validationPass >= 2 ? 2 : 0;
    var raw = Math.round(signal.baseEdge * chWeight + roleBoost * 0.65 + topicBoost + valBonus);
    var score = clamp(raw, 35, 99);

    return {
      score: score,
      matchedTopics: matchedTopics,
      channelWeight: chWeight
    };
  }

  function evaluateFeed(signals, state) {
    var delivered = [];
    var filteredByChannel = 0;
    var filteredByThreshold = 0;
    var dismissedCount = 0;
    var enrichedCount = 0;

    var enabledChannels = state.enabledChannels || {};
    var threshold = Number(state.edgeThreshold || 68);
    var dismissedIds = state.dismissedIds || {};

    for (var i = 0; i < signals.length; i++) {
      var sig = signals[i];
      if (dismissedIds[sig.id]) {
        dismissedCount++;
        continue;
      }
      if (enabledChannels[sig.channel] === false) {
        filteredByChannel++;
        continue;
      }
      var evalRes = computeEffectiveEdge(sig, state);
      if (evalRes.score < threshold) {
        filteredByThreshold++;
        continue;
      }
      if (sig.validationPass >= 2) enrichedCount++;
      delivered.push(Object.assign({}, sig, {
        effectiveEdge: evalRes.score,
        matchedTopics: evalRes.matchedTopics,
        account: getAccountById(sig.accountId),
        channelMeta: getChannelById(sig.channel),
        vrUrl: buildVrGymUrl(sig)
      }));
    }

    // Sort: custom injected / newest first if equal edge, otherwise by recency + edge blend
    delivered.sort(function (a, b) {
      if (a.isNew && !b.isNew) return -1;
      if (!a.isNew && b.isNew) return 1;
      return b.effectiveEdge - a.effectiveEdge;
    });

    // Compute Pain vs Gain split
    var painCount = 0;
    var gainCount = 0;
    var blackSwans = [];
    var exposedMap = {};
    var totalExposure = 0;

    for (var j = 0; j < delivered.length; j++) {
      var d = delivered[j];
      var catMeta = CATEGORIES[d.category] || CATEGORIES.pain;
      if (catMeta.macroType === "pain") painCount++;
      else gainCount++;

      if (d.category === "black_swan") {
        blackSwans.push(d);
        if (d.account && !exposedMap[d.account.id]) {
          exposedMap[d.account.id] = true;
          totalExposure += d.account.exposureMid;
        }
      }
    }

    var totalDelivered = delivered.length;
    var painPct = totalDelivered > 0 ? Math.round((painCount / totalDelivered) * 100) : 50;
    var gainPct = totalDelivered > 0 ? (100 - painPct) : 50;

    var baseBlockedNoise = Number(state.noiseBlockedCount || 42) + filteredByChannel + filteredByThreshold;
    var totalRawScanned = baseBlockedNoise + totalDelivered + dismissedCount;
    var filterEfficiencyPct = totalRawScanned > 0 ? Math.round((baseBlockedNoise / totalRawScanned) * 100) : 0;

    return {
      delivered: delivered,
      counts: {
        totalDelivered: totalDelivered,
        filteredByChannel: filteredByChannel,
        filteredByThreshold: filteredByThreshold,
        dismissedCount: dismissedCount,
        enrichedCount: enrichedCount,
        noiseBlockedTotal: baseBlockedNoise,
        rawScannedTotal: totalRawScanned,
        filterEfficiencyPct: filterEfficiencyPct,
        painCount: painCount,
        gainCount: gainCount,
        painPct: painPct,
        gainPct: gainPct,
        blackSwanCount: blackSwans.length,
        blackSwanExposureMid: Math.round(totalExposure * 10) / 10
      },
      topBlackSwan: blackSwans.length > 0 ? blackSwans[0] : null
    };
  }

  /* --------------------------------------------------------------------------
   * Self-Learning Calibration Engine
   * -------------------------------------------------------------------------- */
  function applyFeedbackCalibration(state, signal, feedbackType) {
    var nextWeights = Object.assign({}, state.channelWeights);
    var ch = getChannelById(signal.channel);
    var currentW = Number(nextWeights[signal.channel] || 1.0);
    var logSummary = "";
    var updatedSignal = null;

    if (feedbackType === "spot_on") {
      var boosted = clamp(Math.round((currentW + 0.08) * 100) / 100, 0.65, 1.35);
      nextWeights[signal.channel] = boosted;
      logSummary = "Spot-On Edge · Boosted " + ch.label + " weight " + currentW.toFixed(2) + "x → " + boosted.toFixed(2) + "x";
    } else if (feedbackType === "too_noisy") {
      var damped = clamp(Math.round((currentW - 0.08) * 100) / 100, 0.65, 1.35);
      nextWeights[signal.channel] = damped;
      logSummary = "Too Noisy · Damped " + ch.label + " weight " + currentW.toFixed(2) + "x → " + damped.toFixed(2) + "x";
    } else if (feedbackType === "validate_deeper") {
      var newVal = clamp(Number(signal.validationScore || 90) + 4, 85, 99);
      updatedSignal = Object.assign({}, signal, {
        validationPass: 2,
        validationScore: newVal,
        validationDetail: "Deep 2nd-Pass Enrichment completed: cross-checked filings, peer CRM deal velocity, and executive risk exposure (" + newVal + "% confidence)."
      });
      logSummary = "Validate Deeper · 2nd-Pass enriched \"" + signal.headline.slice(0, 42) + "...\" (" + newVal + "%)";
    }

    return {
      channelWeights: nextWeights,
      logSummary: logSummary,
      updatedSignal: updatedSignal
    };
  }

  /* --------------------------------------------------------------------------
   * Default State Factory
   * -------------------------------------------------------------------------- */
  function createDefaultState() {
    var enabledChannels = {};
    var channelWeights = {};
    for (var i = 0; i < CHANNELS.length; i++) {
      enabledChannels[CHANNELS[i].id] = CHANNELS[i].defaultEnabled;
      channelWeights[CHANNELS[i].id] = CHANNELS[i].defaultWeight;
    }

    var now = Date.now();
    var seededSignals = INITIAL_SIGNALS.map(function (s) {
      return Object.assign({}, s, {
        createdAt: now - (s.minutesAgo || 5) * 60000
      });
    });

    return {
      role: "cso_cro",
      enabledChannels: enabledChannels,
      channelWeights: channelWeights,
      customTopics: ["Capex Freeze", "EU AI Act", "Grid Modernisation"],
      edgeThreshold: 68,
      activeCategory: "all",
      signals: seededSignals,
      streamCursor: 0,
      noiseBlockedCount: 44,
      approvedIds: {},
      dismissedIds: {},
      feedbackGiven: {},
      calibrationLog: [
        {
          id: "cal-init-1",
          timestamp: now - 18 * 60000,
          type: "spot_on",
          text: "Baseline Cybernetic Calibration · Champion Job Changes & Support Telemetry prioritised (1.05x)"
        }
      ],
      auditLog: [
        {
          id: "aud-init-1",
          timestamp: now - 25 * 60000,
          action: "SYSTEM GUARDRAIL",
          account: "All 6 CRM Accounts",
          detail: "Zero Autonomous Sends active · Human-in-the-Loop approval enforced"
        }
      ]
    };
  }

  function pullNextStreamSignal(streamCursor) {
    var idx = streamCursor % LIVE_STREAM_POOL.length;
    var template = LIVE_STREAM_POOL[idx];
    var cycle = Math.floor(streamCursor / LIVE_STREAM_POOL.length) + 1;
    var suffix = cycle > 1 ? " (Update #" + cycle + ")" : "";
    return {
      signal: Object.assign({}, template, {
        id: "sig-stream-" + Date.now() + "-" + idx,
        headline: template.headline + suffix,
        createdAt: Date.now(),
        minutesAgo: 0,
        isNew: true
      }),
      nextCursor: streamCursor + 1,
      noiseBlockedIncrement: 6 + (idx % 5),
      blockedSample: NOISY_SAMPLES[idx % NOISY_SAMPLES.length]
    };
  }

  /* --------------------------------------------------------------------------
   * Public Module Export
   * -------------------------------------------------------------------------- */
  var IntelAgents = {
    CRM_ACCOUNTS: CRM_ACCOUNTS,
    CHANNELS: CHANNELS,
    ROLE_LENSES: ROLE_LENSES,
    CATEGORIES: CATEGORIES,
    INITIAL_SIGNALS: INITIAL_SIGNALS,
    LIVE_STREAM_POOL: LIVE_STREAM_POOL,
    NOISY_SAMPLES: NOISY_SAMPLES,
    createDefaultState: createDefaultState,
    getAccountById: getAccountById,
    getChannelById: getChannelById,
    computeEffectiveEdge: computeEffectiveEdge,
    evaluateFeed: evaluateFeed,
    processBreakingNewsEvent: processBreakingNewsEvent,
    applyFeedbackCalibration: applyFeedbackCalibration,
    pullNextStreamSignal: pullNextStreamSignal,
    encodeStressShare: encodeStressShare,
    buildVrGymUrl: buildVrGymUrl
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = IntelAgents;
  }
  global.HelmsmanIntelAgents = IntelAgents;
})(typeof window !== "undefined" ? window : globalThis);
