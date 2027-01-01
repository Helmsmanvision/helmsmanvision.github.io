// ============================================================================
// Helmsman Vision — Product Scenarios, Recommender Triggers, Intelligence,
// 3x3 Stewardship Matrix, Skills Gym Roleplay, Campaigns & Demo Tour Script
// Grounded in docs/implementation-plan.md, USE CASE SPECIFICATION.xlsx & Rowland
// ============================================================================

window.HELMSMAN_SCENARIOS = {
  personas: {
    cso: {
      id: 'cso',
      label: 'CSO / CRO',
      name: 'Jørgen K. — Chief Sales Officer',
      subtitle: 'Global revenue steering, regional GAP intervention, macro overrides & manager stewardship',
      greeting: 'Good morning. Global weighted pipeline is at 89.3% of target (-£5.03M GAP). EUROPE is driving 66% of the shortfall while Global Accts is ahead (+£0.47M). Three forced decisions are ready for your sign-off.',
      checklistTitle: 'Board & Executive Weekly Readiness ("All Ducks in a Line")',
      checklist: [
        { id: 'c1', title: 'Review EUROPE -£3.34M GAP & approve Black Swan shipping macro recalibration', sub: 'Prevents premature quota pressure across DACH & Nordic teams', done: false },
        { id: 'c2', title: 'Approve line-manager reassignment for 2 flight-risk top performers', sub: 'Gartner Drag Index: 10× lower attrition when manager drag is resolved', done: false },
        { id: 'c3', title: 'Sign off £2.31M Nordic Negotiate-to-Win executive sponsor outreach (Account 12269)', sub: 'CRM ID 190111-0000035455 — closes within 14 days', done: true },
        { id: 'c4', title: 'Send praise recognition to Sales Rep 796 & Global Accts team (105.8% to plan)', sub: 'Last executive praise logged 29 days ago', done: false }
      ]
    },
    manager: {
      id: 'manager',
      label: 'Regional Manager',
      name: 'Henrik M. — EMEA Regional Director',
      subtitle: 'Team GAP diagnostics, rep coaching allocation, co-visit cadence & pre-CSO call checklist',
      greeting: 'Good morning. EUROPE sits at 78.0% of weighted target (-£3.34M). Helmsman separated macro headwinds from skill gaps: 2 reps need Skills Gym objection training, 1 stalled £2.49M deal needs your co-visit.',
      checklistTitle: 'Pre-1:1 With CSO — "All Ducks in a Line" Checklist',
      checklist: [
        { id: 'm1', title: 'Root cause ready for Opportunity 7772 (£2.49M, Account 2899) stalled 28 days', sub: 'AI sniffed CRM + Outlook: procurement requested security annex 9 days ago', done: false },
        { id: 'm2', title: 'Confirm co-visit schedule with Sales Rep 910 & Sales Rep 641 (only 1 co-visit in 45 days)', sub: 'Field coaching benchmark is 3+ co-visits/month for Medium performers', done: false },
        { id: 'm3', title: 'Review 5 Closed Lost records carrying phantom probability (£79.2k cleaned)', sub: 'Auto-hygiene draft queued for CRM writeback', done: true },
        { id: 'm4', title: 'Approve Skills Gym assignment: Challenger "Skeptic CFO" drill for 3 ramping reps', sub: 'Linked directly to Q4 Influence & Develop conversion bottleneck', done: false }
      ]
    },
    rep: {
      id: 'rep',
      label: 'Sales Rep',
      name: 'Mads L. — Enterprise AE (Sales Rep 796)',
      subtitle: 'Top 3 daily revenue actions, cross-department risk radar & 10-minute Skills Gym warm-up',
      greeting: 'Good morning. You have £2.31M in Negotiate to Win (Account 12269) and 2 urgent cross-department alerts from Support & Finance that CRM has not surfaced yet.',
      checklistTitle: 'Before Your 10:00 Status Call With Your Manager',
      checklist: [
        { id: 'r1', title: 'Address major software bug #4812 raised by Support on Account 12269 before negotiation call', sub: 'Dev & Support knew 18h ago — Helmsman alerted you before walking in blind', done: false },
        { id: 'r2', title: 'Follow up on New Software shipment delivered to Account 2899 (48h post-delivery window)', sub: 'Trigger #12: Goods Shipped -> high-conversion expansion check-in', done: false },
        { id: 'r3', title: 'Run 5-minute Skills Gym rehearsal against CFO "15% Budget Freeze" objection', sub: 'Your last Listening score was 84%; target 90% on price-pushback', done: false },
        { id: 'r4', title: 'Update Close Date on Opportunity 19179 (flagged ProbAnomaly: 80% in Qualified)', sub: 'Keeps forecast hygiene green without manual spreadsheet cleanup', done: true }
      ]
    },
    cmo: {
      id: 'cmo',
      label: 'CMO / Marketing',
      name: 'Sofie B. — Chief Marketing Officer',
      subtitle: 'One-unit Sales-Marketing pipeline, "8 campaigns / 5 not working" audit & dormant lead rescue',
      greeting: 'Good morning. Helmsman analysed all 8 active demand campaigns against actual closed-stage progression: 3 campaigns generate 84% of qualified pipeline, while 5 campaigns show <0.6× ROI and 41 dormant MQLs.',
      checklistTitle: 'Marketing ↔ Sales Alignment ("One Unit" Weekly Sync)',
      checklist: [
        { id: 'k1', title: 'Pause 5 underperforming campaigns & reallocate £142k to Nordic Executive Roundtables', sub: 'Projected +£3.8M weighted pipeline lift over 8 weeks', done: false },
        { id: 'k2', title: 'Escalate 41 dormant leads (>7 days untouched by Sales in Southern Europe)', sub: 'Trigger: Marketing lead-passing SLA breach detected', done: false },
        { id: 'k3', title: 'Boost registration for Copenhagen AI Sales Summit (tracking 31% behind target)', sub: 'Auto-drafted ping to EMEA Sales Director to nominate 15 target accounts', done: false },
        { id: 'k4', title: 'Shift ad copy on Pain-tagged accounts to "Cost & Automation" messaging', sub: '62% of Q4 enterprise signals currently classify as Pain (Save Money)', done: true }
      ]
    }
  },

  // Forced Binary HITL Actions per Persona (with evidence citations & ready drafts)
  actions: [
    {
      id: 'act-cso-1',
      personas: ['cso', 'manager'],
      urgency: 'urgent',
      ruleTag: 'Rule #11 • Regional GAP + Macro Override',
      impact: '£3.34M GAP at stake',
      title: 'EUROPE is 22% behind target — pause quota pressure & trigger targeted deal rescue',
      body: 'EUROPE weighted pipeline sits at £11.86M vs £15.20M target while Global Accts is at 105.8%. External Reuters/freight feeds show a 6-week enterprise capex pause across DACH industrial buyers. Standard pressure will spike rep burnout; Helmsman recommends a focused co-visit rescue on the top 4 stalled deals.',
      evidence: [
        { src: 'CRM Fixture', ref: 'EUROPE 78.0% (-£3.34M)' },
        { src: 'Reuters Macro', ref: 'DACH Capex Index -4.2% (Validity 96%)' },
        { src: 'Outlook/Teams', ref: '3 buyer pauses cited budget review' }
      ],
      optionA: 'Approve Rescue Plan & Notify EMEA Director',
      optionB: 'Keep Current Quota Cadence',
      draftSubject: 'EMEA Q4 Recalibration: Focus on Top 4 Stalled Deals (Macro Pause Detected)',
      draftTo: 'Henrik M. (EMEA Regional Director)',
      draftBody: `Hi Henrik,\n\nHelmsman flagged that EUROPE is currently at 78.0% of weighted plan (£11.86M vs £15.20M), largely correlated with a short-term industrial capex pause across DACH rather than pure rep effort.\n\nInstead of pushing flat call volume across the team, let's focus this week on:\n1. Executive co-visit on Opportunity 7772 (Account 2899, £2.49M — stalled 28 days in Influence & Develop).\n2. Shifting pitch framing from Growth to "Save Money / Automation ROI" on Pain-tagged DACH accounts.\n3. Enrolling 3 ramping reps in the 10-min Skills Gym CFO Pushback drill.\n\nCan we align for 15 minutes at 14:00 CET?\n\nBest,\nJørgen`
    },
    {
      id: 'act-cso-2',
      personas: ['cso'],
      urgency: 'warning',
      ruleTag: 'Rowland #2 • Top-Quartile Flight Risk (GDPR-Safe)',
      impact: '£10.46M Pipeline Retention',
      title: 'Top-quartile performer (Sales Rep 803) shows disengagement & manager-drag cluster',
      body: 'Sales Rep 803 holds £10.46M open pipeline and consistently hits quota, but subordinate behavioural signals (zero manager co-visits in 60 days, 40% drop in internal collaboration, 2 peers in same pod showing identical drag) indicate flight risk. Replacing an enterprise rep costs ~£185k + 9 months ramp; reassigning line manager costs near zero.',
      evidence: [
        { src: 'CRM Portfolio', ref: 'Sales Rep 803 • £10.46M Open' },
        { src: 'Drive vs Drag', ref: 'Drag Score 78/100 (Pod Cluster)' },
        { src: 'EU AI Act Gate', ref: 'Advisory Only — Human Sign-off Required' }
      ],
      optionA: 'Draft 1:1 Listening & Manager Reassignment Review',
      optionB: 'Monitor 14 More Days',
      draftSubject: 'Confidential: Executive Check-In & Territory Support',
      draftTo: 'Sales Rep 803 (CC: HR Business Partner — Review Only)',
      draftBody: `Hi,\n\nI wanted to personally recognise the quality of pipeline you've built this quarter (£10.46M across Global Accts) and schedule a 20-minute 1:1 next Tuesday.\n\nWe're reviewing how we deploy senior executive sponsorship and coaching support across strategic accounts, and I want your candid perspective on what friction we can remove for you this quarter.\n\nBest,\nJørgen`
    },
    {
      id: 'act-rep-1',
      personas: ['rep', 'manager', 'cso'],
      urgency: 'urgent',
      ruleTag: 'Rule #15 + #17 • Cross-Dept Cancellation & Bug Shield',
      impact: '£2.31M Deal Protected',
      title: 'Account 12269 logged Priority-1 Bug #4812 & emailed Finance on renewal terms',
      body: 'Support and Engineering logged a critical integration defect 18 hours ago, and the customer\'s Procurement Lead emailed Finance asking about contract break-clauses — while Sales Rep 796 has a £2.31M Negotiate-to-Win call scheduled today. CRM showed green (75% prob).',
      evidence: [
        { src: 'CRM Deal', ref: 'Opp 11632 • £2.31M (UK & Nordic)' },
        { src: 'Support/Jira', ref: 'P1 Bug #4812 (Open 18h)' },
        { src: 'Finance Inbox', ref: 'Break-clause inquiry (Risk Score: $$$)' }
      ],
      optionA: 'Trigger War-Room & Send Pre-Call Brief',
      optionB: 'Snooze Until Support Closes Ticket',
      draftSubject: 'URGENT Pre-Call Brief: Account 12269 (£2.31M) — P1 Bug + Finance Query',
      draftTo: 'Sales Rep 796, Head of Support, Solutions Architect',
      draftBody: `Team,\n\nBefore today's negotiation call with Account 12269 (CRM ID 190111-0000035455, £2.31M):\n\n• Support logged P1 Bug #4812 yesterday (patch ETA: tomorrow 10:00 UTC).\n• Finance received a renewal clause question from their Procurement Lead.\n\nRecommended play:\n1. Open the call transparently with the Engineering fix timeline (builds Challenger trust).\n2. Loop Solutions Architect onto the first 10 minutes.\n3. Hold commercial discounting until technical resolution is confirmed.\n\n— Drafted by Helmsman Action Engine (Human Approved)`
    },
    {
      id: 'act-mgr-1',
      personas: ['manager', 'rep'],
      urgency: 'warning',
      ruleTag: 'Rule #13 • Stalled Whale Deal + Competitor Campaign',
      impact: '£2.49M Recovery',
      title: 'Opportunity 7772 (Account 2899) stalled 28 days — #1 competitor launched price promo',
      body: 'No buyer reply in 19 days on this £2.49M DACH deal. External web radar detected Competitor X launching a 20% migration rebate targeting German manufacturing accounts this week.',
      evidence: [
        { src: 'CRM Deal', ref: 'Opp 7772 • £2.49M (DACH)' },
        { src: 'Web Radar', ref: 'Competitor X 20% Promo Detected' },
        { src: 'Account Signal', ref: 'Classified: PAIN (Save Money)' }
      ],
      optionA: 'Schedule Manager Co-Visit + ROI Battlecard',
      optionB: 'Keep Rep Solo Follow-up',
      draftSubject: 'Executive Co-Visit & TCO Counter-Play: Account 2899 (£2.49M)',
      draftTo: 'Sales Rep 910 (DACH Enterprise)',
      draftBody: `Hi,\n\nHelmsman flagged Opportunity 7772 (Account 2899, £2.49M) has been idle in Influence & Develop for 28 days, coinciding with Competitor X's 20% migration discount campaign in DACH.\n\nLet's co-visit next week with our 3-year Total Cost of Ownership comparison (showing how we beat their discount in Year 2 via automation savings). I've attached the battlecard and queued a 5-min Skills Gym price-defence drill if you want to warm up first.\n\nBest,\nHenrik`
    },
    {
      id: 'act-cmo-1',
      personas: ['cmo', 'cso'],
      urgency: 'urgent',
      ruleTag: 'Dashboard Story • "8 Campaigns, 5 Not Working"',
      impact: '+£3.8M Projected Pipeline',
      title: 'Stop 5 low-yield campaigns (£142k spend) & reallocate to top 3 proven revenue drivers',
      body: 'Historical closed-stage attribution shows 5 of 8 active campaigns produce high vanity clicks but <3% Opportunity Qualified conversion, leaving 41 dormant leads in Southern Europe. Shifting budget to Nordic Executive Roundtables & Pain-led ROI Workshops lifts projected Q4 weighted pipeline by +£3.8M.',
      evidence: [
        { src: 'MKT Attribution', ref: '5/8 campaigns <0.6× ROI' },
        { src: 'CRM Lead SLA', ref: '41 dormant MQLs (>7 days)' },
        { src: 'Pain/Gain Index', ref: '62% buyers in "Save Money" mode' }
      ],
      optionA: 'Approve Reallocation & Ping Sales Directors',
      optionB: 'Keep Running Until Quarter End',
      draftSubject: 'Campaign Reallocation & Dormant Lead Rescue (Q4 One-Unit Plan)',
      draftTo: 'Marketing Ops, EMEA & NorthAM Sales Directors',
      draftBody: `Hi all,\n\nBased on live Helmsman attribution across our 8 active campaigns:\n• Pausing 5 underperforming channels (Generic Paid Search, Broad Trade Banner, Legacy Webinar Series, Cold Syndication, Print Guide) frees £142,000.\n• Reallocating 100% into our 3 proven converters: Nordic Executive Roundtables (5.4× ROI), CFO Cost-Savings Benchmark Tool (4.1× ROI), and Existing-Account Expansion Clinics (6.2× ROI).\n• Action for Southern Europe Sales: 41 untouched MQLs from the last 10 days are queued for 48-hour follow-up.\n\nBest,\nSofie`
    },
    {
      id: 'act-good-1',
      personas: ['cso', 'manager', 'rep', 'cmo'],
      urgency: 'positive',
      ruleTag: 'Rule #14 • Good News & Praise Cadence',
      impact: '+£1.12M Momentum',
      title: 'Good News: Sales Rep 136 advanced Opportunity 7849 (£1.12M) to Negotiate to Win',
      body: 'Sales Rep 136 compressed cycle time by 34% by bringing Presales + Customer Success in early (matching top-decile winning habit). Last leadership recognition was 41 days ago — sending a tailored praise note reinforces winning behaviour across the floor.',
      evidence: [
        { src: 'CRM Milestone', ref: 'Opp 7849 • £1.12M -> Negotiate to Win' },
        { src: 'Habit Pattern', ref: 'Early Presales teaming (+34% velocity)' },
        { src: 'Praise Log', ref: '41 days since last recognition' }
      ],
      optionA: 'Send Tailored Praise Note (1-Click)',
      optionB: 'Save for Friday Townhall',
      draftSubject: 'Outstanding execution on Opportunity 7849 (Account 2069)!',
      draftTo: 'Sales Rep 136',
      draftBody: `Hi,\n\nHuge congratulations on advancing Opportunity 7849 (Account 2069, £1.12M) into Negotiate to Win!\n\nWhat stood out most was bringing Presales and Customer Success into the discovery phase early — cutting nearly 5 weeks off our average cycle time. That's the exact playbook we want to scale across NorthAM.\n\nKeep steering strong — let me know if you need executive backup to get this over the line.\n\nBest,\nLeadership Team`
    }
  ],

  // External Intelligence: Pain vs Gain Account Signals + Cross-Dept Feed
  painGainAccounts: [
    {
      account: 'Account 12269',
      opp: 'Opportunity 11632',
      region: 'UK and Nordic',
      value: 2310000,
      classification: 'PAIN',
      tag: 'Save Money • Cost & Efficiency',
      confidence: 94,
      sparkline: [32, 38, 41, 49, 63, 71, 88],
      headline: 'CFO announced 12% opex efficiency mandate in Q3 earnings call; procurement querying automation ROI.',
      action: 'Lead with 6-month payback & headcount-capacity expansion calculator.'
    },
    {
      account: 'Account 5275',
      opp: 'Opportunity 8394',
      region: 'United States',
      value: 6100000,
      classification: 'GAIN',
      tag: 'Gain Money • Growth & Expansion',
      confidence: 91,
      sparkline: [45, 52, 58, 60, 74, 81, 92],
      headline: 'Raised $140M Series D expansion facility; hiring 38 enterprise AEs across North America.',
      action: 'Pitch rapid rep ramp-up (Skills Gym) & global multi-region rollout.'
    },
    {
      account: 'Account 2899',
      opp: 'Opportunity 7772',
      region: 'DACH and Eastern Europe',
      value: 2490000,
      classification: 'PAIN',
      tag: 'Save Money • Supply Chain Freeze',
      confidence: 89,
      sparkline: [68, 61, 55, 48, 42, 39, 34],
      headline: 'German industrial freight index down 4.2%; buyer paused discretionary IT spend pending cost case.',
      action: 'Trigger Black Swan empathy outreach + phased pilot pricing (zero Year-1 risk).'
    },
    {
      account: 'Account 4440',
      opp: 'Opportunity 11034',
      region: 'United States',
      value: 3330000,
      classification: 'GAIN',
      tag: 'Gain Money • New Product Launch',
      confidence: 87,
      sparkline: [29, 35, 44, 51, 59, 68, 79],
      headline: 'Launched 2 new SaaS business units; VP Sales quoted on LinkedIn targeting 40% net-new ARR growth.',
      action: 'Propose executive workshop on cross-BU pipeline coverage & forecasting.'
    },
    {
      account: 'Account 7499',
      opp: 'Opportunity 17622',
      region: 'DACH and Eastern Europe',
      value: 2620000,
      classification: 'PAIN',
      tag: 'Save Money • Margin Defence',
      confidence: 85,
      sparkline: [50, 48, 52, 59, 65, 72, 77],
      headline: 'Competitor X offering 20% migration rebate; internal IT seeking consolidation of 4 legacy tools.',
      action: 'Position Helmsman as CRM augmentation layer — zero rip-and-replace cost.'
    },
    {
      account: 'Account 526',
      opp: 'Opportunity 3830',
      region: 'United States',
      value: 3810000,
      classification: 'GAIN',
      tag: 'Gain Money • Strategic M&A',
      confidence: 93,
      sparkline: [40, 44, 49, 66, 75, 85, 95],
      headline: 'Completed Nordic acquisition — unifying 2 separate Salesforce & HubSpot instances across 180 reps.',
      action: 'Showcase unified multi-CRM Data Hub ("same view top-to-bottom of the org").'
    }
  ],

  externalChannels: [
    { id: 'reuters', label: 'Reuters Macro & Freight', edgeScore: 96, status: 'Competitive Edge', active: true },
    { id: 'competitor', label: 'Competitor Pricing & Campaigns', edgeScore: 93, status: 'Competitive Edge', active: true },
    { id: 'funding', label: 'Nordic & EU M&A / Funding', edgeScore: 89, status: 'Competitive Edge', active: true },
    { id: 'fx', label: 'FX & Interest Rate Shifts', edgeScore: 81, status: 'Relevant', active: true },
    { id: 'social', label: 'Generic Industry Blogs', edgeScore: 28, status: 'Noise Filtered', active: false },
    { id: 'stock', label: 'Daily Ticker Micro-Moves', edgeScore: 34, status: 'Noise Filtered', active: false }
  ],

  crossDeptAlerts: [
    { rule: 'Rule #15', dept: 'Finance / Legal', severity: 'red', score: '$$$ (94/100)', account: 'Account 12269', msg: 'Renewal break-clause inquiry sent to Finance while £2.31M expansion sits in Negotiate to Win.' },
    { rule: 'Rule #17', dept: 'Engineering / Support', severity: 'red', score: '$$$ (89/100)', account: 'Account 12269', msg: 'P1 integration bug #4812 logged 18h ago — Support & Dev aware, Sales NOT notified in CRM.' },
    { rule: 'Rule #18', dept: 'Competitive Web Radar', severity: 'amber', score: '$$ (82/100)', account: 'Account 2899', msg: 'Competitor X launched 20% DACH migration rebate targeting active BU 2 prospects.' },
    { rule: 'Rule #12', dept: 'Fulfilment / Ops', severity: 'green', score: '+$$ (78/100)', account: 'Account 11074', msg: 'New software module provisioned 48h ago — optimal window for expansion check-in call.' },
    { rule: 'Rule #16', dept: 'Customer Success', severity: 'amber', score: '$$ (84/100)', account: 'Account 9465', msg: 'Account deselected BU 2 Support add-on; cross-team alert sent to AE, CS & Technical Lead.' }
  ],

  // 3x3 Manager x Rep Stewardship Matrix (USE CASE SPECIFICATION.xlsx Row 52)
  matrix3x3: [
    // Row 0: Strong Manager
    {
      code: 'A', mgr: 'Strong Manager', rep: 'High Performer', count: 19, tone: 'green',
      label: 'Scale & Deploy on Whales',
      summary: 'High drive, low drag. Consistently exceeding quota through high-value multi-threaded execution.',
      reps: ['Sales Rep 796 (£2.31M Nordic)', 'Sales Rep 136 (£1.12M Fast-Close)', 'Sales Rep 800 (£8.66M Open)'],
      playbook: 'Allocate most complex/strategic accounts. Capture winning habits into Helmsman Recommender templates. Maintain recognition cadence.'
    },
    {
      code: 'B', mgr: 'Strong Manager', rep: 'Medium Performer', count: 24, tone: 'green',
      label: 'Coach + Skills Gym',
      summary: 'High potential core sellers with identifiable stage bottlenecks (typically Influence & Develop → Prepare & Bid).',
      reps: ['Sales Rep 641 (Southern Europe)', 'Sales Rep 313 (NorthAM)', 'Sales Rep 201 (DACH)'],
      playbook: 'Assign targeted Skills Gym Challenger scenarios + 2 manager co-visits/month. Expected +18% conversion lift in 6 weeks.'
    },
    {
      code: 'C', mgr: 'Strong Manager', rep: 'Low Performer', count: 8, tone: 'amber',
      label: 'Diagnose Ramp vs Fit',
      summary: 'Strong manager rules out leadership drag. Split between tough territory/ramp (5 reps) vs habitual low effort (3 reps).',
      reps: ['Sales Rep 502 (Hygiene gaps)', 'Sales Rep 260 (New ramp)'],
      playbook: 'Put 5 ramping reps on structured 30-day Skills Gym ramp. For 3 habitual non-performers, surface evidence-backed HR review draft (HITL required).'
    },
    // Row 1: Medium Manager
    {
      code: 'D', mgr: 'Medium Manager', rep: 'High Performer', count: 14, tone: 'amber',
      label: 'Watch Comfort Selling',
      summary: 'Hitting quota via easy renewals/add-ons ("comfort selling") rather than complex net-new logos.',
      reps: ['Sales Rep 185 (£22.05M Open)', 'Sales Rep 869 (£14.64M Open)'],
      playbook: 'Redeploy onto high-complexity strategic deals; recalibrate incentive mix & pair with executive sponsor.'
    },
    {
      code: 'E', mgr: 'Medium Manager', rep: 'Medium Performer', count: 21, tone: 'amber',
      label: 'Co-Visit Cadence Lift',
      summary: 'Largest revenue-leverage pool. Manager spends 70% time on forecasting spreadsheets instead of field coaching.',
      reps: ['Sales Rep 910 (DACH)', 'Sales Rep 612 (Italy)', 'Sales Rep 261 (US)'],
      playbook: 'Automate CRM hygiene & forecast rollups to free 6h/week for manager co-visits + Skills Gym team drills.'
    },
    {
      code: 'F', mgr: 'Medium Manager', rep: 'Low Performer', count: 9, tone: 'red',
      label: 'Paired Manager + Rep Plan',
      summary: 'Mixed cause: unclear objection scripts + inconsistent weekly 1:1 follow-through.',
      reps: ['Sales Rep 114 (Closed Lost anomaly)', 'Sales Rep 567 (ProbAnomaly cluster)'],
      playbook: 'CSO coaches manager on structured 1:1s ("Ducks in a Line"); reps complete 4 targeted Skills Gym sprints.'
    },
    // Row 2: Weak Manager
    {
      code: 'G', mgr: 'Weak Manager', rep: 'High Performer', count: 6, tone: 'red',
      label: 'FLIGHT RISK — Reassign Mgr',
      summary: 'Rowland "Black Folder" Signal: Effortless top performers disengaging due to micromanagement / zero coaching support.',
      reps: ['Sales Rep 803 (£10.46M Open — Flight Risk)', 'Sales Rep 333 (£9.47M Open)'],
      playbook: 'DO NOT lose £185k+ replacement cost. Reassign reporting line to a Strong Manager (even cross-border) immediately. Human CSO sign-off required.'
    },
    {
      code: 'H', mgr: 'Weak Manager', rep: 'Medium Performer', count: 6, tone: 'red',
      label: 'Manager Drag — Intervene',
      summary: 'Capable reps dragged down by passive/fake leadership (0 field co-visits in 60 days, high activity stress).',
      reps: ['Sales Rep 990 (Global Accts)', 'Sales Rep 790 (NorthAM)'],
      playbook: 'CSO reviews subordinate-signal evidence pack with HR; shift manager to coaching PIP or IC role before team attrition spreads.'
    },
    {
      code: 'I', mgr: 'Weak Manager', rep: 'Low Performer', count: 4, tone: 'red',
      label: 'Systemic Pod Rescue',
      summary: 'Both leadership and execution failing. High risk of misdiagnosing salvageable reps as bad hires.',
      reps: ['Sales Rep 895', 'Sales Rep 823'],
      playbook: 'Separate pod under Strong interim manager for 45 days before any HR termination decisions — save the 50% who are salvageable.'
    }
  ],

  // Interactive Skills Gym Scenarios (Challenger Personas + Black Swan Curveballs)
  gymScenarios: [
    {
      id: 'nordic-cfo',
      title: 'Opp 11632 (£2.31M) — Negotiate to Win Price Pushback',
      role: 'Enterprise Sales',
      dealRef: 'Account 12269 • UK & Nordic • £2.31M',
      personaName: 'Anders Lindqvist — CFO',
      challengerType: 'The Skeptic (Mobilizer)',
      neuroFocus: 'Loss Aversion & Value Anchoring',
      blackSwanEvent: '⚡ BLACK SWAN INJECTED: Anders just received a board Slack message ordering an immediate 15% capex freeze across Q4 IT contracts — AND mentions P1 Bug #4812.',
      opening: 'Look, Mads — your team showed a nice demo last month, but we just locked Q4 budgets. Unless you take 25% off the £2.31M licence fee right now, I\'m pushing this to next fiscal year. Also, my VP of IT tells me there\'s an open P1 bug on your connector?',
      turns: [
        {
          options: [
            {
              key: 'A',
              style: 'Challenger Reframe + Radical Transparency (Optimal)',
              text: 'Anders, thank you for putting both cards on the table. First, Engineering already has the patch for Bug #4812 scheduled for tomorrow at 10:00 UTC — I\'ll put our CTO on a 10-minute confirmation call with your VP IT. On budget: rather than cutting scope with a flat discount, what if we phase Year-1 payment to match the £680k/quarter cost savings your own CFO report targeted?',
              deltas: { empathy: 12, confidence: 14, listening: 11, tension: 13 },
              coach: 'Excellent NeuroSales move: acknowledging the P1 bug immediately defuses distrust, and reframing around their published Pain ("Save Money") avoids premature discounting.',
              reply: 'Alright — I appreciate you not dodging the bug. That\'s rare. Still, my board literally just froze new capex 20 minutes ago. Why shouldn\'t we just wait six months and revisit?'
            },
            {
              key: 'B',
              style: 'Defensive Discounting (Weak)',
              text: 'I understand budgets are tight! Let me check with my CSO — we can probably stretch to a 20% discount if you sign by Friday, and I\'m sure support is looking at that bug.',
              deltas: { empathy: 2, confidence: -14, listening: -6, tension: -12 },
              coach: 'Warning: Conceding 20% immediately signals inflated pricing and erodes £462k in margin without addressing the buyer\'s technical trust gap.',
              reply: 'If you can drop 20% in ten seconds, the price was padded to begin with. And "probably looking at it" doesn\'t give my IT team confidence. Send me a revised quote next quarter.'
            },
            {
              key: 'C',
              style: 'Feature Pitch / Ignoring Emotion',
              text: 'Actually our platform has 4× higher ROI than competitors and 17 recommender modules, so £2.31M is already very fair compared to market benchmarks.',
              deltas: { empathy: -12, confidence: 4, listening: -14, tension: -4 },
              coach: 'Low empathy & listening: lecturing a Skeptic CFO on generic features while they are under board pressure increases resistance.',
              reply: 'Every software vendor tells me they have 4× ROI. That doesn\'t solve my Q4 cash-flow constraint today.'
            }
          ]
        },
        {
          options: [
            {
              key: 'A',
              style: 'Cost-of-Inaction + 6-Week Pilot Wedge (Optimal)',
              text: 'Fair question. Based on your 120 sellers, waiting two quarters leaves roughly £1.4M in slipped deals and CRM admin drag on the table. What if we start with a 6-week, 30-seat operational pilot funded from OpEx — with a hard KPI gate — so you walk into the board with proven ROI before releasing full Year-1 spend?',
              deltas: { empathy: 10, confidence: 12, listening: 13, tension: 11 },
              coach: 'Masterful Challenger close: quantifies the cost of inaction and introduces the exact 4–8 week Quick-Win pilot wedge to bypass the CapEx freeze.',
              reply: 'An OpEx-funded 30-seat pilot with hard KPI gates I can actually get past the board this week — provided your CTO signs off on Bug #4812 tomorrow morning. Send over the pilot terms by 16:00.'
            },
            {
              key: 'B',
              style: 'Passive Acceptance',
              text: 'Totally fair, I\'ll put a reminder in my CRM to check back in Q2 next year when the freeze lifts.',
              deltas: { empathy: 4, confidence: -12, listening: 2, tension: -15 },
              coach: 'Missed opportunity: passive acceptance turns a £2.31M Negotiate-to-Win deal into a 6-month slip.',
              reply: 'Sounds good, reach out in six months.'
            }
          ]
        }
      ]
    },
    {
      id: 'dach-blocker',
      title: 'Opp 7772 (£2.49M) — Competitor 20% Rebate Defence',
      role: 'Enterprise Sales',
      dealRef: 'Account 2899 • DACH • £2.49M',
      personaName: 'Dr. Claudia Weber — VP Procurement',
      challengerType: 'The Blocker',
      neuroFocus: 'Status-Quo Bias & Risk Reversal',
      blackSwanEvent: '⚡ BLACK SWAN INJECTED: Your internal champion just announced they are leaving for another company next month, leaving Procurement in full control.',
      opening: 'Competitor X just offered us a 20% migration rebate on a 3-year contract. And since your internal sponsor Thomas is leaving next month, I see no reason to take switching risk with Helmsman.',
      turns: [
        {
          options: [
            {
              key: 'A',
              style: 'Augment-Not-Replace TCO Reframe (Optimal)',
              text: 'Dr. Weber, congratulations to Thomas — and that actually makes risk minimisation your #1 priority. Competitor X\'s 20% rebate requires a 9-month CRM migration that stalls your team during a leadership transition. Helmsman augments your existing Salesforce & M365 in 14 days with zero migration risk — saving €410k in Year-1 implementation overhead.',
              deltas: { empathy: 11, confidence: 14, listening: 12, tension: 12 },
              coach: 'Strong Blocker handling: turns the champion exit + competitor rebate into proof of why zero-rip-and-replace augmentation is safer.',
              reply: 'Interesting — I had not factored the 9-month migration cost into Competitor X\'s rebate. Show me the 14-day EU Azure security & GDPR compliance architecture with our CISO on Thursday.'
            },
            {
              key: 'B',
              style: 'Attack Competitor Directly',
              text: 'Competitor X only discounts because their product is outdated and fails in DACH deployments.',
              deltas: { empathy: -10, confidence: -4, listening: -8, tension: -10 },
              coach: 'Disparaging competitors triggers defensiveness in analytical Procurement Blockers.',
              reply: 'I prefer verifiable numbers over opinions about competitors. We will stick with the RFP scoring matrix.'
            }
          ]
        }
      ]
    },
    {
      id: 'mgr-coaching',
      title: 'Manager Coaching — Retaining Flight-Risk Top Rep',
      role: 'Sales Manager',
      dealRef: 'Sales Rep 803 • £10.46M Pipeline',
      personaName: 'Alex Vance — Senior AE (Top Quartile)',
      challengerType: 'The Disengaged Star (Flight Risk)',
      neuroFocus: 'Autonomy & Psychological Safety',
      blackSwanEvent: '⚡ BLACK SWAN INJECTED: Alex already completed a second-round interview with a competitor yesterday and is skeptical this 1:1 is just another forecast interrogation.',
      opening: 'Look, I hit 114% last quarter and my Salesforce is updated. If this is another 45-minute call asking why my call counts are below 10 a day, I really have customer proposals to finish.',
      turns: [
        {
          options: [
            {
              key: 'A',
              style: 'Remove Drag + Outcome-Based Trust (Optimal)',
              text: 'Alex, zero forecast grilling today — your £10.46M pipeline speaks for itself. Honestly, I noticed our own reporting friction and flat call benchmarks have been getting in your way rather than helping you win. Tell me bluntly: which internal roadblocks should I remove this month so you can focus purely on strategic closes?',
              deltas: { empathy: 15, confidence: 11, listening: 14, tension: 8 },
              coach: 'Textbook Gartner Drive-vs-Drag leadership: drops vanity activity policing and restores autonomy + executive sponsorship.',
              reply: '...Okay, honestly? That\'s the first time leadership has asked that in 8 months. Give me direct Presales access on Account 526 and stop the Friday spreadsheet rolls, and I\'m fully locked in for FY26.'
            },
            {
              key: 'B',
              style: 'Enforce Uniform Activity Quotas',
              text: 'Rules are rules across the whole region — everyone needs 10 calls a day logged so the dashboard stays consistent.',
              deltas: { empathy: -15, confidence: -6, listening: -14, tension: -10 },
              coach: 'High attrition trigger: enforcing flat call quotas on top performers causes effortless stars to leave (cost: £185k+ & £10M pipeline risk).',
              reply: 'Got it. I\'ll make sure the boxes are ticked. Let\'s wrap up.'
            }
          ]
        }
      ]
    }
  ],

  // Marketing "8 Campaigns, 5 Not Working" table
  campaigns: [
    { name: 'Nordic Executive Roundtables', spend: 42000, leads: 68, qualified: 29, weightedPipe: 4250000, roi: 5.4, status: 'Scale', dormant: 2 },
    { name: 'CFO Cost-Savings Benchmark Tool', spend: 38000, leads: 142, qualified: 34, weightedPipe: 3180000, roi: 4.1, status: 'Scale', dormant: 4 },
    { name: 'Existing-Account Expansion Clinics', spend: 26000, leads: 54, qualified: 24, weightedPipe: 2940000, roi: 6.2, status: 'Scale', dormant: 1 },
    { name: 'Generic Paid Search (EMEA)', spend: 44000, leads: 310, qualified: 6, weightedPipe: 310000, roi: 0.4, status: 'Stop', dormant: 14 },
    { name: 'Broad Trade Portal Banners', spend: 31000, leads: 185, qualified: 3, weightedPipe: 140000, roi: 0.2, status: 'Stop', dormant: 9 },
    { name: 'Legacy Product Webinar Series', spend: 28000, leads: 212, qualified: 5, weightedPipe: 220000, roi: 0.5, status: 'Stop', dormant: 11 },
    { name: 'Cold Content Syndication', spend: 24000, leads: 420, qualified: 4, weightedPipe: 165000, roi: 0.3, status: 'Stop', dormant: 7 },
    { name: 'Print Industry Buyer Guide', spend: 15000, leads: 41, qualified: 1, weightedPipe: 55000, roi: 0.1, status: 'Stop', dormant: 0 }
  ],

  // 6-Step Guided Presenter Story Mode
  tourSteps: [
    {
      tab: 'cockpit',
      persona: 'cso',
      title: 'Step 1 of 6 — Real CRM Data & Instant GAP Visibility (Phase 1 MVP)',
      desc: 'Powered by your canonical 1,024-line CRM dataset (£234.08M pipeline). Notice how Helmsman gives the exact same cockpit top-to-bottom of the org, instantly spots EUROPE at 78.0% (Red) vs Global Accts at 105.8% (Green), and automatically strips £79,240 of phantom Closed-Lost probability.'
    },
    {
      tab: 'cockpit',
      persona: 'rep',
      title: 'Step 2 of 6 — Kill Passive Dashboards: Forced Binary HITL Actions',
      desc: 'Switch personas in one click (now viewing as Sales Rep). Instead of passive charts, Helmsman synthesises CRM + Support + Finance into ready-to-send drafts with exact evidence citations — catching a P1 Bug & Finance break-clause email before a £2.31M negotiation call. Click "Review & Approve Draft" to test the HITL audit loop.'
    },
    {
      tab: 'intelligence',
      persona: 'cso',
      title: 'Step 3 of 6 — External Intelligence, Black Swan Override & Pain/Gain',
      desc: 'Toggle the "Black Swan Macro Override" switch to show how Helmsman protects regional teams during macro pauses, classifies accounts into Pain (Save Money) vs Gain (Gain Money), and filters noise via personal "Jazz Channels".'
    },
    {
      tab: 'stewardship',
      persona: 'cso',
      title: 'Step 4 of 6 — Human-Centric Moat: Drive vs. Drag & 3×3 Matrix',
      desc: 'Click any cell in the 3×3 Manager × Rep Matrix (especially Cell G — Flight Risk Top Performers). Show how Helmsman separates seller skill from manager drag — with strict EU AI Act & GDPR Human-Sign-Off guardrails.'
    },
    {
      tab: 'gym',
      persona: 'rep',
      title: 'Step 5 of 6 — Interactive "Skills Gym" (Web AI Roleplay → Phase 4 VR)',
      desc: 'Play a live turn against Anders (Skeptic CFO) on the real £2.31M Nordic deal with a Black Swan budget freeze injected! Watch Empathy, Confidence & Listening gauges update in real time — zero headset friction for Phase 3 adoption.'
    },
    {
      tab: 'simulator',
      persona: 'cmo',
      title: 'Step 6 of 6 — What-If Simulator, "8 Campaigns" & 4–8 Week Pilot ROI',
      desc: 'Drag the Pipeline Coverage slider from 3× to 6× to show Helmsman\'s diminishing-returns warning, review the "8 Campaigns, 5 Not Working" table, and inspect the live Pilot ROI Tracker & HITL Audit Log.'
    }
  ]
};
