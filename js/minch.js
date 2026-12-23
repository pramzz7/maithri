/* ==========================================================================
   Minch — The Luminaries
   Opening Ignition, WAAPI Entry Cascades, Spotlight & Mood Lab
   ========================================================================== */

(() => {
  "use strict";

  const WA_NUMBER = "919449324436";
  const canAnimate = typeof Element.prototype.animate === "function";

  function animateIn(el, { y = 24, scale = 1, duration = 640, delay = 0 } = {}) {
    if (!el || !canAnimate) return;
    const fromT = scale !== 1 ? `translateY(${y}px) scale(${scale})` : `translateY(${y}px)`;
    const anim = el.animate(
      [
        { opacity: 0, transform: fromT },
        { opacity: 1, transform: "translateY(0px) scale(1)" },
      ],
      {
        duration,
        delay,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both",
      }
    );
    anim.onfinish = () => anim.cancel();
  }

  // --------------------------------------------------------------------------
  // Opening Luminaire Loader → Solo Giant Logo Reveal
  // --------------------------------------------------------------------------
  const loader = document.getElementById("mLoader");
  const loaderMark = document.getElementById("mLoaderMark");
  const loaderLine = document.getElementById("mLoaderLine");
  const heroScroll = document.getElementById("mHeroScroll");
  const heroLogo = document.getElementById("mHeroLogo");
  const heroStack = document.getElementById("mHeroStack");
  const heroRays = document.getElementById("mHeroRays");
  const scrollCue = document.getElementById("mScrollCue");
  const stageItems = Array.from(document.querySelectorAll(".m-stage-item"));

  const clamp01 = (n) => Math.max(0, Math.min(1, n));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const rangeP = (p, start, end) => easeOutCubic(clamp01((p - start) / (end - start)));

  function updateHeroScroll() {
    if (!heroScroll || !heroLogo) return;
    const totalScroll = Math.max(1, heroScroll.offsetHeight - window.innerHeight);
    const rect = heroScroll.getBoundingClientRect();
    const scrolled = Math.max(0, -rect.top);
    const p = clamp01(scrolled / totalScroll);

    // Phase 1: Logo smoothly shrinks & glides upward from dead center
    const logoP = easeOutCubic(clamp01(p / 0.68));
    const isNarrow = window.innerWidth < 640;
    const startScale = isNarrow ? 0.96 : 1.06;
    const endScale = isNarrow ? 0.48 : 0.46;
    const scale = startScale + (endScale - startScale) * logoP;
    const shiftUpPx = (isNarrow ? 195 : 192) * logoP;
    heroLogo.style.transform = `translate(-50%, calc(-50% - ${shiftUpPx.toFixed(1)}px)) scale(${scale.toFixed(3)})`;

    // Fade rays gently as text takes focus
    if (heroRays) {
      heroRays.style.opacity = (1 - logoP * 0.45).toFixed(3);
    }

    // Fade scroll cue right as scrolling begins
    if (scrollCue) {
      const cueOpacity = 1 - clamp01(p / 0.16);
      scrollCue.style.opacity = cueOpacity.toFixed(3);
      scrollCue.style.pointerEvents = cueOpacity > 0.2 ? "auto" : "none";
    }

    // Phase 2: Reveal eyebrow → headline → subtitle → buttons cleanly one by one
    const windows = [
      [0.24, 0.56], // eyebrow
      [0.34, 0.68], // headline
      [0.46, 0.80], // subtitle
      [0.58, 0.92], // buttons
    ];
    stageItems.forEach((el, idx) => {
      const [s, e] = windows[idx] || [0.3, 0.8];
      const ip = rangeP(p, s, e);
      el.style.opacity = ip.toFixed(3);
      el.style.transform = `translateY(${((1 - ip) * 30).toFixed(1)}px)`;
    });

    heroStack?.classList.toggle("is-interactive", p > 0.62);
  }

  let heroRaf = null;
  function scheduleHeroUpdate() {
    if (heroRaf !== null) return;
    heroRaf = requestAnimationFrame(() => {
      heroRaf = null;
      updateHeroScroll();
    });
  }

  window.addEventListener("scroll", scheduleHeroUpdate, { passive: true });
  window.addEventListener("resize", scheduleHeroUpdate, { passive: true });
  updateHeroScroll();

  scrollCue?.addEventListener("click", () => {
    if (!heroScroll) return;
    const totalScroll = Math.max(0, heroScroll.offsetHeight - window.innerHeight);
    const dest = totalScroll * 0.96;
    const start = window.scrollY;
    const dist = dest - start;
    if (Math.abs(dist) < 4) return;
    const t0 = performance.now();
    const dur = 680;
    function step(now) {
      const t = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      try {
        window.scrollTo({ top: start + dist * e, left: 0, behavior: "instant" });
      } catch {
        window.scrollTo(0, start + dist * e);
      }
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  function revealOpeningLogo() {
    const header = document.getElementById("mHeader");
    animateIn(header, { y: -14, duration: 480, delay: 0 });
    const logoImg = heroLogo?.querySelector("img");
    if (logoImg && canAnimate) {
      logoImg.animate(
        [
          { opacity: 0, transform: "scale(0.86)", filter: "drop-shadow(0 0 0 rgba(255, 204, 0, 0))" },
          { opacity: 1, transform: "scale(1)", filter: "drop-shadow(0 22px 60px rgba(255, 204, 0, 0.24))" },
        ],
        { duration: 760, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
      );
    }
    if (scrollCue && canAnimate) {
      scrollCue.animate(
        [
          { opacity: 0, transform: "translate(-50%, 10px)" },
          { opacity: 1, transform: "translate(-50%, 0px)" },
        ],
        { duration: 600, delay: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
    }
    updateHeroScroll();
  }

  function finishLoader() {
    if (loader && !loader.classList.contains("is-hidden")) {
      if (canAnimate) {
        const exit = loader.animate(
          [
            { opacity: 1 },
            { opacity: 0 },
          ],
          { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
        );
        exit.onfinish = () => loader.classList.add("is-hidden");
      } else {
        loader.classList.add("is-hidden");
      }
    }
    revealOpeningLogo();
  }

  if (loader && canAnimate) {
    loaderMark?.animate(
      [
        { opacity: 0, transform: "scale(0.8)" },
        { opacity: 1, transform: "scale(1.04)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 540, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
    );
    loaderLine?.animate(
      [
        { transform: "scaleX(0)" },
        { transform: "scaleX(1)" },
      ],
      { duration: 580, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }
    );
    setTimeout(finishLoader, 620);
  } else {
    finishLoader();
  }

  // --------------------------------------------------------------------------
  // Header scroll state
  // --------------------------------------------------------------------------
  const mHeader = document.getElementById("mHeader");
  const syncHeader = () => mHeader?.classList.toggle("is-scrolled", window.scrollY > 24);
  window.addEventListener("scroll", syncHeader, { passive: true });
  syncHeader();

  // --------------------------------------------------------------------------
  // Interactive Golden Spotlight in Hero
  // --------------------------------------------------------------------------
  const hero = document.getElementById("mHero");
  if (hero) {
    const moveGlow = (e) => {
      const r = hero.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      hero.style.setProperty("--mx", `${x.toFixed(1)}%`);
      hero.style.setProperty("--my", `${y.toFixed(1)}%`);
    };
    hero.addEventListener("pointermove", moveGlow, { passive: true });
    hero.addEventListener("pointerdown", moveGlow, { passive: true });
  }

  // --------------------------------------------------------------------------
  // Scroll Reveal Cascades (WAAPI — smooth everywhere)
  // --------------------------------------------------------------------------
  const revealTargets = Array.from(document.querySelectorAll(".m-reveal, [data-stagger]"));
  if ("IntersectionObserver" in window && canAnimate) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (el.hasAttribute("data-stagger")) {
            Array.from(el.children).forEach((child, i) => {
              animateIn(child, { y: 26, scale: 0.97, duration: 580, delay: Math.min(i * 75, 450) });
            });
          } else {
            animateIn(el, { y: 22, duration: 600 });
          }
          io.unobserve(el);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    revealTargets.forEach((el) => io.observe(el));
  }

  // --------------------------------------------------------------------------
  // Interactive Light Mood Lab (Scene + Dimmer)
  // --------------------------------------------------------------------------
  const SCENES = {
    candle: {
      kelvin: "2700K",
      title: "Candlelight Gold (2700K)",
      desc: "Velvety amber intimacy — ideal for bedrooms, dining rooms, pooja alcoves & evening lounges.",
    },
    gallery: {
      kelvin: "3000K",
      title: "Gallery Warm (3000K)",
      desc: "Balanced inviting warmth — brings out natural marble, wood & brass tones in living rooms and foyers.",
    },
    architect: {
      kelvin: "4000K",
      title: "Architectural Neutral (4000K)",
      desc: "Clean, composed clarity — ideal for kitchens, boutiques, showrooms & contemporary facades.",
    },
  };

  const lab = document.getElementById("mLab");
  const labKelvin = document.getElementById("mLabKelvin");
  const labDimText = document.getElementById("mLabDimText");
  const labTitle = document.getElementById("mLabTitle");
  const labDesc = document.getElementById("mLabDesc");
  const labWa = document.getElementById("mLabWa");
  const dimSlider = document.getElementById("mDimSlider");
  const dimOut = document.getElementById("mDimOut");
  let activeScene = "candle";

  function updateLab() {
    if (!lab) return;
    const s = SCENES[activeScene] || SCENES.candle;
    const dim = Number(dimSlider?.value) || 75;
    lab.setAttribute("data-scene", activeScene);
    lab.style.setProperty("--lab-dim", (dim / 100).toFixed(2));
    if (labKelvin) labKelvin.textContent = s.kelvin;
    if (labDimText) labDimText.textContent = `${dim}% Intensity`;
    if (dimOut) dimOut.textContent = `${dim}%`;
    if (labTitle) labTitle.textContent = s.title;
    if (labDesc) labDesc.textContent = s.desc;
    if (labWa) {
      const msg = `Hello Minch, I like the ${s.title} lighting mood (around ${dim}% brightness). Please suggest fixtures.`;
      labWa.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
    }
  }

  document.querySelectorAll("[data-scene-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeScene = btn.getAttribute("data-scene-btn") || "candle";
      document.querySelectorAll("[data-scene-btn]").forEach((b) => b.classList.toggle("is-active", b === btn));
      updateLab();
    });
  });

  dimSlider?.addEventListener("input", updateLab);
  updateLab();
})();
