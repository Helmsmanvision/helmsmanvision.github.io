/* ============================================================================
 * Helmsman Vision — hub-app.js
 * Unified Testing & Solutions Command Hub (Zero Dependencies, 100% Client-Side)
 *   Tab 1: All Solutions Launchpad & 60-Second Test Guide
 *   Tab 2: Interactive Synthetic CRM & Outlier Data Generator (21-Col CSV/JSON)
 *   Tab 3: Multi-Package Offering & EMEA Pricing Configurator vs US 3-Tool Stack
 *   Tab 4: Interactive Sales Pitch & Rehearsal Studio + 8 Objection Flip-Cards
 * ============================================================================ */
(function (global) {
  "use strict";

  var THEME_KEY = "hv_hub_theme_v1";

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

  /* --------------------------------------------------------------------------
   * TAB 1 DATA: ALL 9 LIVE SOLUTIONS + 60-SECOND TEST GUIDES
   * -------------------------------------------------------------------------- */
  var SOLUTIONS = [
    {
      id: "sol-app",
      category: "core",
      icon: "🧭",
      title: "Helmsman App v0.2",
      href: "../app/",
      pkgBadge: "Helmsman Core",
      pkgClass: "",
      summary: "5-Tier Need-to-Know Cockpit (L4–L0), Time-Travel slider, Live Deal Editor, Printable PDF Reports & CSV Mapping Wizard.",
      test60: [
        "Switch between L4 (CEO/CRO) and L0 (Rep) to verify Need-to-Know privacy scoping.",
        "Scrub the 12-week Time-Travel slider and click a deal to edit live.",
        "Open Module 7 CSV Import Wizard and drop a synthetic CSV from Tab 2."
      ]
    },
    {
      id: "sol-vr",
      category: "vr",
      icon: "🥽",
      title: "VR & Interactive Avatar Skills Gym",
      href: "../gym-vr/",
      pkgBadge: "Skills Gym Wedge",
      pkgClass: "pkg-wedge",
      summary: "3D Executive Boardroom, all 7 VR 3 Challenger sub-archetypes, Live Mood/Reaction Director, Outside Incidents & Autonomous Surprise Agent.",
      test60: [
        "Switch between Go-Getter, Sceptic & Blocker and click Live Mood buttons to watch the 3D avatar react.",
        "Fire 'Son / Family Sick Call' or 'Sudden CFO Budget Cut (-20%)' mid-meeting.",
        "Enable 🤖 Autonomous Surprise Agent (Match-Day) or click 'Trigger Agent Check'."
      ]
    },
    {
      id: "sol-mentor",
      category: "vr",
      icon: "🎧",
      title: "Human Mentor Companion Window",
      href: "../gym-vr/?mode=mentor",
      pkgBadge: "Skills Gym Wedge",
      pkgClass: "pkg-wedge",
      summary: "Second-screen live Mentor Shadow Monitor with Private Ear-Piece Whispers, Remote Puppeteer controls & Timestamped Coaching Bookmarks.",
      test60: [
        "Keep VR Skills Gym open in Tab A and open this Mentor Companion in Tab B.",
        "Send a Private Ear-Piece Whisper — confirm it appears for the seller only.",
        "Trigger a remote Mood shift or stamp a Coaching Bookmark into the debrief."
      ]
    },
    {
      id: "sol-gym",
      category: "vr",
      icon: "📊",
      title: "Adaptive AI Skills Gym + 3D Outliers",
      href: "../gym/",
      pkgBadge: "Helmsman Pro",
      pkgClass: "pkg-pro",
      summary: "EASI 4-colour behavioural simulator paired with rotatable 3D Gaussian Outlier visualisations and scikit-learn Estimator Map.",
      test60: [
        "Drag to rotate the 3D Gaussian Outlier scatter plot and inspect fat-tail anomalies.",
        "Pair opposite-pole EASI colours (e.g. Yellow Rep vs Blue Analyst Buyer).",
        "Trace the interactive Estimator Map to see how Helmsman selects models."
      ]
    },
    {
      id: "sol-intel",
      category: "intel",
      icon: "⚡",
      title: "Active Intelligence Agents Centre",
      href: "../intel/",
      pkgBadge: "Helmsman Pro",
      pkgClass: "pkg-pro",
      summary: "5-Agent autonomous fleet, Personal Jazz Channel briefing stream, Pain/Gain prioritisation & Black Swan early-warning brain.",
      test60: [
        "Inspect the 5 specialised agents and toggle live signal filters.",
        "Preview the Personal Jazz Channel — calm, non-intrusive morning intelligence.",
        "Test Pain/Gain & Black Swan alerts without leaving human approval control."
      ]
    },
    {
      id: "sol-nrr",
      category: "intel",
      icon: "📈",
      title: "NRR, LAER & Annual Budget Studio",
      href: "../nrr/",
      pkgBadge: "Helmsman Pro",
      pkgClass: "pkg-pro",
      summary: "Interactive NRR Waterfall, TSIA LAER XaaS lifecycle, 5-Tier Pyramid governance & 6 custom Helmsman architecture SVG diagrams.",
      test60: [
        "Adjust Expansion & Churn levers to watch NRR cross the 104%+ benchmark.",
        "Step through Land, Adopt, Expand, Renew (LAER) execution checkpoints.",
        "Browse the 6 executive SVG diagrams built for Board & CFO briefings."
      ]
    },
    {
      id: "sol-demo",
      category: "gtm",
      icon: "🎬",
      title: "5-View Guided Executive Demo",
      href: "../demo/",
      pkgBadge: "Presenter Tour",
      pkgClass: "",
      summary: "Structured 6-step presenter tour walking C-suite buyers from blind CRM spreadsheets to human-approved daily revenue steering.",
      test60: [
        "Click Next through all 6 guided steps to rehearse a clean executive walk-through.",
        "Highlight the 48-hour hygiene audit proof metrics on real enterprise scale.",
        "Use the jump links at Step 6 to transition directly into Live App or VR Gym."
      ]
    },
    {
      id: "sol-pilot",
      category: "gtm",
      icon: "🚀",
      title: "48h Pilot & ROI Calculator",
      href: "../pilot.html",
      pkgBadge: "Commercial Entry",
      pkgClass: "pkg-pro",
      summary: "48-hour anonymised CSV Pipeline Hygiene Brief scoping plus interactive 4–8 week Nordic Quick-Win pilot ROI estimator.",
      test60: [
        "Adjust team size and average ACV to show 4–8 week Nordic pilot payback.",
        "Review the 100% Year-1 SaaS credit commercial structure.",
        "Preview the zero-IT-lift CSV submission checklist for CRO prospects."
      ]
    },
    {
      id: "sol-trust",
      category: "gtm",
      icon: "🛡️",
      title: "Security, GDPR Privacy & Terms",
      href: "../security.html",
      secondaryLinks: [
        { label: "Privacy", href: "../privacy.html" },
        { label: "Terms", href: "../terms.html" }
      ],
      pkgBadge: "EU Sovereignty",
      pkgClass: "",
      summary: "EU Azure data residency, Zero-Knowledge anonymisation, EU AI Act Advisory-Only guarantee, and Works Council compliance documentation.",
      test60: [
        "Verify EU Azure hosting boundaries and zero-training customer data commitments.",
        "Review the EU AI Act Article-aligned Advisory Coaching Only guarantee.",
        "Open Privacy & Terms pages to confirm full European B2B procurement readiness."
      ]
    }
  ];

  /* --------------------------------------------------------------------------
   * TAB 2: SYNTHETIC CRM & OUTLIER DATA GENERATOR (21 CANONICAL COLUMNS)
   * -------------------------------------------------------------------------- */
  var CSV_HEADERS = [
    "CRM ID",
    "Opportunity Name",
    "Account Name",
    "Parent Account Name",
    "Opportunity Leader Namer",
    "Region",
    "Area",
    "Country",
    "BU",
    "Company Product",
    "Stream",
    "Sales Stage",
    "Prob %",
    "Total amount ",
    "Close Date",
    "Last Modified Date",
    "FY Qtr",
    "Sales Grouping",
    "Opportunity Type",
    "New Business",
    "Forecast Category"
  ];

  var CURRENCY_META = {
    EUR: { symbol: "€", rate: 1.0, code: "EUR" },
    GBP: { symbol: "£", rate: 0.85, code: "GBP" },
    DKK: { symbol: "DKK ", rate: 7.45, code: "DKK" }
  };

  var DIST_INFO = {
    normal: "Normal (Gaussian) generates symmetric mid-market deal sizes with low extreme-tail variance.",
    lognormal: "Lognormal creates right-skewed enterprise pipeline distributions typical of SaaS & industrial B2B.",
    weibull: "Weibull models late-stage skew with realistic mega-deal tail hazard and concentration risk.",
    kappa: "Kappa generates heavy fat-tail Black Swan deal outliers (>2.5σ) to stress-test forecast sensitivity."
  };

  var GEO_POOLS = {
    nordics: [
      { region: "EMEA", area: "Nordics", country: "Denmark", weight: 28 },
      { region: "EMEA", area: "Nordics", country: "Sweden", weight: 20 },
      { region: "EMEA", area: "Nordics", country: "Norway", weight: 12 },
      { region: "EMEA", area: "Nordics", country: "Finland", weight: 8 },
      { region: "EMEA", area: "DACH", country: "Germany", weight: 14 },
      { region: "EMEA", area: "DACH", country: "Switzerland", weight: 6 },
      { region: "EMEA", area: "UK & Ireland", country: "United Kingdom", weight: 8 },
      { region: "EMEA", area: "Benelux", country: "Netherlands", weight: 4 }
    ],
    dach_uk: [
      { region: "EMEA", area: "DACH", country: "Germany", weight: 32 },
      { region: "EMEA", area: "DACH", country: "Austria", weight: 7 },
      { region: "EMEA", area: "DACH", country: "Switzerland", weight: 8 },
      { region: "EMEA", area: "UK & Ireland", country: "United Kingdom", weight: 38 },
      { region: "EMEA", area: "Nordics", country: "Denmark", weight: 8 },
      { region: "EMEA", area: "Benelux", country: "Netherlands", weight: 7 }
    ],
    balanced: [
      { region: "EMEA", area: "Nordics", country: "Denmark", weight: 14 },
      { region: "EMEA", area: "Nordics", country: "Sweden", weight: 12 },
      { region: "EMEA", area: "Nordics", country: "Norway", weight: 9 },
      { region: "EMEA", area: "DACH", country: "Germany", weight: 18 },
      { region: "EMEA", area: "DACH", country: "Switzerland", weight: 7 },
      { region: "EMEA", area: "UK & Ireland", country: "United Kingdom", weight: 20 },
      { region: "EMEA", area: "Benelux", country: "Netherlands", weight: 12 },
      { region: "EMEA", area: "Benelux", country: "Belgium", weight: 8 }
    ]
  };

  var SECTORS = ["Industrial", "Maritime", "Energy Grid", "Manufacturing", "Logistics", "FinServ", "MedTech", "Infrastructure"];
  var BUS = ["Enterprise Platforms", "Cloud Operations", "Managed XaaS", "Advisory & Telemetry"];
  var PRODUCTS = ["Helmsman Steering Core", "XaaS Lifecycle Suite", "Predictive Analytics Node", "Sovereign Data Mesh", "VR Enablement Pack"];
  var STREAMS = ["Direct Enterprise", "Strategic Key Accounts", "Partner Co-Sell", "Expansion Desk"];
  var GROUPINGS = ["Strategic", "Enterprise", "Mid-Market", "Public & Regulated"];
  var OPP_TYPES = ["New Logo", "Multi-Year Expansion", "XaaS Renewal", "Platform Consolidation"];
  var LEADERS = ["REP-NORD-01", "REP-NORD-02", "REP-NORD-03", "REP-DACH-04", "REP-DACH-05", "REP-UK-06", "REP-UK-07", "REP-BNLX-08"];
  var OPEN_STAGES = [
    { name: "Discovery", prob: 20, fc: "Pipeline" },
    { name: "Qualified Value", prob: 40, fc: "Pipeline" },
    { name: "Solution Proposed", prob: 60, fc: "Best Case" },
    { name: "Negotiate to Win", prob: 80, fc: "Commit" }
  ];

  // Mulberry32 deterministic PRNG for fast reproducible generation
  function createRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pickWeighted(pool, rng) {
    var total = 0;
    for (var i = 0; i < pool.length; i++) total += pool[i].weight;
    var r = rng() * total;
    for (var j = 0; j < pool.length; j++) {
      r -= pool[j].weight;
      if (r <= 0) return pool[j];
    }
    return pool[pool.length - 1];
  }

  function sampleNormal(rng) {
    var u1 = Math.max(1e-7, rng());
    var u2 = rng();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  }

  function sampleDealAmountEur(dist, rng) {
    var u = Math.min(0.996, Math.max(0.004, rng()));
    var eur = 120000;
    if (dist === "normal") {
      eur = 145000 + sampleNormal(rng) * 48000;
    } else if (dist === "lognormal") {
      eur = Math.exp(11.65 + sampleNormal(rng) * 0.72);
    } else if (dist === "weibull") {
      // Weibull k=1.35, lambda=165k -> realistic B2B tail
      eur = 165000 * Math.pow(-Math.log(1 - u), 1 / 1.35);
      if (rng() < 0.045) eur *= 2.8 + rng() * 1.9;
    } else {
      // Kappa / heavy fat-tail regime
      eur = 95000 * Math.pow(Math.pow(1 - u, -0.58) - 1, 0.78);
      if (rng() < 0.06) eur *= 2.2 + rng() * 2.5;
    }
    return Math.round(Math.max(18000, Math.min(4800000, eur)) / 500) * 500;
  }

  function formatIsoDate(dateObj) {
    var y = dateObj.getFullYear();
    var m = String(dateObj.getMonth() + 1);
    var d = String(dateObj.getDate());
    if (m.length < 2) m = "0" + m;
    if (d.length < 2) d = "0" + d;
    return y + "-" + m + "-" + d;
  }

  function deriveFyQtr(dateObj) {
    var q = Math.floor(dateObj.getMonth() / 3) + 1;
    return "FY" + String(dateObj.getFullYear()).slice(-2) + " Q" + q;
  }

  function formatCurrency(val, curCode, compact) {
    var meta = CURRENCY_META[curCode] || CURRENCY_META.EUR;
    var abs = Math.abs(val);
    var sign = val < 0 ? "-" : "";
    if (compact) {
      if (abs >= 1e9) return sign + meta.symbol + (abs / 1e9).toFixed(2) + "B";
      if (abs >= 1e6) return sign + meta.symbol + (abs / 1e6).toFixed(2) + "M";
      if (abs >= 1e3) return sign + meta.symbol + Math.round(abs / 1e3) + "k";
    }
    return sign + meta.symbol + Math.round(abs).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function generateSyntheticDataset(cfg) {
    var rng = createRng(cfg.seed);
    var geoPool = GEO_POOLS[cfg.regionMix] || GEO_POOLS.nordics;
    var cur = CURRENCY_META[cfg.currency] || CURRENCY_META.EUR;
    var rows = [];
    var nowMs = Date.now();
    var dayMs = 86400000;

    for (var i = 0; i < cfg.rowCount; i++) {
      var geo = pickWeighted(geoPool, rng);
      var sector = SECTORS[Math.floor(rng() * SECTORS.length)];
      var groupNum = 100 + Math.floor(rng() * 880);
      var acctName = "Anon " + geo.country + " " + sector + " " + groupNum;
      var isStandalone = rng() * 100 < cfg.standalonePct;
      var parentName = isStandalone ? "" : ("Anon " + geo.area + " Holdings " + (10 + Math.floor(rng() * 85)));

      var amount = Math.round((sampleDealAmountEur(cfg.distribution, rng) * cur.rate) / 100) * 100;
      var stageObj = OPEN_STAGES[Math.floor(rng() * OPEN_STAGES.length)];
      var stageName = stageObj.name;
      var prob = stageObj.prob;
      var forecastCat = stageObj.fc;
      var flags = [];

      // Close Date within -15 to +240 days
      var closeDate = new Date(nowMs + Math.round((-15 + rng() * 255) * dayMs));
      var lastModDaysAgo = Math.floor(rng() * 38);
      var fyQtr = deriveFyQtr(closeDate);

      var rollNoise = rng() * 100;
      var isPhantom = false;
      var isZombie = false;
      var isProbAnomaly = false;
      var isMissingQtr = false;

      if (rollNoise < cfg.phantomPct) {
        isPhantom = true;
        stageName = "Closed Lost";
        prob = 50 + Math.floor(rng() * 3) * 10; // Phantom bug: Lost stage carrying open prob!
        forecastCat = "Best Case";
        flags.push({ label: "Phantom Lost", cls: "flag-red" });
      } else if (rollNoise < cfg.phantomPct + cfg.zombiePct) {
        isZombie = true;
        prob = 0;
        forecastCat = "Omitted";
        lastModDaysAgo = 95 + Math.floor(rng() * 110);
        flags.push({ label: "Zombie 0%", cls: "flag-amber" });
      } else if (rollNoise < cfg.phantomPct + cfg.zombiePct + cfg.probAnomalyPct) {
        isProbAnomaly = true;
        if (rng() < 0.5) {
          stageName = "Discovery";
          prob = 80;
          forecastCat = "Commit";
        } else {
          stageName = "Negotiate to Win";
          prob = 10;
          forecastCat = "Pipeline";
        }
        flags.push({ label: "ProbAnomaly", cls: "flag-amber" });
      }

      if (rng() * 100 < cfg.missingQtrPct) {
        isMissingQtr = true;
        fyQtr = "";
        flags.push({ label: "Missing Qtr", cls: "flag-cyan" });
      }

      if (isStandalone) {
        flags.push({ label: "Standalone", cls: "flag-green" });
      }

      var lastModDate = new Date(nowMs - lastModDaysAgo * dayMs);
      var oppType = OPP_TYPES[Math.floor(rng() * OPP_TYPES.length)];
      var crmId = "HV-SYN-" + String(100001 + i);

      rows.push({
        raw: {
          "CRM ID": crmId,
          "Opportunity Name": acctName + " — " + oppType,
          "Account Name": acctName,
          "Parent Account Name": parentName,
          "Opportunity Leader Namer": LEADERS[Math.floor(rng() * LEADERS.length)],
          "Region": geo.region,
          "Area": geo.area,
          "Country": geo.country,
          "BU": BUS[Math.floor(rng() * BUS.length)],
          "Company Product": PRODUCTS[Math.floor(rng() * PRODUCTS.length)],
          "Stream": STREAMS[Math.floor(rng() * STREAMS.length)],
          "Sales Stage": stageName,
          "Prob %": prob,
          "Total amount ": amount,
          "Close Date": formatIsoDate(closeDate),
          "Last Modified Date": formatIsoDate(lastModDate),
          "FY Qtr": fyQtr,
          "Sales Grouping": GROUPINGS[Math.floor(rng() * GROUPINGS.length)],
          "Opportunity Type": oppType,
          "New Business": oppType === "New Logo" ? "Yes" : "No",
          "Forecast Category": forecastCat
        },
        meta: {
          amount: amount,
          prob: prob,
          isPhantom: isPhantom,
          isZombie: isZombie,
          isProbAnomaly: isProbAnomaly,
          isMissingQtr: isMissingQtr,
          isStandalone: isStandalone,
          isOutlier: false,
          flags: flags
        }
      });
    }

    // Compute Mean & StdDev to flag statistical outliers (>2.5 sigma)
    var sum = 0;
    for (var a = 0; a < rows.length; a++) sum += rows[a].meta.amount;
    var mean = rows.length ? sum / rows.length : 0;
    var sqSum = 0;
    for (var b = 0; b < rows.length; b++) {
      var diff = rows[b].meta.amount - mean;
      sqSum += diff * diff;
    }
    var std = rows.length > 1 ? Math.sqrt(sqSum / rows.length) : 1;
    var threshold = mean + 2.5 * std;

    var stats = {
      totalPipeline: 0,
      cleanWeighted: 0,
      phantomCount: 0,
      phantomValue: 0,
      zombieCount: 0,
      missingQtrCount: 0,
      probAnomalyCount: 0,
      standaloneCount: 0,
      outlierCount: 0,
      mean: mean,
      threshold: threshold
    };

    for (var k = 0; k < rows.length; k++) {
      var m = rows[k].meta;
      stats.totalPipeline += m.amount;
      if (m.isPhantom) {
        stats.phantomCount += 1;
        stats.phantomValue += m.amount;
      } else {
        stats.cleanWeighted += m.amount * (m.prob / 100);
      }
      if (m.isZombie) stats.zombieCount += 1;
      if (m.isMissingQtr) stats.missingQtrCount += 1;
      if (m.isProbAnomaly) stats.probAnomalyCount += 1;
      if (m.isStandalone) stats.standaloneCount += 1;
      if (m.amount > threshold) {
        m.isOutlier = true;
        stats.outlierCount += 1;
        m.flags.unshift({ label: "Outlier >2.5σ", cls: "flag-red" });
      }
    }

    return { rows: rows, stats: stats };
  }

  function serializeRowsToCsv(rows) {
    function csvCell(val) {
      var s = String(val == null ? "" : val);
      if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    }
    var lines = [CSV_HEADERS.map(csvCell).join(",")];
    for (var i = 0; i < rows.length; i++) {
      var rec = rows[i].raw;
      var cols = [];
      for (var h = 0; h < CSV_HEADERS.length; h++) {
        cols.push(csvCell(rec[CSV_HEADERS[h]]));
      }
      lines.push(cols.join(","));
    }
    return lines.join("\r\n");
  }

  /* --------------------------------------------------------------------------
   * TAB 3 DATA: MULTI-PACKAGE OFFERING & EMEA PRICING
   * -------------------------------------------------------------------------- */
  var PACKAGES = [
    {
      id: "wedge",
      name: "Skills Gym Wedge",
      ribbon: "Zero CRM Lift",
      recommended: false,
      monthlyPerUser: 39,
      features: [
        "Interactive 3D / WebXR Avatar Boardroom",
        "All 7 VR 3 Challenger Customer Sub-Archetypes",
        "Human Mentor Shadow Mode (?mode=mentor) & Whispers",
        "Autonomous Surprise / Chaos Director AI Agent",
        "FIFA Seller Card & 6 Targeted Skill Games"
      ]
    },
    {
      id: "core",
      name: "Helmsman Core",
      ribbon: "Pipeline Clarity",
      recommended: false,
      monthlyPerUser: 59,
      features: [
        "5-Tier Need-to-Know Steering Cockpit (L4–L0)",
        "Automated CRM Hygiene Gate (Phantom & Zombie scrub)",
        "Probabilistic Forecast & Statistical Outlier Alerts",
        "12-Week Time-Travel Slider & Printable PDF Briefs",
        "Zero-PII CSV Mapping Wizard (48h Onboarding)"
      ]
    },
    {
      id: "pro",
      name: "Helmsman Pro",
      ribbon: "Recommended · 3 Tools in 1",
      recommended: true,
      monthlyPerUser: 109,
      features: [
        "Everything in Core + Skills Gym Wedge included",
        "Active Intelligence 5-Agent Fleet & Jazz Channel",
        "NRR Waterfall, LAER XaaS & Annual Budget Studio",
        "Zero-Knowledge On-Device CRM Case Replicator",
        "Replaces Gong + Clari + Roleplay in one EU platform"
      ]
    },
    {
      id: "enterprise",
      name: "Helmsman Enterprise",
      ribbon: "Full Sovereign Suite",
      recommended: false,
      monthlyPerUser: 159,
      features: [
        "Everything in Helmsman Pro across unlimited BUs",
        "Dedicated EU HSM Customer-Managed Encryption Vault",
        "Microsoft Entra ID SSO & Granular RBAC Governance",
        "45-Second Voice-to-CRM Deal Wrap Automation",
        "Seller Cognitive Load Budget & Burnout Guardrails"
      ]
    }
  ];

  var US_STACK_MONTHLY_PER_USER = 265; // Gong + Clari + Roleplay
  var US_STACK_ONBOARDING_EUR = 25000;
  var VOICE_ADDON_EUR = 19;

  /* --------------------------------------------------------------------------
   * TAB 4 DATA: 4 ENTRY STORIES + 8 EUROPEAN BUYER OBJECTION FLIP-CARDS
   * -------------------------------------------------------------------------- */
  var PITCH_STORIES = [
    {
      id: "story-a",
      code: "Story A",
      shortTitle: "48h Hygiene Wake-Up",
      targetPkg: "→ Helmsman Core (€59/u/mo)",
      title: "48h Hygiene Wake-Up → Helmsman Core",
      elevator: "Most B2B leaders think they have a pipeline coverage problem—until we run a 48-hour anonymised CSV audit and strip out phantom Closed-Lost deals, zero-percent zombies, and Weibull outlier illusions. Helmsman Core sits calmly on top of your existing CRM, cleans forecast distortion without ripping out Salesforce or HubSpot, and turns Monday morning pipeline reviews into human-approved steering actions in under 15 minutes.",
      discovery: {
        hook: "When you walked into your last Board forecast review, how confident were you that every 80% Commit deal was genuinely alive—and not masking a 30-day stall or phantom Closed-Lost residue?",
        insight: "Across real enterprise pipelines of 1,000+ rows, we routinely uncover phantom lost pipeline, missing fiscal quarters, and standalone accounts accidentally collapsed into blank parents. Standard CRM dashboards report dirty numbers with false precision.",
        questions: [
          "How many hours each Monday does RevOps spend reconciling spreadsheets before you trust the forecast?",
          "Which region or stage surprises you most in the final two weeks of the quarter?",
          "If we showed you every hygiene leak and statistical outlier on your own anonymised CSV within 48 hours—with zero IT integration—what would that unlock for Q4?"
        ],
        close: "Send us one anonymised CSV export today; within 48 hours you receive a printable Pipeline Hygiene & Action Brief—then decide whether a 4–8 week Nordic pilot makes sense."
      }
    },
    {
      id: "story-b",
      code: "Story B",
      shortTitle: "Anti-Surveillance 3-in-1",
      targetPkg: "→ Helmsman Pro (€109/u/mo)",
      title: "Anti-Surveillance 3-in-1 Replacement → Helmsman Pro",
      elevator: "European CROs are tired of paying €265 per user for three disconnected US tools—call surveillance, forecast analytics, and chatbot roleplay—that reps resent and Works Councils block. Helmsman Pro unifies pipeline steering, active intelligence agents, NRR lifecycle, and VR avatar coaching in one sovereign EU Azure platform at €109/user—strictly EU AI Act Advisory Coaching Only, zero employee surveillance, saving over 55% in Year 1.",
      discovery: {
        hook: "If you asked your top five sellers tomorrow whether your current sales tech helps them win—or just feels like corporate surveillance—what would they say honestly?",
        insight: "US revenue stacks were built to record and score employees, creating Works Council friction across Europe and cognitive overload for sellers. Low-drag sellers outperform overloaded peers by 1.7×.",
        questions: [
          "How many separate licences are you paying per seller today across forecasting, intelligence, and coaching?",
          "Have GDPR or Works Council concerns slowed down AI enablement across your European subsidiaries?",
          "What would happen to adoption if sellers knew their Skills Gym and Mentor coaching were 100% private advisory tools—never fed into HR scoring?"
        ],
        close: "Let's run a side-by-side TCO comparison for your seat count and test Helmsman Pro with one commercial team for 6 weeks, 100% credited to Year 1."
      }
    },
    {
      id: "story-c",
      code: "Story C",
      shortTitle: "VR Flight Sim & Mentor Wedge",
      targetPkg: "→ Skills Gym Wedge (€39/u/mo)",
      title: "Safe VR Flight Simulator & Mentor Wedge → Skills Gym (€39/u/mo)",
      elevator: "Pilots never practise engine failures with passengers aboard—yet we ask enterprise sellers to practise €2M CFO negotiations on live prospects. Helmsman's VR & Interactive Avatar Skills Gym gives every seller a FIFA-inspired flight simulator with all 7 Challenger personas, live Manager/Mentor Shadow whispering, and an Autonomous Surprise Agent that injects real-world shocks like a sudden 20% budget cut or a buyer's sick-child phone call—with zero CRM integration needed.",
      discovery: {
        hook: "Where do your sellers currently practise handling a hostile CFO, a 30% competitor lowball, or a sudden mid-call personal interruption before it costs you a real €1.5M deal?",
        insight: "Static slide training fades within 48 hours. Sports-inspired deliberate practice—replaying closed-lost deals with different tactics, guided by a private Mentor ear-piece or an adaptive Surprise Agent—builds calm executive muscle memory.",
        questions: [
          "Which late-stage objection or stakeholder archetype costs your team the most margin today?",
          "How do your sales managers coach reps live without awkwardly taking over customer calls?",
          "If we could launch a zero-IT, zero-CRM Skills Gym pilot for one squad next Monday at €39/user, which upcoming deal would you rehearse first?"
        ],
        close: "Let's put your sales leader in the Mentor Companion Window for a 5-minute live test right now and inject a custom curveball into the 3D boardroom."
      }
    },
    {
      id: "story-d",
      code: "Story D",
      shortTitle: "NRR > 104% & LAER XaaS",
      targetPkg: "→ Pro / Enterprise (€109–€159/u/mo)",
      title: "NRR > 104% & LAER XaaS Transformation → Pro / Enterprise",
      elevator: "Acquiring new logos is five times more expensive than expanding healthy accounts—yet most CRMs go blind the day a contract is signed. Helmsman combines our NRR Waterfall, TSIA LAER lifecycle steering, and 5-Tier Executive Pyramid with proactive AI agents and renewal-defence VR drills, giving CROs and CFOs one live cockpit to push Net Revenue Retention sustainably above 104%.",
      discovery: {
        hook: "When a strategic renewal is 90 days out, how early do you spot silent adoption erosion or a procurement break-clause before it hits your NRR waterfall?",
        insight: "Top-quartile XaaS organisations connect Land, Adopt, Expand, and Renew into a single telemetry loop—arming account leaders to defend renewals and expand multi-year value proactively.",
        questions: [
          "Where is your biggest NRR leak today—down-sell at renewal, slow onboarding adoption, or missed expansion triggers?",
          "Do your account managers and CS leaders share one live, need-to-know view of expansion white-space and risk?",
          "How valuable would it be to rehearse tough renewal-defence CFO audits in our VR boardroom before every top-20 renewal?"
        ],
        close: "Let's map your top 20 upcoming renewals into our anonymised NRR Studio and build a 6-week Renewal Defence & Expansion pilot."
      }
    }
  ];

  var OBJECTIONS = [
    {
      id: "obj-1",
      title: "GDPR / Works Council / EU AI Act",
      quote: "\"Our Works Council and Legal team block employee-scoring AI tools.\"",
      answer: "Helmsman was engineered in Europe specifically to pass Works Council review on day one. We are strictly Advisory Coaching Only: zero automated HR scoring, zero biometric employee emotion tracking, and zero real PII required—all CRM case scrubbing runs locally on-device.",
      proof: "EU AI Act Regulation 2024/1689 safe · EU Azure sovereign hosting"
    },
    {
      id: "obj-2",
      title: "Already Have Salesforce / HubSpot",
      quote: "\"We already pay a fortune for Salesforce / HubSpot and their AI add-on.\"",
      answer: "We never ask you to rip out your CRM. 71%–83% of enterprise CRM teams augment built-in AI externally because CRMs store messy records—they don't scrub phantom deals, model Weibull outliers, or let reps rehearse CFO boardrooms in 3D/VR.",
      proof: "Augments any CRM via 48h CSV or read-only sync · Zero migration"
    },
    {
      id: "obj-3",
      title: "Already Using Gong / Clari",
      quote: "\"We already run Gong and Clari across our commercial team.\"",
      answer: "That is actually our favourite benchmark: Gong + Clari + roleplay costs ~€265/user/mo plus €25k onboarding—and triggers European call-recording pushback. Helmsman Pro delivers steering, active agents, NRR, and VR coaching in one sovereign EU suite at €109/user.",
      proof: "55%–60% Year-1 TCO reduction · 3 tools unified into 1"
    },
    {
      id: "obj-4",
      title: "Reps Hate Roleplay",
      quote: "\"Our senior enterprise reps refuse awkward classroom roleplay.\"",
      answer: "They hate public classroom theatre—not winning. Helmsman borrows from FIFA and aviation flight simulators: private 4-turn drills on their own real anonymised deals, personal OVR progression nobody in HR sees, and calm private Mentor whispers.",
      proof: "Private advisory sandbox · Sports-gym mastery, zero embarrassment"
    },
    {
      id: "obj-5",
      title: "Budget Freeze",
      quote: "\"Finance froze all new software spend until next fiscal year.\"",
      answer: "That is why we start with a flat €4,500–€7,500 4–8 week Nordic pilot—100% credited to Year 1—and begin with a 48-hour anonymised CSV audit. Saving a single €120k enterprise deal from silent slippage pays back an entire 50-seat licence.",
      proof: "Self-funding payback in < 1 saved enterprise deal"
    },
    {
      id: "obj-6",
      title: "Zero IT Bandwidth",
      quote: "\"IT has a 6-month backlog—we cannot run an integration project.\"",
      answer: "Zero IT tickets required to start. Skills Gym Wedge needs zero CRM connection at all, and Helmsman Core boots from a single anonymised CSV export in 48 hours using our browser-side Zero-Knowledge Scrubber.",
      proof: "Day-1 browser launch · Optional Entra ID & API later"
    },
    {
      id: "obj-7",
      title: "AI Hallucinations & Forecast Trust",
      quote: "\"How do we know your AI isn't hallucinating forecast numbers?\"",
      answer: "Every pipeline figure in Helmsman is backed by deterministic hygiene gates and transparent statistical distributions (Normal, Lognormal, Weibull, Kappa)—never black-box LLM guesses. Every coaching move shows its exact commercial rationale and requires human approval.",
      proof: "Deterministic math + Human-in-the-Loop (HITL) governance"
    },
    {
      id: "obj-8",
      title: "VR Headset Cost & Rollout Friction",
      quote: "\"We aren't buying Meta Quest headsets for 100 sales reps.\"",
      answer: "Zero headsets required! The entire interactive 3D Executive Boardroom, 7 Challenger avatars, live facial micro-expressions, voice STT/TTS, and Mentor Companion run at 60fps in any standard laptop or mobile browser—and scale seamlessly to WebXR headsets whenever ready.",
      proof: "Browser-first 60fps 3D + native WebXR (Quest 3 / Vision Pro)"
    }
  ];

  /* --------------------------------------------------------------------------
   * MAIN HUB CONTROLLER
   * -------------------------------------------------------------------------- */
  function initHub() {
    var state = {
      theme: "dark",
      activeTab: "launchpad",
      launchpadFilter: "all",
      genConfig: {
        rowCount: 500,
        currency: "EUR",
        regionMix: "nordics",
        distribution: "weibull",
        phantomPct: 2,
        zombiePct: 5,
        missingQtrPct: 5,
        probAnomalyPct: 4,
        standalonePct: 35,
        seed: 202701
      },
      generated: null,
      pricing: {
        seats: 50,
        packageId: "pro",
        voiceAddon: false,
        avgDeal: 120000
      },
      pitch: {
        storyId: "story-a",
        view: "elevator",
        durationSecs: 60,
        remainingSecs: 60,
        running: false,
        intervalId: null,
        allFlipped: false
      }
    };

    var toastTimer = null;
    function showToast(msg) {
      var el = $("hv-toast");
      if (!el) return;
      el.textContent = msg;
      el.classList.remove("is-hidden");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { el.classList.add("is-hidden"); }, 3200);
    }

    /* ---------------- THEME TOGGLE ---------------- */
    function applyTheme(t) {
      var next = t === "light" ? "light" : "dark";
      state.theme = next;
      document.documentElement.setAttribute("data-theme", next);
      if ($("theme-toggle-label")) {
        $("theme-toggle-label").textContent = next === "light" ? "K-Vision Light" : "Dark Maritime";
      }
      try { global.localStorage.setItem(THEME_KEY, next); } catch (_) {}
    }

    var savedTheme = "dark";
    try { savedTheme = global.localStorage.getItem(THEME_KEY) || "dark"; } catch (_) {}
    applyTheme(savedTheme);

    if ($("btn-theme-toggle")) {
      $("btn-theme-toggle").addEventListener("click", function () {
        applyTheme(state.theme === "dark" ? "light" : "dark");
      });
    }

    /* ---------------- 4-TAB NAVIGATION ---------------- */
    function switchTab(tabName) {
      state.activeTab = tabName;
      document.querySelectorAll(".mode-tab").forEach(function (t) {
        var isMatch = t.getAttribute("data-tab") === tabName;
        t.classList.toggle("is-active", isMatch);
        t.setAttribute("aria-selected", isMatch ? "true" : "false");
      });
      ["launchpad", "generator", "pricing", "pitch"].forEach(function (p) {
        var el = $("panel-" + p);
        if (!el) return;
        var active = p === tabName;
        el.classList.toggle("is-active", active);
        el.hidden = !active;
      });
    }

    document.querySelectorAll(".mode-tab").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        switchTab(e.currentTarget.getAttribute("data-tab"));
      });
    });

    /* ---------------- TAB 1: LAUNCHPAD ---------------- */
    function renderLaunchpad() {
      var grid = $("solutions-grid");
      if (!grid) return;
      var filtered = SOLUTIONS.filter(function (s) {
        return state.launchpadFilter === "all" || s.category === state.launchpadFilter;
      });

      grid.innerHTML = filtered.map(function (s) {
        var extraBtns = (s.secondaryLinks || []).map(function (lnk) {
          return '<a href="' + escapeHtml(lnk.href) + '" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">' + escapeHtml(lnk.label) + ' ↗</a>';
        }).join("");

        return (
          '<article class="solution-card">' +
            '<div>' +
              '<div class="sol-top">' +
                '<span class="sol-icon" aria-hidden="true">' + s.icon + '</span>' +
                '<span class="sol-pkg-badge ' + s.pkgClass + '">' + escapeHtml(s.pkgBadge) + '</span>' +
              '</div>' +
              '<h2 class="sol-title">' + escapeHtml(s.title) + '</h2>' +
              '<p class="sol-summary">' + escapeHtml(s.summary) + '</p>' +
              '<div class="sol-guide-box">' +
                '<div class="sol-guide-title">What to Test in 60s</div>' +
                '<ul class="sol-guide-list">' +
                  s.test60.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join("") +
                '</ul>' +
              '</div>' +
            '</div>' +
            '<div class="sol-actions">' +
              '<a href="' + escapeHtml(s.href) + '" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Launch Solution ↗</a>' +
              extraBtns +
            '</div>' +
          '</article>'
        );
      }).join("");
    }

    document.querySelectorAll("#launchpad-filters .filter-pill").forEach(function (pill) {
      pill.addEventListener("click", function (e) {
        state.launchpadFilter = e.currentTarget.getAttribute("data-filter");
        document.querySelectorAll("#launchpad-filters .filter-pill").forEach(function (p) {
          p.classList.toggle("is-active", p.getAttribute("data-filter") === state.launchpadFilter);
        });
        renderLaunchpad();
      });
    });

    /* ---------------- TAB 2: SYNTHETIC CRM GENERATOR ---------------- */
    function renderGeneratorOutput() {
      var cfg = state.genConfig;
      var result = generateSyntheticDataset(cfg);
      state.generated = result;
      var st = result.stats;
      var cur = cfg.currency;

      if ($("gen-dist-desc")) $("gen-dist-desc").textContent = DIST_INFO[cfg.distribution] || "";
      if ($("kpi-total-pipe")) $("kpi-total-pipe").textContent = formatCurrency(st.totalPipeline, cur, true);
      if ($("kpi-row-count")) $("kpi-row-count").textContent = cfg.rowCount.toLocaleString() + " anonymised rows";
      if ($("kpi-clean-weighted")) $("kpi-clean-weighted").textContent = formatCurrency(st.cleanWeighted, cur, true);
      if ($("kpi-phantom-count")) $("kpi-phantom-count").textContent = st.phantomCount + " rows";
      if ($("kpi-phantom-val")) $("kpi-phantom-val").textContent = formatCurrency(st.phantomValue, cur, true) + " quarantined";
      if ($("kpi-zombie-count")) $("kpi-zombie-count").textContent = st.zombieCount + " deals";
      if ($("kpi-outlier-count")) $("kpi-outlier-count").textContent = st.outlierCount + " deals";
      if ($("kpi-outlier-dist")) $("kpi-outlier-dist").textContent = cfg.distribution.charAt(0).toUpperCase() + cfg.distribution.slice(1) + " > " + formatCurrency(st.threshold, cur, true);
      if ($("kpi-standalone-count")) $("kpi-standalone-count").textContent = st.standaloneCount + " accounts";

      if ($("pill-missing-qtr")) $("pill-missing-qtr").textContent = "Missing FY Qtr: " + st.missingQtrCount;
      if ($("pill-probanomaly")) $("pill-probanomaly").textContent = "ProbAnomaly: " + st.probAnomalyCount;

      // 8-bucket Deal-Size Histogram
      var histEl = $("gen-histogram");
      if (histEl) {
        var rate = (CURRENCY_META[cur] || CURRENCY_META.EUR).rate;
        var edges = [50000, 100000, 175000, 275000, 450000, 750000, 1250000, Infinity];
        var labels = ["<50k", "100k", "175k", "275k", "450k", "750k", "1.25M", "Tail+"];
        var counts = [0, 0, 0, 0, 0, 0, 0, 0];
        for (var i = 0; i < result.rows.length; i++) {
          var amtEur = result.rows[i].meta.amount / rate;
          for (var b = 0; b < edges.length; b++) {
            if (amtEur <= edges[b]) { counts[b] += 1; break; }
          }
        }
        var maxC = Math.max.apply(null, counts) || 1;
        histEl.innerHTML = counts.map(function (c, idx) {
          var pct = Math.max(4, Math.round((c / maxC) * 76));
          var tailCls = idx >= 6 ? " is-tail" : "";
          return (
            '<div class="hist-col">' +
              '<span class="hist-count">' + c + '</span>' +
              '<div class="hist-bar' + tailCls + '" style="height:' + pct + 'px"></div>' +
              '<span class="hist-lbl">' + labels[idx] + '</span>' +
            '</div>'
          );
        }).join("");
      }

      // 12-Row Preview Table (surface a mix of flagged + clean rows cleanly in first 12)
      var tbody = $("gen-preview-tbody");
      if (tbody) {
        var sample = result.rows.slice(0, 12);
        tbody.innerHTML = sample.map(function (item) {
          var r = item.raw;
          var flagsHtml = item.meta.flags.length
            ? item.meta.flags.map(function (f) { return '<span class="flag-chip ' + f.cls + '">' + escapeHtml(f.label) + '</span>'; }).join("")
            : '<span class="flag-chip flag-green">Clean</span>';
          var parentTxt = r["Parent Account Name"] ? r["Parent Account Name"] : "<em>[Standalone]</em>";
          return (
            '<tr>' +
              '<td style="font-family:var(--hv-font-mono);font-weight:700;">' + escapeHtml(r["CRM ID"]) + '</td>' +
              '<td>' + escapeHtml(r["Account Name"]) + '<div style="font-size:10.5px;color:var(--hv-text-muted);">' + parentTxt + '</div></td>' +
              '<td>' + escapeHtml(r["Country"]) + '</td>' +
              '<td>' + escapeHtml(r["Sales Stage"]) + '</td>' +
              '<td style="font-family:var(--hv-font-mono);">' + r["Prob %"] + '%</td>' +
              '<td style="font-family:var(--hv-font-mono);font-weight:700;">' + escapeHtml(formatCurrency(r["Total amount "], cur, false)) + '</td>' +
              '<td style="font-family:var(--hv-font-mono);">' + (r["FY Qtr"] ? escapeHtml(r["FY Qtr"]) : '<span style="color:var(--hv-amber);">[Blank]</span>') + '</td>' +
              '<td>' + flagsHtml + '</td>' +
            '</tr>'
          );
        }).join("");
      }
    }

    function wireSeg(selector, onChange) {
      document.querySelectorAll(selector + " .seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          var v = e.currentTarget.getAttribute("data-val");
          document.querySelectorAll(selector + " .seg-btn").forEach(function (b) {
            var act = b.getAttribute("data-val") === v;
            b.classList.toggle("is-active", act);
            b.setAttribute("aria-checked", act ? "true" : "false");
          });
          onChange(v);
        });
      });
    }

    wireSeg("#gen-rows-group", function (v) { state.genConfig.rowCount = Number(v); renderGeneratorOutput(); });
    wireSeg("#gen-currency-group", function (v) { state.genConfig.currency = v; renderGeneratorOutput(); });
    wireSeg("#gen-dist-group", function (v) { state.genConfig.distribution = v; renderGeneratorOutput(); });

    if ($("gen-region-mix")) {
      $("gen-region-mix").addEventListener("change", function (e) {
        state.genConfig.regionMix = e.target.value;
        renderGeneratorOutput();
      });
    }

    [
      { id: "gen-phantom", key: "phantomPct", lbl: "gen-phantom-val" },
      { id: "gen-zombie", key: "zombiePct", lbl: "gen-zombie-val" },
      { id: "gen-missing-qtr", key: "missingQtrPct", lbl: "gen-missing-qtr-val" },
      { id: "gen-probanomaly", key: "probAnomalyPct", lbl: "gen-probanomaly-val" },
      { id: "gen-standalone", key: "standalonePct", lbl: "gen-standalone-val" }
    ].forEach(function (s) {
      var el = $(s.id);
      if (!el) return;
      el.addEventListener("input", function () {
        state.genConfig[s.key] = Number(el.value);
        if ($(s.lbl)) $(s.lbl).textContent = el.value + "%";
        renderGeneratorOutput();
      });
    });

    function triggerDownload(filename, content, mime) {
      var blob = new Blob([content], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    if ($("btn-gen-regenerate")) {
      $("btn-gen-regenerate").addEventListener("click", function () {
        state.genConfig.seed = Math.floor(Math.random() * 900000) + 100000;
        renderGeneratorOutput();
        showToast("Generated fresh anonymised synthetic pipeline (seed #" + state.genConfig.seed + ").");
      });
    }

    if ($("btn-gen-csv")) {
      $("btn-gen-csv").addEventListener("click", function () {
        if (!state.generated) return;
        var csv = serializeRowsToCsv(state.generated.rows);
        var fname = "helmsman-synthetic-" + state.genConfig.rowCount + "-" + state.genConfig.distribution + ".csv";
        triggerDownload(fname, csv, "text/csv;charset=utf-8");
        showToast("Downloaded " + fname + " (" + state.genConfig.rowCount + " rows, zero PII).");
      });
    }

    if ($("btn-gen-json")) {
      $("btn-gen-json").addEventListener("click", function () {
        if (!state.generated) return;
        var payload = {
          schema: "helmsman-synthetic-crm-v1",
          containsPII: false,
          config: state.genConfig,
          summary: state.generated.stats,
          records: state.generated.rows.map(function (r) { return r.raw; })
        };
        var fname = "helmsman-synthetic-" + state.genConfig.rowCount + "-" + state.genConfig.distribution + ".json";
        triggerDownload(fname, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
        showToast("Downloaded " + fname + " (" + state.genConfig.rowCount + " records, zero PII).");
      });
    }

    /* ---------------- TAB 3: MULTI-PACKAGE PRICING CONFIGURATOR ---------------- */
    function renderPricing() {
      var pr = state.pricing;
      var addon = pr.voiceAddon ? VOICE_ADDON_EUR : 0;
      if ($("pr-seats-val")) $("pr-seats-val").textContent = pr.seats + " users";
      if ($("pr-seats")) $("pr-seats").value = pr.seats;

      var grid = $("packages-grid");
      if (grid) {
        grid.innerHTML = PACKAGES.map(function (pkg) {
          var isSel = pkg.id === pr.packageId;
          var unit = pkg.monthlyPerUser + addon;
          var annual = unit * pr.seats * 12;
          return (
            '<button type="button" class="pkg-card' + (isSel ? " is-selected" : "") + '" data-pkg="' + pkg.id + '" role="radio" aria-checked="' + (isSel ? "true" : "false") + '">' +
              '<div>' +
                '<span class="pkg-ribbon' + (pkg.recommended ? " is-recommended" : "") + '">' + escapeHtml(pkg.ribbon) + '</span>' +
                '<h3 class="pkg-name">' + escapeHtml(pkg.name) + '</h3>' +
                '<div class="pkg-price">€' + unit + ' <span>/ user / mo</span></div>' +
                '<div class="pkg-annual-line">' + formatCurrency(annual, "EUR", false) + ' / yr for ' + pr.seats + ' users</div>' +
                '<ul class="pkg-features">' +
                  pkg.features.map(function (f) { return '<li>' + escapeHtml(f) + '</li>'; }).join("") +
                '</ul>' +
              '</div>' +
              '<div class="pill" style="align-self:flex-start;">' + (isSel ? "✓ Selected Package" : "Select to Compare") + '</div>' +
            '</button>'
          );
        }).join("");

        grid.querySelectorAll(".pkg-card").forEach(function (card) {
          card.addEventListener("click", function (e) {
            state.pricing.packageId = e.currentTarget.getAttribute("data-pkg");
            renderPricing();
          });
        });
      }

      var activePkg = PACKAGES.find(function (x) { return x.id === pr.packageId; }) || PACKAGES[2];
      var unitPrice = activePkg.monthlyPerUser + addon;
      var helmMonthly = unitPrice * pr.seats;
      var helmAnnual = helmMonthly * 12;
      var usAnnual = US_STACK_MONTHLY_PER_USER * pr.seats * 12 + US_STACK_ONBOARDING_EUR;
      var savings = Math.max(0, usAnnual - helmAnnual);
      var savingsPct = Math.round((savings / usAnnual) * 100);
      var paybackDeals = (helmAnnual / Math.max(10000, pr.avgDeal)).toFixed(1);

      if ($("cmp-heading")) $("cmp-heading").textContent = activePkg.name + " vs US 3-Tool Stack (" + pr.seats + " Users)";
      if ($("cmp-savings-pct")) $("cmp-savings-pct").textContent = "Save " + savingsPct + "%";
      if ($("cmp-helmsman-label")) $("cmp-helmsman-label").textContent = activePkg.name + (pr.voiceAddon ? " + Spatial Voice" : "");
      if ($("cmp-helmsman-annual")) $("cmp-helmsman-annual").textContent = formatCurrency(helmAnnual, "EUR", false) + " / yr";
      if ($("cmp-us-annual")) $("cmp-us-annual").textContent = formatCurrency(usAnnual, "EUR", false) + " / yr";
      if ($("cmp-bar-helmsman")) $("cmp-bar-helmsman").style.width = Math.min(100, Math.max(12, Math.round((helmAnnual / usAnnual) * 100))) + "%";
      if ($("cmp-savings-eur")) $("cmp-savings-eur").textContent = formatCurrency(savings, "EUR", false);
      if ($("cmp-monthly-eur")) $("cmp-monthly-eur").textContent = formatCurrency(helmMonthly, "EUR", false) + " / mo";
      if ($("cmp-payback-deals")) $("cmp-payback-deals").textContent = paybackDeals + " deals";
    }

    if ($("pr-seats")) {
      $("pr-seats").addEventListener("input", function (e) {
        state.pricing.seats = Number(e.target.value);
        renderPricing();
      });
    }

    document.querySelectorAll(".seat-preset").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        state.pricing.seats = Number(e.currentTarget.getAttribute("data-seats"));
        renderPricing();
      });
    });

    if ($("pr-voice-addon")) {
      $("pr-voice-addon").addEventListener("change", function (e) {
        state.pricing.voiceAddon = !!e.target.checked;
        renderPricing();
      });
    }

    if ($("pr-avg-deal")) {
      $("pr-avg-deal").addEventListener("change", function (e) {
        state.pricing.avgDeal = Number(e.target.value);
        renderPricing();
      });
    }

    /* ---------------- TAB 4: SALES PITCH & REHEARSAL STUDIO ---------------- */
    function renderPitchStudio() {
      var selector = $("story-selector-grid");
      if (selector) {
        selector.innerHTML = PITCH_STORIES.map(function (st) {
          var isAct = st.id === state.pitch.storyId;
          return (
            '<button type="button" class="story-btn' + (isAct ? " is-active" : "") + '" data-story="' + st.id + '" role="radio" aria-checked="' + (isAct ? "true" : "false") + '">' +
              '<span class="story-code">' + escapeHtml(st.code) + '</span>' +
              '<span class="story-title">' + escapeHtml(st.shortTitle) + '</span>' +
              '<span class="story-target">' + escapeHtml(st.targetPkg) + '</span>' +
            '</button>'
          );
        }).join("");

        selector.querySelectorAll(".story-btn").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            state.pitch.storyId = e.currentTarget.getAttribute("data-story");
            renderPitchStudio();
          });
        });
      }

      var activeStory = PITCH_STORIES.find(function (s) { return s.id === state.pitch.storyId; }) || PITCH_STORIES[0];
      if ($("pitch-story-badge")) $("pitch-story-badge").textContent = activeStory.code + " · " + activeStory.targetPkg;
      if ($("pitch-story-title")) $("pitch-story-title").textContent = activeStory.title;

      var bodyEl = $("pitch-script-body");
      if (bodyEl) {
        if (state.pitch.view === "elevator") {
          bodyEl.innerHTML =
            '<div class="script-block">' +
              '<div class="script-block-label">60-Second Executive Elevator Pitch</div>' +
              '<p class="script-quote">"' + escapeHtml(activeStory.elevator) + '"</p>' +
            '</div>' +
            '<div class="script-block">' +
              '<div class="script-block-label">Recommended Closing Question</div>' +
              '<p class="script-quote">' + escapeHtml(activeStory.discovery.close) + '</p>' +
            '</div>';
        } else {
          bodyEl.innerHTML =
            '<div class="script-block">' +
              '<div class="script-block-label">1. Executive Hook (0:00 – 0:45)</div>' +
              '<p class="script-quote">"' + escapeHtml(activeStory.discovery.hook) + '"</p>' +
            '</div>' +
            '<div class="script-block">' +
              '<div class="script-block-label">2. Commercial Teaching Insight (0:45 – 2:00)</div>' +
              '<p class="script-quote">' + escapeHtml(activeStory.discovery.insight) + '</p>' +
            '</div>' +
            '<div class="script-block">' +
              '<div class="script-block-label">3. Discovery Questions (2:00 – 4:15)</div>' +
              '<ol class="script-q-list">' +
                activeStory.discovery.questions.map(function (q) { return '<li>' + escapeHtml(q) + '</li>'; }).join("") +
              '</ol>' +
            '</div>' +
            '<div class="script-block">' +
              '<div class="script-block-label">4. 48-Hour Proof Close (4:15 – 5:00)</div>' +
              '<p class="script-quote">' + escapeHtml(activeStory.discovery.close) + '</p>' +
            '</div>';
        }
      }
    }

    wireSeg("#pitch-view-group", function (v) {
      state.pitch.view = v;
      setTimerDuration(v === "elevator" ? 60 : 300);
      renderPitchStudio();
    });

    // Rehearsal Countdown Timer
    function formatClock(secs) {
      var m = Math.floor(secs / 60);
      var s = secs % 60;
      return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    }

    function updateTimerUI() {
      var p = state.pitch;
      var disp = $("pitch-timer-display");
      if (disp) {
        disp.textContent = formatClock(p.remainingSecs);
        disp.classList.toggle("is-warning", p.remainingSecs > 0 && p.remainingSecs <= 15);
        disp.classList.toggle("is-done", p.remainingSecs === 0);
      }
      var pct = p.durationSecs > 0 ? Math.round((p.remainingSecs / p.durationSecs) * 100) : 0;
      if ($("pitch-timer-bar")) $("pitch-timer-bar").style.width = pct + "%";

      var status = $("pitch-timer-status");
      if (status) {
        if (p.remainingSecs === 0) status.textContent = "⏱ Time Up — Wrap With Closing Question!";
        else if (!p.running && p.remainingSecs === p.durationSecs) status.textContent = "Ready · Click Start to Rehearse";
        else if (!p.running) status.textContent = "Paused · " + formatClock(p.remainingSecs) + " left";
        else if (p.remainingSecs <= 15) status.textContent = "⚡ Final 15 Seconds — Ask Closing Question";
        else status.textContent = "● Rehearsing Live…";
      }

      if ($("btn-timer-start")) {
        $("btn-timer-start").textContent = p.running ? "⏸ Pause Timer" : "▶ Start Timer";
      }
    }

    function stopPitchTimer() {
      if (state.pitch.intervalId) {
        clearInterval(state.pitch.intervalId);
        state.pitch.intervalId = null;
      }
      state.pitch.running = false;
      updateTimerUI();
    }

    function setTimerDuration(secs) {
      stopPitchTimer();
      state.pitch.durationSecs = secs;
      state.pitch.remainingSecs = secs;
      document.querySelectorAll("#pitch-duration-group .seg-btn").forEach(function (b) {
        b.classList.toggle("is-active", Number(b.getAttribute("data-secs")) === secs);
      });
      updateTimerUI();
    }

    document.querySelectorAll("#pitch-duration-group .seg-btn").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        setTimerDuration(Number(e.currentTarget.getAttribute("data-secs")));
      });
    });

    if ($("btn-timer-start")) {
      $("btn-timer-start").addEventListener("click", function () {
        if (state.pitch.running) {
          stopPitchTimer();
          return;
        }
        if (state.pitch.remainingSecs <= 0) {
          state.pitch.remainingSecs = state.pitch.durationSecs;
        }
        state.pitch.running = true;
        updateTimerUI();
        state.pitch.intervalId = setInterval(function () {
          state.pitch.remainingSecs -= 1;
          if (state.pitch.remainingSecs <= 0) {
            state.pitch.remainingSecs = 0;
            stopPitchTimer();
            showToast("⏱ Rehearsal timer complete!");
          } else {
            updateTimerUI();
          }
        }, 1000);
      });
    }

    if ($("btn-timer-reset")) {
      $("btn-timer-reset").addEventListener("click", function () {
        setTimerDuration(state.pitch.durationSecs);
      });
    }

    // 8 Interactive Objection Flip-Cards
    function renderObjections() {
      var grid = $("objections-grid");
      if (!grid) return;
      grid.innerHTML = OBJECTIONS.map(function (obj, idx) {
        return (
          '<button type="button" class="flip-card" data-obj-id="' + obj.id + '" aria-pressed="false">' +
            '<div class="flip-card-inner">' +
              '<div class="flip-face flip-front">' +
                '<div>' +
                  '<span class="obj-num">Objection 0' + (idx + 1) + ' · ' + escapeHtml(obj.title) + '</span>' +
                  '<p class="obj-quote">' + escapeHtml(obj.quote) + '</p>' +
                '</div>' +
                '<span class="obj-hint">Click to flip for Helmsman Reframe →</span>' +
              '</div>' +
              '<div class="flip-face flip-back">' +
                '<div>' +
                  '<span class="obj-num">Executive Reframe</span>' +
                  '<p class="obj-answer">' + escapeHtml(obj.answer) + '</p>' +
                '</div>' +
                '<span class="obj-proof">✓ ' + escapeHtml(obj.proof) + '</span>' +
              '</div>' +
            '</div>' +
          '</button>'
        );
      }).join("");

      grid.querySelectorAll(".flip-card").forEach(function (card) {
        card.addEventListener("click", function (e) {
          var el = e.currentTarget;
          var flipped = el.classList.toggle("is-flipped");
          el.setAttribute("aria-pressed", flipped ? "true" : "false");
        });
      });
    }

    if ($("btn-flip-all")) {
      $("btn-flip-all").addEventListener("click", function (e) {
        state.pitch.allFlipped = !state.pitch.allFlipped;
        document.querySelectorAll("#objections-grid .flip-card").forEach(function (c) {
          c.classList.toggle("is-flipped", state.pitch.allFlipped);
          c.setAttribute("aria-pressed", state.pitch.allFlipped ? "true" : "false");
        });
        e.currentTarget.textContent = state.pitch.allFlipped ? "Reset All Cards" : "Flip All Cards";
      });
    }

    /* ---------------- INITIAL RENDER ---------------- */
    renderLaunchpad();
    renderGeneratorOutput();
    renderPricing();
    renderPitchStudio();
    updateTimerUI();
    renderObjections();
  }

  // Export engine helpers for headless verification
  global.HelmsmanHubEngine = {
    CSV_HEADERS: CSV_HEADERS,
    SOLUTIONS: SOLUTIONS,
    PACKAGES: PACKAGES,
    PITCH_STORIES: PITCH_STORIES,
    OBJECTIONS: OBJECTIONS,
    generateSyntheticDataset: generateSyntheticDataset,
    serializeRowsToCsv: serializeRowsToCsv
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initHub);
    } else {
      initHub();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
