// Set current copyright year
const yearEl = document.getElementById("year");
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

// Dual-brand accessible Dark / Light theme toggle (Helmsman Dark <-> K-Vision Light)
const htmlEl = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");

function applyTheme(theme) {
  htmlEl.setAttribute("data-theme", theme);
  if (themeLabel) {
    themeLabel.textContent = theme === "dark" ? "K-Vision Light" : "Helmsman Dark";
  }
  try {
    localStorage.setItem("hv_theme", theme);
  } catch (_) {}
}

try {
  const saved = localStorage.getItem("hv_theme");
  if (saved === "light" || saved === "dark") {
    applyTheme(saved);
  }
} catch (_) {}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const current = htmlEl.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  });
}

// Mobile navigation toggle
const navToggle = document.getElementById("nav-toggle");
const navLinks = document.getElementById("nav-links");

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const expanded = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!expanded));
    navLinks.classList.toggle("open");
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// Section 4: 4-Stage Cybernetic Platform Interactive Stepper
const STAGES = {
  connect: {
    badge: "Stage 01 · Live in v0.1",
    title: "Data Quality & Business-Aware Imputation Gate",
    desc: "Connect Salesforce, HubSpot, Microsoft 365, or start in 5 minutes with an anonymised CSV export through our interactive Column Mapping Wizard. Immutable weekly snapshots protect your forecast history while domain rules strip phantom closed-lost numbers and protect structural blanks.",
    bullets: [
      "Automatically strips phantom probability on Closed Lost deals (proven: £79,240 caught in baseline test data).",
      "Deterministically derives missing fiscal quarters (46 rows) and flags probability anomalies (£3.81M caught).",
      "Never blindly imputes structural blanks like standalone companies without a Parent Account (371 protected)."
    ],
    metrics: [
      { label: "Audit Proof", value: "1,024 rows", sub: "Cleaned in < 2 seconds" },
      { label: "Phantom Lost Removed", value: "£79,240", sub: "5 Closed Lost rows fixed" },
      { label: "Structural Blanks Safe", value: "371 accounts", sub: "Zero blind imputation" }
    ]
  },
  sense: {
    badge: "Stage 02 · Internal + External Intelligence",
    title: "Unified Diagnostics, Pain/Gain & Black Swan Overrides",
    desc: "Combine CRM pipeline velocity with finance, support, and external market signals to classify buyer motivation—Pain (Save Money) vs. Gain (Gain Money)—and detect macro shocks before managers penalise reps for events outside their control.",
    bullets: [
      "Live Target · Clean Weighted Pipeline · GAP · Traffic-Light tracking across Global, Region, BU, and Rep.",
      "Black Swan Override pauses quota pressure and pivots pitch messaging during sudden market disruptions.",
      "Separates genuine skill gaps from manager-rep fit and macro headwinds."
    ],
    metrics: [
      { label: "Regional Triage", value: "< 15 sec", sub: "Spot Red GAP immediately" },
      { label: "Trajectory History", value: "12 Weeks", sub: "Immutable snapshot curve" },
      { label: "What-If Engine", value: "Real-Time", sub: "Includes burnout guardrails" }
    ]
  },
  act: {
    badge: "Stage 03 · Live in v0.1",
    title: "Forced Binary-Choice Action Engine (Human-in-the-Loop)",
    desc: "Passive dashboards create fatigue. Every Helmsman finding terminates in a concrete binary choice or an editable, ready-to-send draft backed by cited CRM evidence—and nothing external ever goes out without human approval.",
    bullets: [
      "Cited deal evidence attached to every recommendation (opportunity ID, stage norm vs. actual probability).",
      "Editable drafts for rescue emails, 1:1 prep checklists, and good-news team recognition.",
      "Every Approve or Dismiss decision is logged in a permanent Audit Trail with live ROI tracking."
    ],
    metrics: [
      { label: "Decision Model", value: "Binary HITL", sub: "Approve Draft vs. Alternative" },
      { label: "Governance", value: "100% Audited", sub: "Timestamped actor trail" },
      { label: "Exportable Brief", value: "1-Click PDF", sub: "48h Executive Hygiene Report" }
    ]
  },
  train: {
    badge: "Stage 04 · Phase 3 Roadmap (Web First → Optional VR)",
    title: "Adaptive AI Skills Gym (Challenger + EASI + Outliers)",
    desc: "Bridge the 80% 30-day training forgetting curve with targeted, bite-sized voice/text roleplay tailored to each seller’s EASI personality strengths and upcoming real deals—expanding to optional VR headsets in Phase 4 once web ROI is proven.",
    bullets: [
      "Simulated Challenger customer personas calibrated to statistical outlier and Black Swan scenarios.",
      "Live behavioural scorecard tracking Empathy, Confidence, Listening, and Value Framing.",
      "Zero automated HR scoring—built purely to coach and inspire individual growth."
    ],
    metrics: [
      { label: "Delivery Path", value: "Web First", sub: "Browser voice/text in Phase 3" },
      { label: "Retention Focus", value: "Continuous", sub: "Replaces 1-off workshops" },
      { label: "VR Headsets", value: "Phase 4", sub: "Optional WebXR / Quest" }
    ]
  }
};

const stepperTabs = document.querySelectorAll(".stepper-tab");
const stepperPanel = document.getElementById("stepper-panel");

function renderStage(key) {
  const s = STAGES[key];
  if (!s || !stepperPanel) return;
  stepperPanel.innerHTML = `
    <div class="stepper-content">
      <span class="pill-accent">${s.badge}</span>
      <h3>${s.title}</h3>
      <p>${s.desc}</p>
      <ul class="styled-list">
        ${s.bullets.map((b) => `<li>${b}</li>`).join("")}
      </ul>
    </div>
    <div class="stepper-metrics">
      ${s.metrics
        .map(
          (m) => `
        <div class="metric-tile">
          <span class="metric-label">${m.label}</span>
          <strong>${m.value}</strong>
          <span>${m.sub}</span>
        </div>`
        )
        .join("")}
    </div>
  `;
}

stepperTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    stepperTabs.forEach((t) => {
      t.classList.remove("active");
      t.setAttribute("aria-selected", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    renderStage(btn.dataset.stage);
  });
});

// Section 5: Interactive Role Switcher
const ROLES = {
  cso: {
    badge: "Global Executive Scope",
    title: "Morning Steering Cockpit & Macro Overrides",
    desc: "Spot red regions within 15 seconds, inspect pipeline coverage vs. annual target, trigger Black Swan macro overrides before teams are unfairly penalised, and run What-If coverage simulations.",
    goodnews: "NorthAM is tracking at 100.7% of target (+£0.14M) — one-click recognition draft ready for leadership.",
    actions: [
      "<strong>EUROPE Red (78.0%):</strong> Approve executive deal-desk review draft or reallocate pipeline focus.",
      "<strong>ProbAnomaly (£1.53M @ 25%):</strong> Request deal validation from rep or downgrade forecast category.",
      "<strong>Hygiene Gate (24 far-future dates):</strong> Send 1-click cleanup batch to owners or archive zombie deals."
    ]
  },
  manager: {
    badge: "Regional Director / Sales Manager Scope",
    title: "Coaching Prioritisation & Pre-1:1 Preparation",
    desc: "See exactly which reps need deal support vs. skill coaching vs. drag removal. Walk into every weekly 1:1 with cited pipeline gaps, stage bottlenecks, and EASI-aligned coaching prompts.",
    goodnews: "Two mid-market reps lifted Negotiate-to-Win conversion by 6% this week — praise note drafted.",
    actions: [
      "<strong>1:1 Deal Rescue:</strong> Review 3 stalled Negotiate-to-Win opportunities with targeted coaching checklist.",
      "<strong>Country Resolution (2 ambiguous rows):</strong> Confirm regional assignment or delegate to deal owner.",
      "<strong>Call-Pressure Guardrail:</strong> What-If model warns 2.5× call push triggers burnout — pivot to conversion coaching."
    ]
  },
  rep: {
    badge: "Frontline Sales Rep Scope",
    title: "Personal Deal Co-Pilot & Drag Removal",
    desc: "Start the day with crystal-clear priorities instead of spreadsheets. See personal quota coverage, ready-to-edit follow-up drafts, and bite-sized objection prep before key customer calls.",
    goodnews: "Your weighted pipeline is above target band — top 2 strategic accounts are primed for close this month.",
    actions: [
      "<strong>Account 12007 (£1.53M):</strong> Send executive value recap draft or update close date before forecast lock.",
      "<strong>Pre-1:1 Boss Checklist:</strong> Auto-compiled 3-bullet update ready in 30 seconds — zero manual slide building.",
      "<strong>Focused Skill Drill:</strong> 5-minute Challenger pricing objection rehearsal tailored to your next call."
    ]
  },
  mkt: {
    badge: "Marketing & Customer Success Scope",
    title: "Aligned Demand Generation & Renewal Protection",
    desc: "Bridge the gap between pipeline targets and campaign focus. See exactly which regions or segments lack early-stage coverage and catch silent renewal risks before they churn.",
    goodnews: "Inbound demand in Nordics raised early-stage coverage from 3.4× to 4.6× in four weeks.",
    actions: [
      "<strong>EUROPE Coverage Gap:</strong> Shift campaign spend toward high-converting enterprise segments or approve partner webinar.",
      "<strong>Pain vs. Gain Messaging:</strong> Pivot ad copy from 'Growth' to 'Cost Savings' in macro-pressured verticals.",
      "<strong>Renewal Signal:</strong> Flagged support ticket spike on strategic account — trigger joint CS + AE check-in."
    ]
  }
};

const roleTabs = document.querySelectorAll(".role-tab");
const roleBadge = document.getElementById("role-badge");
const roleTitle = document.getElementById("role-title");
const roleDesc = document.getElementById("role-desc");
const roleGoodnews = document.getElementById("role-goodnews");
const roleActions = document.getElementById("role-actions");

roleTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    const r = ROLES[btn.dataset.role];
    if (!r) return;
    roleTabs.forEach((t) => {
      t.classList.remove("active");
      t.setAttribute("aria-selected", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    if (roleBadge) roleBadge.textContent = r.badge;
    if (roleTitle) roleTitle.textContent = r.title;
    if (roleDesc) roleDesc.textContent = r.desc;
    if (roleGoodnews) roleGoodnews.textContent = r.goodnews;
    if (roleActions) {
      roleActions.innerHTML = r.actions.map((a) => `<li>${a}</li>`).join("");
    }
  });
});

// Subtle scroll-reveal animation
const revealElements = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  revealElements.forEach((el) => observer.observe(el));
} else {
  revealElements.forEach((el) => el.classList.add("is-visible"));
}
