/* ==========================================================================
   Scroll reveals for public pages.
   Native scrolling only (no smooth-scroll library, no scroll-linked
   animation). Each element fades/slides in once with an IntersectionObserver
   and is then left alone. Transform and opacity only. Respects reduced motion.
   ========================================================================== */
(function () {
  "use strict";
  if (!document.body || document.body.getAttribute("data-page") === "admin") return;
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SEL = "[data-reveal], [data-look]";

  if (reduce || !("IntersectionObserver" in window)) {
    root.classList.add("is-reduced");
    document.querySelectorAll(SEL).forEach(function (el) { el.classList.add("is-in"); });
    window.__mewObserveLooks = function () {
      document.querySelectorAll(SEL).forEach(function (el) { el.classList.add("is-in"); });
    };
    return;
  }

  root.classList.add("js-motion");
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.25, rootMargin: "0px 0px -6% 0px" });

  function observe() {
    document.querySelectorAll(SEL).forEach(function (el) {
      if (!el.classList.contains("is-in") && !el.__mewSeen) { el.__mewSeen = true; io.observe(el); }
    });
  }
  window.__mewObserveLooks = observe;
  observe();
})();
