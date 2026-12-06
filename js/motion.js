/* ==========================================================================
   Smooth scroll (Lenis) and scroll reveals (GSAP ScrollTrigger).
   Public pages only. Transform and opacity only. Respects reduced motion.
   If a library fails to load, a small IntersectionObserver fill-in is used.
   ========================================================================== */
(function () {
  "use strict";
  if (!document.body || document.body.getAttribute("data-page") === "admin") return;
  document.documentElement.classList.add("js-motion");

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var reveals = document.querySelectorAll("[data-reveal]");

  function showAll() {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  if (reduce) {
    document.documentElement.classList.add("is-reduced");
    showAll();
    return;
  }

  var lenis = null;
  if (typeof window.Lenis === "function") {
    try {
      lenis = new window.Lenis({ lerp: 0.12, smoothWheel: true });
      window.__lenis = lenis;
    } catch (e) { lenis = null; }
  }

  if (window.gsap && window.ScrollTrigger) {
    try {
      window.gsap.registerPlugin(window.ScrollTrigger);
      if (lenis) {
        lenis.on("scroll", window.ScrollTrigger.update);
        window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
        window.gsap.ticker.lagSmoothing(0);
      }
      window.gsap.utils.toArray("[data-reveal]").forEach(function (el) {
        window.gsap.fromTo(el,
          { y: 32, opacity: 0 },
          {
            y: 0, opacity: 1, duration: 0.85, ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 90%", once: true }
          }
        );
      });
      window.gsap.utils.toArray("[data-parallax]").forEach(function (el) {
        window.gsap.to(el, {
          y: 36, ease: "none",
          scrollTrigger: {
            trigger: el.closest("section") || el,
            start: "top bottom",
            end: "bottom top",
            scrub: true
          }
        });
      });
      return;
    } catch (e) { /* fall through */ }
  }

  if (lenis) {
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    showAll();
  }
})();
