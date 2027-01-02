/* ============================================================================
 * K-Vision Corporate Website — Shared Navigation, Scroll Reveal & Utilities
 * Zero External Dependencies · British English (en-GB)
 * ============================================================================ */
(function (global) {
  "use strict";

  function initKVision() {
    if (typeof document === "undefined") return;

    // 1. Mobile Navigation Toggle
    var menuBtn = document.getElementById("kv-menu-btn");
    var navEl = document.getElementById("kv-nav");
    if (menuBtn && navEl) {
      menuBtn.addEventListener("click", function () {
        var open = navEl.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
        menuBtn.textContent = open ? "✕ Close" : "☰ Menu";
      });
    }

    // 2. Dynamic Copyright Year
    var yearEls = document.querySelectorAll("[data-kv-year]");
    var yearStr = String(new Date().getFullYear());
    for (var i = 0; i < yearEls.length; i++) {
      yearEls[i].textContent = yearStr;
    }

    // 3. Subtle Scroll Reveal
    var revealEls = document.querySelectorAll(".kv-reveal");
    if (revealEls.length) {
      if (typeof global.IntersectionObserver === "function") {
        var obs = new global.IntersectionObserver(function (entries) {
          for (var e = 0; e < entries.length; e++) {
            if (entries[e].isIntersecting) {
              entries[e].target.classList.add("is-visible");
              obs.unobserve(entries[e].target);
            }
          }
        }, { threshold: 0.12 });
        for (var r = 0; r < revealEls.length; r++) obs.observe(revealEls[r]);
      } else {
        for (var f = 0; f < revealEls.length; f++) revealEls[f].classList.add("is-visible");
      }
    }

    // 4. Copy-to-Clipboard Helper (used on Contact page)
    var toastTimer = null;
    function showToast(msg) {
      var t = document.getElementById("kv-toast");
      if (!t) return;
      t.textContent = msg;
      t.classList.remove("is-hidden");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { t.classList.add("is-hidden"); }, 2800);
    }

    var copyBtns = document.querySelectorAll("[data-copy-text]");
    for (var c = 0; c < copyBtns.length; c++) {
      copyBtns[c].addEventListener("click", function (ev) {
        var val = ev.currentTarget.getAttribute("data-copy-text") || "";
        if (!val) return;
        if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
          global.navigator.clipboard.writeText(val).then(function () {
            showToast("Copied to clipboard: " + val);
          }).catch(function () {
            showToast("Email address: " + val);
          });
        } else {
          showToast("Email address: " + val);
        }
      });
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initKVision);
    } else {
      initKVision();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
