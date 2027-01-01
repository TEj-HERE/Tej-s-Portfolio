/* global gsap, ScrollTrigger */
/**
 * Scroll choreography + lazy viewport videos.
 * Cards wrap in .card-stage so GSAP can turn them without fighting hover tilt.
 */
(function () {
  const observers = [];
  const triggers = [];
  let hoverBound = false;

  function reducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function isCoarse() {
    return window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  }

  function isNarrow() {
    return window.innerWidth < 920;
  }

  function wrapCard(el) {
    if (!el || el.parentElement?.classList.contains("card-stage")) {
      return el?.parentElement || el;
    }
    const stage = document.createElement("div");
    stage.className = "card-stage";
    if (el.classList.contains("reveal")) {
      el.classList.remove("reveal");
      el.classList.add("in");
    }
    el.parentNode.insertBefore(stage, el);
    stage.appendChild(el);
    return stage;
  }

  function wrapAllCards() {
    const sel = [
      ".about-photo",
      ".about-content",
      ".cards-grid > .card",
      ".edu-card",
      ".achievement-chip",
      ".tl-card",
    ].join(",");
    document.querySelectorAll(sel).forEach(wrapCard);
  }

  function mountVideo(video) {
    const source = video.querySelector("source[data-src]");
    if (source && !source.getAttribute("src")) {
      source.setAttribute("src", source.getAttribute("data-src"));
      video.load();
    }
  }

  function unmountPause(video) {
    video.pause();
  }

  function cardFacingUser(video) {
    const stage = video.closest(".card-stage") || video.closest(".about-photo") || video.parentElement;
    if (!stage) return true;
    if (reducedMotion()) return true;
    if (!stage.classList.contains("card-stage")) return true;
    return stage.classList.contains("is-flat");
  }

  function setupLazyVideos() {
    const videos = Array.from(document.querySelectorAll("video[data-loop-video]"));
    if (!videos.length) return;

    videos.forEach((video) => {
      video.pause();
      video.removeAttribute("autoplay");
      video.preload = "none";
    });

    if (reducedMotion()) return;

    if (!("IntersectionObserver" in window)) {
      videos.forEach((video) => {
        mountVideo(video);
        video.play().catch(() => {});
      });
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          const visible = entry.isIntersecting && entry.intersectionRatio >= 0.45;
          if (visible && cardFacingUser(video)) {
            mountVideo(video);
            video.play().catch(() => {});
          } else {
            unmountPause(video);
          }
        });
      },
      { threshold: [0, 0.45, 0.6], rootMargin: "0px" }
    );

    videos.forEach((video) => io.observe(video));
    observers.push(io);
  }

  function setupHoverTilt() {
    if (reducedMotion() || isCoarse() || hoverBound) return;
    hoverBound = true;

    document.querySelectorAll(".card-stage").forEach((stage) => {
      const card = stage.firstElementChild;
      if (!card) return;
      let raf = 0;
      let tx = 0;
      let ty = 0;
      let cx = 0;
      let cy = 0;
      let mx = 50;
      let my = 50;
      let inside = false;

      function frame() {
        if (card.classList.contains("card-fly-out")) {
          raf = requestAnimationFrame(frame);
          return;
        }
        cx += (tx - cx) * 0.16;
        cy += (ty - cy) * 0.16;
        card.style.transform = `perspective(1200px) rotateX(${cy}deg) rotateY(${cx}deg) translateZ(${inside ? 18 : 0}px)`;
        card.style.setProperty("--card-mx", `${mx}%`);
        card.style.setProperty("--card-my", `${my}%`);
        if (Math.abs(cx) > 0.04 || Math.abs(cy) > 0.04 || inside) {
          raf = requestAnimationFrame(frame);
        } else {
          card.style.transform = "";
          raf = 0;
        }
      }

      stage.addEventListener(
        "pointerenter",
        () => {
          inside = true;
          if (!raf) raf = requestAnimationFrame(frame);
        },
        { passive: true }
      );
      stage.addEventListener(
        "pointermove",
        (e) => {
          const r = stage.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          tx = x * 10;
          ty = -y * 8;
          mx = ((e.clientX - r.left) / r.width) * 100;
          my = ((e.clientY - r.top) / r.height) * 100;
        },
        { passive: true }
      );
      stage.addEventListener(
        "pointerleave",
        () => {
          inside = false;
          tx = 0;
          ty = 0;
          if (!raf) raf = requestAnimationFrame(frame);
        },
        { passive: true }
      );
    });
  }

  function setupScrollChoreography() {
    wrapAllCards();

    if (reducedMotion() || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
      document.querySelectorAll(".card-stage").forEach((stage) => stage.classList.add("is-flat"));
      setupLazyVideos();
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const hero = document.querySelector(".hero");
    if (hero && window.__heroScroll) {
      const heroTween = gsap.to(window.__heroScroll, {
        p: 1,
        ease: "none",
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.22,
        },
      });
      triggers.push(heroTween.scrollTrigger);
    }

    const narrow = isNarrow();
    const startRotY = narrow ? 10 : 22;
    const startRotX = narrow ? 6 : 12;
    const startZ = narrow ? -40 : -90;

    document.querySelectorAll(".card-stage").forEach((stage, index) => {
      const fromLeft = index % 2 === 0;
      // Project cards move as one row and settle early so the grid stays aligned.
      const inGrid = !!stage.closest(".cards-grid");
      const rotY = inGrid ? 0 : (fromLeft ? -1 : 1) * startRotY;
      gsap.set(stage, {
        transformPerspective: 1200,
        transformStyle: "preserve-3d",
        rotateX: startRotX,
        rotateY: rotY,
        z: startZ,
        opacity: 0.28,
      });

      const tw = gsap.to(stage, {
        rotateX: 0,
        rotateY: 0,
        z: 0,
        opacity: 1,
        ease: "none",
        scrollTrigger: {
          trigger: stage,
          start: inGrid ? "top 100%" : "top 92%",
          end: inGrid ? "top 82%" : "top 48%",
          scrub: inGrid ? 0.4 : 1.45,
          onUpdate: (self) => {
            const flat = self.progress > 0.82;
            stage.classList.toggle("is-flat", flat);
            const video = stage.querySelector("video[data-loop-video]");
            if (!video) return;
            if (flat) {
              const rect = video.getBoundingClientRect();
              const vh = window.innerHeight || 1;
              const visible = rect.top < vh * 0.7 && rect.bottom > vh * 0.3;
              if (visible) {
                const source = video.querySelector("source[data-src]");
                if (source && !source.getAttribute("src")) {
                  source.setAttribute("src", source.getAttribute("data-src"));
                  video.load();
                }
                video.play().catch(() => {});
              }
            } else {
              video.pause();
            }
          },
        },
      });
      triggers.push(tw.scrollTrigger);
    });

    setupHoverTilt();
    setupLazyVideos();
    ScrollTrigger.refresh();
  }

  function cleanupScrollFx() {
    observers.forEach((io) => io.disconnect());
    observers.length = 0;
    if (typeof ScrollTrigger !== "undefined") {
      ScrollTrigger.getAll().forEach((st) => st.kill());
    }
    triggers.length = 0;
  }

  window.setupScrollChoreography = setupScrollChoreography;
  window.cleanupScrollFx = cleanupScrollFx;
  window.addEventListener("pagehide", cleanupScrollFx);
})();
