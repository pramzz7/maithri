/* ==========================================================================
   Minch — The Luminaries
   Interactive Room Studio, Fixture Showcase, Before/After & Space Recipes
   ========================================================================== */

(() => {
  "use strict";

  const WA_NUMBER = "919449324436";
  // Paste your deployed Google Apps Script Web App URL (ending in /exec) below.
  // Setup guide: docs/minch-coupon-apps-script.gs
  // Leave blank ("") to run in clearly-labeled Preview / Demo mode.
  const COUPON_API_URL = "https://script.google.com/macros/s/AKfycbx6UyQUYY_9IYM881h30pIaT1RSiuj8QmFi9Tdd2CgSQNpl1H5kh32LMDefkJmJSkB-Bw/exec";
  const canAnimate = typeof Element.prototype.animate === "function";

  function animateIn(el, { y = 24, scale = 1, duration = 600, delay = 0 } = {}) {
    if (!el || !canAnimate) return;
    const fromT = scale !== 1 ? `translateY(${y}px) scale(${scale})` : `translateY(${y}px)`;
    const anim = el.animate(
      [
        { opacity: 0, transform: fromT },
        { opacity: 1, transform: "translateY(0px) scale(1)" },
      ],
      { duration, delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
    );
    anim.onfinish = () => anim.cancel();
  }

  // --------------------------------------------------------------------------
  // 1. Opening Loader + Scroll-Choreographed Solo Logo Hero Reveal
  // --------------------------------------------------------------------------
  const loader = document.getElementById("mLoader");
  const loaderMark = document.getElementById("mLoaderMark");
  const loaderLine = document.getElementById("mLoaderLine");
  const heroScroll = document.getElementById("mHeroScroll");
  const heroLogo = document.getElementById("mHeroLogo");
  const heroStack = document.getElementById("mHeroStack");
  const heroRays = document.getElementById("mHeroRays");
  const heroBurst = document.getElementById("mHeroBurst");
  const ring1 = document.getElementById("mRing1");
  const ring2 = document.getElementById("mRing2");
  const logoAura = document.getElementById("mLogoAura");
  const heroHorizon = document.getElementById("mHeroHorizon");
  const heroMotes = Array.from(document.querySelectorAll("#mHeroMotes span"));
  const heroActionBtns = Array.from(document.querySelectorAll("#mHeroStack .m-btn"));
  const scrollCue = document.getElementById("mScrollCue");
  const scrollBar = document.getElementById("mScrollBar");
  const mHeader = document.getElementById("mHeader");
  const stageItems = Array.from(document.querySelectorAll(".m-stage-item"));

  const clamp01 = (n) => Math.max(0, Math.min(1, n));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rangeP = (p, start, end) => easeOutCubic(clamp01((p - start) / (end - start)));
  // Smooth bell curve peaking at 1.0 when p == center
  const bell = (p, center, width) => {
    const d = (p - center) / width;
    return Math.exp(-d * d * 2.2);
  };

  // Precompute starburst directions for the 8 golden motes
  const moteVectors = [
    [-0.38, -0.24], [0.36, -0.28], [-0.30, 0.26], [0.32, 0.22],
    [-0.14, -0.34], [0.42, 0.02], [-0.42, -0.02], [0.12, 0.32],
  ];

  // Continuous slow ray rotation blended with dramatic ignition twist
  let ambientDeg = 0;
  let lastRayT = null;
  let animP = 0;       // currently rendered progress (0 = solo logo, 1 = full hero)
  let targetP = 0;     // desired state (0 or 1)
  let heroAnimStart = null;
  let heroAnimFrom = 0;
  let heroAnimDur = 1280;
  let heroAnimRaf = null;

  let buttonsShown = false;
  function showHeroButtons() {
    if (buttonsShown) return;
    buttonsShown = true;
    heroActionBtns.forEach((btn, i) => {
      if (!canAnimate) {
        btn.style.opacity = "1";
        return;
      }
      btn.style.transition = "none";
      const isPrimary = i === 0;
      const a = btn.animate(
        [
          {
            opacity: 0.2,
            clipPath: "inset(0% 50% 0% 50% round 999px)",
            boxShadow: isPrimary ? "0 0 0px rgba(255, 211, 77, 0)" : "0 0 0px rgba(255, 211, 77, 0)",
          },
          {
            opacity: 1,
            clipPath: "inset(0% 0% 0% 0% round 999px)",
            boxShadow: isPrimary
              ? "0 12px 34px rgba(255, 204, 0, 0.42)"
              : "0 0 24px rgba(230, 190, 88, 0.22)",
            offset: 0.72,
          },
          {
            opacity: 1,
            clipPath: "inset(0% 0% 0% 0% round 999px)",
            boxShadow: isPrimary ? "0 12px 28px rgba(230, 190, 88, 0.22)" : "none",
          },
        ],
        {
          duration: 720,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
        }
      );
      a.onfinish = () => {
        btn.style.opacity = "1";
        btn.style.clipPath = "";
        btn.style.boxShadow = "";
        btn.style.transition = "";
        a.cancel();
      };
    });
  }

  function hideHeroButtons() {
    if (!buttonsShown) return;
    buttonsShown = false;
    heroActionBtns.forEach((btn) => {
      btn.style.opacity = "0";
      btn.style.clipPath = "";
      btn.style.boxShadow = "";
      btn.style.transform = "";
      btn.style.filter = "";
    });
  }

  // Initialize hidden before first scroll reveal
  heroActionBtns.forEach((btn) => { btn.style.opacity = "0"; });

  function renderHeroProgress(p) {
    if (!heroLogo) return;

    // 1. Giant Logo: 3D depth tilt + surge aura + soaring shrink-and-dock
    const logoP = easeInOutCubic(clamp01(p / 0.68));
    const isPhone = window.innerWidth < 768;
    const vh = window.innerHeight;
    const startScale = isPhone ? (vh < 720 ? 0.78 : 0.92) : 1.06;
    const endScale = isPhone ? (vh < 720 ? 0.36 : 0.40) : 0.46;
    const dip = -bell(p, 0.16, 0.13) * 0.05; // theatrical pull-back before ascending
    const scale = startScale + (endScale - startScale) * logoP + dip;
    const shiftUpPx = (isPhone ? Math.min(vh * 0.255, vh < 720 ? 148 : 190) : 192) * logoP;
    const tiltX = bell(p, 0.26, 0.2) * 20;
    heroLogo.style.transform =
      `translate(-50%, calc(-50% - ${shiftUpPx.toFixed(1)}px)) perspective(900px) rotateX(${tiltX.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

    if (logoAura) {
      const auraPeak = 0.4 + bell(p, 0.22, 0.2) * 0.6 - logoP * 0.18;
      logoAura.style.opacity = clamp01(auraPeak).toFixed(3);
      logoAura.style.transform = `scale(${(0.92 + bell(p, 0.22, 0.2) * 0.62).toFixed(3)})`;
    }

    // 2. Central golden ignition burst
    if (heroBurst) {
      const bPeak = bell(p, 0.26, 0.22);
      heroBurst.style.opacity = (bPeak * 0.95).toFixed(3);
      heroBurst.style.transform = `translate(-50%, -50%) scale(${(0.35 + p * 1.18).toFixed(3)})`;
    }

    // 3. Twin champagne-gold shockwave rings exploding outward
    if (ring1) {
      const rp1 = clamp01((p - 0.02) / 0.56);
      const r1Op = Math.sin(rp1 * Math.PI) * 0.95;
      ring1.style.opacity = (rp1 > 0 && rp1 < 1 ? r1Op : 0).toFixed(3);
      ring1.style.transform = `scale(${(0.34 + easeOutCubic(rp1) * 2.65).toFixed(3)})`;
    }
    if (ring2) {
      const rp2 = clamp01((p - 0.14) / 0.56);
      const r2Op = Math.sin(rp2 * Math.PI) * 0.78;
      ring2.style.opacity = (rp2 > 0 && rp2 < 1 ? r2Op : 0).toFixed(3);
      ring2.style.transform = `scale(${(0.28 + easeOutCubic(rp2) * 3.05).toFixed(3)})`;
    }

    // 4. Radial starburst golden mote explosion
    const vw = window.innerWidth;
    heroMotes.forEach((mote, i) => {
      const [vx, vy] = moteVectors[i] || [0.3, -0.2];
      const baseSpread = 0.42 + easeOutCubic(p) * 1.18;
      const mx = vx * vw * baseSpread;
      const my = vy * vh * baseSpread;
      const mScale = 0.75 + bell(p, 0.32, 0.28) * 1.2;
      mote.style.transform = `translate(${mx.toFixed(1)}px, ${my.toFixed(1)}px) scale(${mScale.toFixed(2)})`;
      mote.style.opacity = (0.28 + bell(p, 0.28, 0.28) * 0.72).toFixed(3);
    });

    // 5. Razor-thin golden horizon beam slicing outward under docked logo
    if (heroHorizon) {
      const hp = rangeP(p, 0.32, 0.74);
      const hY = isPhone ? -118 : -88;
      heroHorizon.style.transform = `translate(-50%, ${hY}px) scaleX(${hp.toFixed(3)})`;
      heroHorizon.style.opacity = (hp * 0.94).toFixed(3);
    }

    // Fade scroll cue right as ignition starts
    if (scrollCue) {
      const cueOpacity = 1 - clamp01(p / 0.16);
      scrollCue.style.opacity = cueOpacity.toFixed(3);
      scrollCue.style.pointerEvents = cueOpacity > 0.2 ? "auto" : "none";
    }

    // 6. Choreographed reveal of hero copy (blur-to-sharp + scale + magnetic buttons!)
    const p0 = rangeP(p, 0.30, 0.62);
    if (stageItems[0]) {
      stageItems[0].style.opacity = p0.toFixed(3);
      stageItems[0].style.filter = p0 >= 0.995 ? "" : `blur(${((1 - p0) * 8).toFixed(1)}px)`;
      stageItems[0].style.transform = p0 >= 0.995 ? "" : `translateY(${((1 - p0) * 26).toFixed(1)}px) scale(${(0.9 + p0 * 0.1).toFixed(3)})`;
    }
    const p1 = rangeP(p, 0.38, 0.76);
    if (stageItems[1]) {
      stageItems[1].style.opacity = p1.toFixed(3);
      stageItems[1].style.filter = p1 >= 0.995 ? "" : `blur(${((1 - p1) * 14).toFixed(1)}px)`;
      stageItems[1].style.transform = p1 >= 0.995 ? "" : `translateY(${((1 - p1) * 28).toFixed(1)}px) scale(${(1.12 - p1 * 0.12).toFixed(3)})`;
    }
    const p2 = rangeP(p, 0.50, 0.86);
    if (stageItems[2]) {
      stageItems[2].style.opacity = p2.toFixed(3);
      stageItems[2].style.filter = p2 >= 0.995 ? "" : `blur(${((1 - p2) * 8).toFixed(1)}px)`;
      stageItems[2].style.transform = p2 >= 0.995 ? "" : `translateY(${((1 - p2) * 24).toFixed(1)}px)`;
    }
    const p3 = rangeP(p, 0.54, 0.90);
    if (stageItems[3]) {
      stageItems[3].style.opacity = p3 > 0.01 ? "1" : "0";
      stageItems[3].style.transform = "";
    }
    if (targetP === 1 && p >= 0.56) {
      showHeroButtons();
    } else if (targetP === 0 && p <= 0.45) {
      hideHeroButtons();
    }

    heroStack?.classList.toggle("is-interactive", p > 0.64);
  }

  function stepHeroAnim(now) {
    if (heroAnimStart === null) heroAnimStart = now;
    const t = clamp01((now - heroAnimStart) / heroAnimDur);
    // Slight smooth glide so every single shockwave & flare reads clearly
    const eased = easeInOutCubic(t);
    animP = heroAnimFrom + (targetP - heroAnimFrom) * eased;
    renderHeroProgress(animP);
    if (t < 1) {
      heroAnimRaf = requestAnimationFrame(stepHeroAnim);
    } else {
      animP = targetP;
      renderHeroProgress(animP);
      heroAnimRaf = null;
    }
  }

  function playHeroTo(goal) {
    if (goal === targetP) return;
    targetP = goal;
    heroAnimFrom = animP;
    heroAnimStart = null;
    heroAnimDur = goal === 1 ? 1320 : 760; // majestic 1.32s ignite forward, brisk 0.76s rewind
    if (heroAnimRaf === null) {
      heroAnimRaf = requestAnimationFrame(stepHeroAnim);
    }
  }

  function tickHeroRays(now) {
    if (lastRayT !== null) {
      ambientDeg = (ambientDeg + Math.min(now - lastRayT, 40) * 0.006) % 360;
    }
    lastRayT = now;
    if (heroRays) {
      const twist = easeInOutCubic(animP) * 52;
      const rScale = 1 + bell(animP, 0.3, 0.28) * 0.38;
      heroRays.style.transform = `translate(-50%, -50%) rotate(${(ambientDeg + twist).toFixed(2)}deg) scale(${rScale.toFixed(3)})`;
      const rayOp = 0.62 + bell(animP, 0.26, 0.26) * 0.38 - animP * 0.28;
      heroRays.style.opacity = clamp01(rayOp).toFixed(3);
    }
    requestAnimationFrame(tickHeroRays);
  }
  requestAnimationFrame(tickHeroRays);

  function updateOnScroll() {
    // Header progress line & background
    const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const sp = clamp01(window.scrollY / docMax);
    if (scrollBar) scrollBar.style.transform = `scaleX(${sp.toFixed(4)})`;
    mHeader?.classList.toggle("is-scrolled", window.scrollY > 24);

    if (!heroScroll) return;
    const isPhone = window.innerWidth < 768;
    const totalScroll = Math.max(1, heroScroll.offsetHeight - window.innerHeight);
    const rect = heroScroll.getBoundingClientRect();
    const scrolled = Math.max(0, -rect.top);
    const rawP = clamp01(scrolled / totalScroll);

    if (isPhone) {
      // On phones, touch-dragging scrubs smoothly (or triggers cleanly once past 22%)
      if (rawP >= 0.22) playHeroTo(1);
      else if (rawP <= 0.12) playHeroTo(0);
    } else {
      // On mouse wheel, trigger the FULL 0 -> 1 cinema reel the instant you scroll down!
      if (rawP >= 0.15) playHeroTo(1);
      else if (rawP <= 0.08) playHeroTo(0);
    }
  }

  renderHeroProgress(0);

  let rafPending = false;
  function scheduleScroll() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      updateOnScroll();
    });
  }

  window.addEventListener("scroll", scheduleScroll, { passive: true });
  window.addEventListener("resize", () => {
    renderHeroProgress(animP);
    scheduleScroll();
  }, { passive: true });
  updateOnScroll();

  scrollCue?.addEventListener("click", () => {
    if (!heroScroll) return;
    const totalScroll = Math.max(0, heroScroll.offsetHeight - window.innerHeight);
    const dest = totalScroll * 0.96;
    const start = window.scrollY;
    const dist = dest - start;
    if (Math.abs(dist) < 4) return;
    const t0 = performance.now();
    const dur = 680;
    document.documentElement.style.scrollSnapType = "none";
    function step(now) {
      const t = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      try {
        window.scrollTo({ top: start + dist * e, left: 0, behavior: "instant" });
      } catch {
        window.scrollTo(0, start + dist * e);
      }
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        document.documentElement.style.scrollSnapType = "";
      }
    }
    requestAnimationFrame(step);
  });

  function revealOpeningLogo() {
    animateIn(mHeader, { y: -14, duration: 480, delay: 0 });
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
    updateOnScroll();
  }

  function finishLoader() {
    if (loader && !loader.classList.contains("is-hidden")) {
      if (canAnimate) {
        const exit = loader.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 360,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        });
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
      { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
    );
    loaderLine?.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
      duration: 560,
      easing: "cubic-bezier(0.4, 0, 0.2, 1)",
      fill: "forwards",
    });
    setTimeout(finishLoader, 600);
  } else {
    finishLoader();
  }

  // --------------------------------------------------------------------------
  // 1b. Full-Screen Slide Deck Rail Sync + Click + Keyboard Arrow Navigation
  // --------------------------------------------------------------------------
  const slideTargets = Array.from(document.querySelectorAll("[data-slide]"));
  const railDots = Array.from(document.querySelectorAll(".m-rail-dot"));
  let currentSlide = 0;

  function scrollToSlide(idx) {
    const clamped = Math.max(0, Math.min(slideTargets.length - 1, idx));
    const el = slideTargets[clamped];
    if (!el) return;
    const targetTop = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY));
    const start = window.scrollY;
    const dist = targetTop - start;
    if (Math.abs(dist) < 4) return;
    const t0 = performance.now();
    const dur = Math.min(720, Math.max(380, Math.abs(dist) * 0.42));
    document.documentElement.style.scrollSnapType = "none";
    function step(now) {
      const t = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      try {
        window.scrollTo({ top: start + dist * e, left: 0, behavior: "instant" });
      } catch {
        window.scrollTo(0, start + dist * e);
      }
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        document.documentElement.style.scrollSnapType = "";
      }
    }
    requestAnimationFrame(step);
  }

  function syncActiveSlide() {
    const mid = window.scrollY + window.innerHeight * 0.35;
    let best = 0;
    slideTargets.forEach((el, i) => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      if (mid >= top) best = i;
    });
    if (best !== currentSlide) {
      currentSlide = best;
      railDots.forEach((d, i) => d.classList.toggle("is-active", i === currentSlide));
    }
  }

  railDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const idx = Number(dot.getAttribute("data-slide-target") || 0);
      scrollToSlide(idx);
    });
  });

  window.addEventListener("scroll", () => {
    requestAnimationFrame(syncActiveSlide);
  }, { passive: true });
  syncActiveSlide();

  window.addEventListener("keydown", (e) => {
    const tag = (e.target?.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON") return;
    if (e.key === "ArrowDown" || e.key === "PageDown") {
      e.preventDefault();
      scrollToSlide(currentSlide + 1);
    } else if (e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault();
      scrollToSlide(currentSlide - 1);
    }
  });

  // Hero golden pointer spotlight
  const hero = document.getElementById("mHero");
  if (hero) {
    const moveGlow = (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      hero.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    };
    hero.addEventListener("pointermove", moveGlow, { passive: true });
    hero.addEventListener("pointerdown", moveGlow, { passive: true });
  }

  // Kinetic Marquee Ribbon (driven via rAF so it flows smoothly everywhere)
  const marqueeTrack = document.getElementById("mMarqueeTrack");
  if (marqueeTrack) {
    let mx = 0;
    let lastT = null;
    function tickMarquee(now) {
      if (lastT !== null) {
        const dt = Math.min(now - lastT, 40);
        const half = marqueeTrack.scrollWidth / 2;
        if (half > 0) {
          mx -= dt * 0.045;
          if (Math.abs(mx) >= half) mx += half;
          marqueeTrack.style.transform = `translate3d(${mx.toFixed(1)}px, 0, 0)`;
        }
      }
      lastT = now;
      requestAnimationFrame(tickMarquee);
    }
    requestAnimationFrame(tickMarquee);
  }

  // --------------------------------------------------------------------------
  // Bespoke Per-Slide Cinematic Entrances (WAAPI — smooth on desktop & mobile)
  // --------------------------------------------------------------------------
  function runAnim(el, keyframes, opts) {
    if (!el || !canAnimate) return null;
    const anim = el.animate(keyframes, {
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "both",
      ...opts,
    });
    anim.onfinish = () => anim.cancel();
    return anim;
  }

  function blurFocusHeading(section) {
    const kicker = section.querySelector(".m-kicker");
    const heading = section.querySelector(".m-heading");
    const sub = section.querySelector(".m-sub");
    if (kicker) {
      runAnim(
        kicker,
        [
          { opacity: 0, letterSpacing: "0.52em", transform: "scale(0.92)" },
          { opacity: 1, letterSpacing: "0.28em", transform: "scale(1)" },
        ],
        { duration: 640 }
      );
    }
    if (heading) {
      runAnim(
        heading,
        [
          { opacity: 0, filter: "blur(12px)", transform: "scale(1.06)" },
          { opacity: 1, filter: "blur(0px)", transform: "scale(1)" },
        ],
        { duration: 760, delay: 90 }
      );
    }
    if (sub) {
      runAnim(
        sub,
        [
          { opacity: 0, filter: "blur(6px)", transform: "translateX(-18px)" },
          { opacity: 1, filter: "blur(0px)", transform: "translateX(0px)" },
        ],
        { duration: 640, delay: 190 }
      );
    }
  }

  let compareSweepRaf = null;
  function autoSweepCompare() {
    const comp = document.getElementById("mCompare");
    const rng = document.getElementById("mCompareRange");
    if (!comp || !rng) return;
    if (compareSweepRaf) cancelAnimationFrame(compareSweepRaf);

    let cancelled = false;
    const cancel = () => { cancelled = true; };
    rng.addEventListener("pointerdown", cancel, { once: true });

    const stops = [
      { t: 0, v: 88 },
      { t: 0.42, v: 14 },
      { t: 0.78, v: 58 },
      { t: 1, v: 50 },
    ];
    const t0 = performance.now();
    const dur = 1550;

    function easeInOut(x) {
      return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    }

    function step(now) {
      if (cancelled) return;
      const p = Math.min(1, (now - t0) / dur);
      let val = 50;
      for (let i = 0; i < stops.length - 1; i++) {
        if (p >= stops[i].t && p <= stops[i + 1].t) {
          const local = (p - stops[i].t) / (stops[i + 1].t - stops[i].t);
          val = stops[i].v + (stops[i + 1].v - stops[i].v) * easeInOut(local);
          break;
        }
      }
      rng.value = String(Math.round(val));
      comp.style.setProperty("--split", `${val.toFixed(1)}%`);
      if (p < 1) {
        compareSweepRaf = requestAnimationFrame(step);
      } else {
        compareSweepRaf = null;
      }
    }
    compareSweepRaf = requestAnimationFrame(step);
  }

  let roomPowerTimers = [];
  function playRoomIgnition() {
    roomPowerTimers.forEach(clearTimeout);
    roomPowerTimers = [];
    const order = ["cove", "sconce", "chandelier", "pendant"];
    order.forEach((key) => {
      document.querySelectorAll(`.r-layer[data-layer="${key}"]`).forEach((g) => g.classList.add("is-off"));
    });
    order.forEach((key, i) => {
      roomPowerTimers.push(
        setTimeout(() => {
          const shouldBeOn = lightsOn[key];
          document.querySelectorAll(`.r-layer[data-layer="${key}"]`).forEach((g) => g.classList.toggle("is-off", !shouldBeOn));
        }, 280 + i * 170)
      );
    });
  }

  const lastPlayedSlide = new Map();
  function playSlideChoreography(section) {
    if (!section || !canAnimate) return;
    const id = section.id;
    const now = performance.now();
    // Avoid double-triggering within 700ms of the same entry
    if (now - (lastPlayedSlide.get(id) || -9999) < 700) return;
    lastPlayedSlide.set(id, now);

    blurFocusHeading(section);

    if (id === "room-studio") {
      const roomWrap = section.querySelector(".m-room-wrap");
      runAnim(
        roomWrap,
        [
          { opacity: 0.15, clipPath: "inset(14% 18% 14% 18% round 34px)", transform: "scale(0.92)" },
          { opacity: 1, clipPath: "inset(0% 0% 0% 0% round 18px)", transform: "scale(1)" },
        ],
        { duration: 780, delay: 80 }
      );
      section.querySelectorAll(".m-switch").forEach((sw, i) => {
        runAnim(
          sw,
          [
            { opacity: 0, transform: "perspective(700px) rotateY(-28deg) translateX(30px)" },
            { opacity: 1, transform: "perspective(700px) rotateY(0deg) translateX(0px)" },
          ],
          { duration: 540, delay: 220 + i * 75 }
        );
      });
      section.querySelectorAll(".m-master-row, .m-tone-row, .m-dim-block, #mStudioWa").forEach((el, i) => {
        runAnim(
          el,
          [
            { opacity: 0, filter: "blur(6px)", transform: "translateX(22px)" },
            { opacity: 1, filter: "blur(0px)", transform: "translateX(0px)" },
          ],
          { duration: 520, delay: 420 + i * 65 }
        );
      });
      playRoomIgnition();
    } else if (id === "collections") {
      section.querySelectorAll(".m-ftab").forEach((tab, i) => {
        const offset = (i - 1.5) * 26;
        runAnim(
          tab,
          [
            { opacity: 0, transform: `translateX(${offset}px) scale(0.84)` },
            { opacity: 1, transform: "translateX(0px) scale(1)" },
          ],
          { duration: 520, delay: 140 + Math.abs(i - 1.5) * 55 }
        );
      });
      const stage = section.querySelector(".m-showcase-stage");
      runAnim(
        stage,
        [
          { opacity: 0, clipPath: "circle(10% at 50% 45%)", transform: "scale(0.95)" },
          { opacity: 1, clipPath: "circle(85% at 50% 45%)", transform: "scale(1)" },
        ],
        { duration: 860, delay: 180 }
      );
      const svgBox = section.querySelector(".m-showcase-svg");
      runAnim(
        svgBox,
        [
          { opacity: 0, transform: "scale(0.72) rotate(-10deg)", filter: "blur(8px)" },
          { opacity: 1, transform: "scale(1) rotate(0deg)", filter: "blur(0px)" },
        ],
        { duration: 760, delay: 280 }
      );
      const info = section.querySelector(".m-showcase-info");
      runAnim(
        info,
        [
          { opacity: 0, transform: "translateX(46px)", filter: "blur(8px)" },
          { opacity: 1, transform: "translateX(0px)", filter: "blur(0px)" },
        ],
        { duration: 680, delay: 260 }
      );
    } else if (id === "transform") {
      const comp = section.querySelector(".m-compare");
      runAnim(
        comp,
        [
          { opacity: 0, clipPath: "inset(0% 50% 0% 50% round 24px)", transform: "scale(0.96)" },
          { opacity: 1, clipPath: "inset(0% 0% 0% 0% round 24px)", transform: "scale(1)" },
        ],
        { duration: 780, delay: 140 }
      );
      setTimeout(autoSweepCompare, 560);
    } else if (id === "spaces") {
      section.querySelectorAll(".m-schip").forEach((chip, i) => {
        runAnim(
          chip,
          [
            { opacity: 0, transform: "scale(0.68) rotate(-6deg)", filter: "blur(5px)" },
            { opacity: 1, transform: "scale(1) rotate(0deg)", filter: "blur(0px)" },
          ],
          { duration: 480, delay: 120 + i * 55 }
        );
      });
      const rec = section.querySelector(".m-recipe");
      runAnim(
        rec,
        [
          { opacity: 0, transform: "perspective(1000px) rotateX(18deg) scale(0.94)" },
          { opacity: 1, transform: "perspective(1000px) rotateX(0deg) scale(1)" },
        ],
        { duration: 680, delay: 220 }
      );
      section.querySelectorAll(".m-recipe-pills > div").forEach((pill, i) => {
        runAnim(
          pill,
          [
            { opacity: 0, transform: "perspective(900px) rotateX(-68deg)" },
            { opacity: 1, transform: "perspective(900px) rotateX(0deg)" },
          ],
          { duration: 580, delay: 340 + i * 110 }
        );
      });
      const sparkMark = section.querySelector(".m-spark-inline img");
      runAnim(
        sparkMark,
        [
          { opacity: 0, transform: "scale(0.4) rotate(-32deg)", filter: "drop-shadow(0 0 0px rgba(255, 204, 0, 0))" },
          { opacity: 1, transform: "scale(1.18) rotate(6deg)", filter: "drop-shadow(0 0 34px rgba(255, 224, 90, 0.95))", offset: 0.6 },
          { opacity: 1, transform: "scale(1) rotate(0deg)", filter: "drop-shadow(0 0 16px rgba(255, 204, 0, 0.42))" },
        ],
        { duration: 900, delay: 560 }
      );
    } else if (id === "scratch-offer") {
      const card = section.querySelector(".m-scratch-card");
      runAnim(
        card,
        [
          { opacity: 0, transform: "perspective(1000px) rotateX(14deg) scale(0.92)", filter: "blur(6px)" },
          { opacity: 1, transform: "perspective(1000px) rotateX(0deg) scale(1)", filter: "blur(0px)" },
        ],
        { duration: 760, delay: 120 }
      );
      const stage = section.querySelector("#mScratchStage");
      if (stage && !stage.closest("[hidden]")) {
        runAnim(
          stage,
          [
            { opacity: 0, transform: "scale(0.9) rotate(-1.5deg)" },
            { opacity: 1, transform: "scale(1) rotate(0deg)" },
          ],
          { duration: 640, delay: 260 }
        );
      }
      section.querySelectorAll(".m-odds-strip span").forEach((sp, i) => {
        runAnim(
          sp,
          [
            { opacity: 0, transform: "translateY(8px)" },
            { opacity: 1, transform: "translateY(0px)" },
          ],
          { duration: 420, delay: 320 + i * 65 }
        );
      });
    } else if (id === "gallery") {
      // Grand finale: Showroom double-doors opening + golden rim sheen sweep
      const card = section.querySelector(".m-cta-card");
      runAnim(
        card,
        [
          { opacity: 0.25, clipPath: "inset(0% 48% 0% 48% round 28px)", transform: "scale(0.95)", boxShadow: "0 0 0px rgba(255, 204, 0, 0)" },
          { opacity: 1, clipPath: "inset(0% 0% 0% 0% round 28px)", transform: "scale(1)", boxShadow: "0 30px 70px rgba(0, 0, 0, 0.65), 0 0 42px rgba(255, 204, 0, 0.12)" },
        ],
        { duration: 860, delay: 40 }
      );
      const sheen = section.querySelector(".m-cta-sheen");
      runAnim(
        sheen,
        [
          { transform: "translateX(-125%)" },
          { transform: "translateX(125%)" },
        ],
        { duration: 1050, delay: 560, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
      const status = section.querySelector(".m-cta-status:not([hidden])");
      if (status) {
        runAnim(
          status,
          [
            { opacity: 0, transform: "scale(0.8)" },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 480, delay: 380 }
        );
      }
      const meta = section.querySelector(".m-cta-meta");
      if (meta) {
        runAnim(
          meta,
          [
            { opacity: 0, filter: "blur(5px)", transform: "translateY(10px)" },
            { opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" },
          ],
          { duration: 560, delay: 420 }
        );
      }
      section.querySelectorAll(".m-cta-card .m-btn").forEach((btn, i) => {
        runAnim(
          btn,
          [
            { opacity: 0, transform: "scale(0.82) translateY(12px)" },
            { opacity: 1, transform: "scale(1.04) translateY(-2px)", offset: 0.7 },
            { opacity: 1, transform: "scale(1) translateY(0px)" },
          ],
          { duration: 560, delay: 500 + i * 95 }
        );
      });
      const foot = section.querySelector(".m-footer");
      runAnim(
        foot,
        [
          { opacity: 0, transform: "translateY(14px)", letterSpacing: "0.06em" },
          { opacity: 1, transform: "translateY(0px)", letterSpacing: "normal" },
        ],
        { duration: 680, delay: 520 }
      );
    }
  }

  // Trigger bespoke choreography every time a slide comes into view
  if ("IntersectionObserver" in window && canAnimate) {
    const slideIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            playSlideChoreography(entry.target);
          }
        });
      },
      { threshold: window.innerWidth < 768 ? 0.22 : 0.32 }
    );
    document.querySelectorAll(".m-slide").forEach((el) => slideIO.observe(el));
  }

  // --------------------------------------------------------------------------
  // 2. Interactive Room Studio (Clickable Lights + Switches + Tone + Dimmer)
  // --------------------------------------------------------------------------
  const studio = document.getElementById("mStudio");
  const activeCountEl = document.getElementById("mActiveCount");
  const studioReadout = document.getElementById("mStudioReadout");
  const dimSlider = document.getElementById("mDimSlider");
  const dimOut = document.getElementById("mDimOut");
  const studioWa = document.getElementById("mStudioWa");

  const LIGHT_LABELS = {
    chandelier: "Chandelier",
    pendant: "Pendant",
    sconce: "Wall Sconces",
    cove: "Cove Strip",
  };
  const TONE_LABELS = {
    warm: "3K (Warm)",
    neutral: "4K (Neutral)",
    cool: "6K (Cool)",
  };
  const lightsOn = { chandelier: true, pendant: true, sconce: true, cove: true };
  let studioTone = "warm";

  function syncStudio() {
    if (!studio) return;
    const dim = Number(dimSlider?.value) || 85;
    studio.setAttribute("data-tone", studioTone);
    studio.style.setProperty("--r-dim", (dim / 100).toFixed(2));
    if (dimOut) dimOut.textContent = `${dim}%`;

    const onNames = [];
    Object.keys(lightsOn).forEach((key) => {
      const on = lightsOn[key];
      if (on) onNames.push(LIGHT_LABELS[key]);
      document.querySelectorAll(`.r-layer[data-layer="${key}"]`).forEach((g) => g.classList.toggle("is-off", !on));
      document.querySelectorAll(`[data-toggle-light="${key}"]`).forEach((g) => g.classList.toggle("is-off", !on));
      document.querySelectorAll(`[data-switch="${key}"]`).forEach((btn) => {
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", String(on));
      });
    });

    document.querySelectorAll("[data-m-tone]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-m-tone") === studioTone);
    });

    if (activeCountEl) activeCountEl.textContent = `${onNames.length} / 4 layers on`;
    if (studioReadout) studioReadout.textContent = `${TONE_LABELS[studioTone].split(" ")[0]} · ${dim}%`;

    if (studioWa) {
      const desc = onNames.length ? onNames.join(", ") : "layered decorative lighting";
      const msg = `Hello Minch, I loved layering ${desc} in ${TONE_LABELS[studioTone]} (${dim}%). Please suggest options.`;
      studioWa.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
    }
  }

  document.querySelectorAll("[data-switch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-switch");
      if (!(key in lightsOn)) return;
      lightsOn[key] = !lightsOn[key];
      syncStudio();
    });
  });

  document.querySelectorAll("[data-toggle-light]").forEach((el) => {
    const toggle = () => {
      const key = el.getAttribute("data-toggle-light");
      if (!(key in lightsOn)) return;
      lightsOn[key] = !lightsOn[key];
      syncStudio();
    };
    el.addEventListener("click", toggle);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      }
    });
  });

  document.getElementById("mAllOn")?.addEventListener("click", () => {
    Object.keys(lightsOn).forEach((k) => { lightsOn[k] = true; });
    if (dimSlider) dimSlider.value = "90";
    syncStudio();
  });
  document.getElementById("mLightsOut")?.addEventListener("click", () => {
    Object.keys(lightsOn).forEach((k) => { lightsOn[k] = false; });
    syncStudio();
  });
  document.getElementById("mEveningMode")?.addEventListener("click", () => {
    lightsOn.chandelier = false;
    lightsOn.pendant = true;
    lightsOn.sconce = true;
    lightsOn.cove = true;
    studioTone = "warm";
    if (dimSlider) dimSlider.value = "55";
    syncStudio();
  });

  document.querySelectorAll("[data-m-tone]").forEach((btn) => {
    btn.addEventListener("click", () => {
      studioTone = btn.getAttribute("data-m-tone") || "warm";
      syncStudio();
    });
  });
  dimSlider?.addEventListener("input", syncStudio);
  syncStudio();

  // --------------------------------------------------------------------------
  // 3. Interactive Fixture Showcase + Finish Picker
  // --------------------------------------------------------------------------
  const FIXTURES = {
    chandelier: {
      title: "Chandeliers",
      line: "Crystal cascades, minimalist halo rings & tiered silhouettes built to anchor foyers and living rooms.",
      tags: ["Double-Height", "Crystal & Ring", "Statement"],
      svg: '<svg viewBox="0 0 120 120"><path d="M60 8v22M24 44c0 24 72 24 72 0M60 30v26M24 44v-8M96 44v-8M42 54v16M78 54v16M60 58v22"/><circle cx="42" cy="74" r="5" fill="var(--fx-bulb)" stroke="var(--fx-ray)"/><circle cx="78" cy="74" r="5" fill="var(--fx-bulb)" stroke="var(--fx-ray)"/><circle cx="60" cy="86" r="7" fill="var(--fx-bulb)" stroke="var(--fx-ray)"/><path d="M36 96l-4 8M60 98v9M84 96l4 8" stroke="var(--fx-ray)" opacity="0.6"/></svg>',
    },
    pendant: {
      title: "Hanging Lights",
      line: "Linear dining pendants, alabaster drops & clusters that frame dining tables and kitchen islands.",
      tags: ["Dining Focal", "Clusters", "Every Budget"],
      svg: '<svg viewBox="0 0 120 120"><path d="M32 8v34M60 8v54M88 8v28"/><path d="M20 52c0-8 5-12 12-12s12 4 12 12zM46 72c0-9 6-13 14-13s14 4 14 13zM76 46c0-8 5-12 12-12s12 4 12 12z"/><circle cx="32" cy="54" r="3" fill="var(--fx-bulb)" stroke="var(--fx-ray)"/><circle cx="60" cy="74" r="4" fill="var(--fx-bulb)" stroke="var(--fx-ray)"/><circle cx="88" cy="48" r="3" fill="var(--fx-bulb)" stroke="var(--fx-ray)"/><path d="M24 62l-5 14M40 62l5 14M50 84l-6 14M70 84l6 14M80 56l-4 12M96 56l4 12" stroke="var(--fx-ray)" opacity="0.45"/></svg>',
    },
    sconce: {
      title: "Wall Sconces",
      line: "Up-down architectural washers, bedside glow sconces & mirror accents that sculpt texture onto walls.",
      tags: ["Up-Down Glow", "Bedside", "Textured Walls"],
      svg: '<svg viewBox="0 0 120 120"><rect x="28" y="34" width="12" height="52" rx="4"/><path d="M40 60h18M58 40h28l10 38H52z"/><path d="M62 28l-4-10M72 26v-12M82 28l4-10M62 90l-4 12M72 92v12M82 90l4 12" stroke="var(--fx-ray)" opacity="0.72"/></svg>',
    },
    profile: {
      title: "Profiles & Strips",
      line: "Seamless aluminum profiles, flexible strips & recessed lines for false ceilings, wardrobes, TV walls & stairs.",
      tags: ["Concealed", "Sleek Lines", "Wardrobe & Cove"],
      svg: '<svg viewBox="0 0 120 120"><path d="M16 40h88v12H16z"/><path d="M26 46h4M42 46h4M58 46h4M74 46h4M90 46h4" stroke="var(--fx-bulb)"/><path d="M24 58l-8 26M44 58l-4 30M60 58v32M76 58l4 30M96 58l8 26" stroke="var(--fx-ray)" opacity="0.62"/></svg>',
    },
    track: {
      title: "Track & Spot Lights",
      line: "Adjustable directional spotlights for feature walls, framed art, kitchens, boutiques & modern living rooms.",
      tags: ["Adjustable Aim", "Art & Wall Focus", "Modern"],
      svg: '<svg viewBox="0 0 120 120"><path d="M14 28h92v8H14z"/><path d="M36 36v8M60 36v8M84 36v8"/><g><rect x="28" y="44" width="16" height="22" rx="4" transform="rotate(-14 36 55)"/><ellipse cx="33" cy="66" rx="6" ry="2.5" fill="var(--fx-bulb)" stroke="var(--fx-ray)" transform="rotate(-14 33 66)"/><path d="M27 70l-12 30M39 67l4 33" stroke="var(--fx-ray)" opacity="0.58"/></g><g><rect x="52" y="44" width="16" height="22" rx="4"/><ellipse cx="60" cy="67" rx="6" ry="2.5" fill="var(--fx-bulb)" stroke="var(--fx-ray)"/><path d="M54 71l-6 31M66 71l6 31" stroke="var(--fx-ray)" opacity="0.58"/></g><g><rect x="76" y="44" width="16" height="22" rx="4" transform="rotate(14 84 55)"/><ellipse cx="87" cy="66" rx="6" ry="2.5" fill="var(--fx-bulb)" stroke="var(--fx-ray)" transform="rotate(14 87 66)"/><path d="M81 67l-4 33M93 70l12 30" stroke="var(--fx-ray)" opacity="0.58"/></g></svg>',
    },
  };
  const FINISH_NAMES = {
    gold: "Champagne Gold",
    brass: "Antique Brass",
    black: "Matte Black",
  };
  const FX_LIGHT_NAMES = {
    warm: "Warm 3000K",
    neutral: "Neutral 4000K",
    cool: "Cool 6500K",
  };

  const showcase = document.getElementById("mShowcase");
  const fixtureSvg = document.getElementById("mFixtureSvg");
  const fixtureTitle = document.getElementById("mFixtureTitle");
  const fixtureLine = document.getElementById("mFixtureLine");
  const fixtureTags = document.getElementById("mFixtureTags");
  const finishBadge = document.getElementById("mFinishBadge");
  const fixtureWa = document.getElementById("mFixtureWa");
  let activeFixture = "chandelier";
  let activeFinish = "gold";
  let activeFxLight = "warm";

  function syncShowcase({ animate = false } = {}) {
    const f = FIXTURES[activeFixture] || FIXTURES.chandelier;
    const fName = FINISH_NAMES[activeFinish] || "Champagne Gold";
    const lName = FX_LIGHT_NAMES[activeFxLight] || "Warm 3000K";
    if (showcase) {
      showcase.setAttribute("data-finish", activeFinish);
      showcase.setAttribute("data-light", activeFxLight);
    }
    if (fixtureSvg) {
      fixtureSvg.innerHTML = f.svg;
      if (animate) animateIn(fixtureSvg, { y: 12, scale: 0.94, duration: 380 });
    }
    if (fixtureTitle) fixtureTitle.textContent = f.title;
    if (fixtureLine) fixtureLine.textContent = f.line;
    if (fixtureTags) fixtureTags.innerHTML = f.tags.map((t) => `<span>${t}</span>`).join("");
    if (finishBadge) finishBadge.textContent = `${fName} · ${lName}`;
    if (fixtureWa) {
      const msg = `Hello Minch, please share ${f.title} in ${fName} finish with ${lName} light.`;
      fixtureWa.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
    }
  }

  document.querySelectorAll("[data-fixture]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFixture = btn.getAttribute("data-fixture") || "chandelier";
      document.querySelectorAll("[data-fixture]").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      syncShowcase({ animate: true });
    });
  });

  document.querySelectorAll(".m-swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFinish = btn.getAttribute("data-finish") || "gold";
      document.querySelectorAll(".m-swatch").forEach((b) => b.classList.toggle("is-active", b === btn));
      syncShowcase({ animate: false });
    });
  });

  document.querySelectorAll("[data-fx-light]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFxLight = btn.getAttribute("data-fx-light") || "warm";
      document.querySelectorAll("[data-fx-light]").forEach((b) => b.classList.toggle("is-active", b === btn));
      syncShowcase({ animate: false });
    });
  });
  syncShowcase();

  // --------------------------------------------------------------------------
  // 4. Draggable Before / After Lighting Curtain
  // --------------------------------------------------------------------------
  const compare = document.getElementById("mCompare");
  const compareRange = document.getElementById("mCompareRange");
  function syncCompare() {
    if (!compare || !compareRange) return;
    compare.style.setProperty("--split", `${compareRange.value}%`);
  }
  compareRange?.addEventListener("input", syncCompare);
  syncCompare();

  // --------------------------------------------------------------------------
  // 5. Interactive Space Recipe Picker (with custom scene illustration per space)
  // --------------------------------------------------------------------------
  const SPACES = {
    foyer: {
      name: "Foyer",
      pills: [["Hero", "Tiered Chandelier"], ["Tone", "3000K Warm"], ["Layer", "Wall Washers"]],
      tip: "Leave 7 ft clearance under the lowest crystal drop — warm 3000K turns tall entries into a memorable welcome.",
      svg: `<svg viewBox="0 0 360 220" role="img" aria-label="Foyer lighting diagram">
        <defs>
          <radialGradient id="rfGlow" cx="50%" cy="28%" r="55%"><stop offset="0%" stop-color="#ffd980" stop-opacity="0.72"/><stop offset="100%" stop-color="#ffd980" stop-opacity="0"/></radialGradient>
          <radialGradient id="rfWall" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffbe55" stop-opacity="0.65"/><stop offset="100%" stop-color="#ffbe55" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="360" height="220" fill="#100d09"/>
        <rect y="182" width="360" height="38" fill="#18130d"/>
        <line x1="0" y1="182" x2="360" y2="182" stroke="#2d2418" stroke-width="1.5"/>
        <!-- Arched tall doorway -->
        <path d="M132 182V112a48 48 0 0 1 96 0v70" fill="#0b0907" stroke="#3d301d" stroke-width="2"/>
        <line x1="180" y1="64" x2="180" y2="182" stroke="#2a2114" stroke-width="1.2"/>
        <!-- Staircase hint on right -->
        <path d="M276 182h20v-18h20v-18h20v-18h24" fill="none" stroke="#2f2518" stroke-width="2"/>
        <!-- Glow layers -->
        <ellipse cx="180" cy="64" rx="115" ry="70" fill="url(#rfGlow)"/>
        <ellipse cx="88" cy="118" rx="34" ry="48" fill="url(#rfWall)"/>
        <ellipse cx="272" cy="118" rx="34" ry="48" fill="url(#rfWall)"/>
        <!-- Tiered chandelier -->
        <line x1="180" y1="0" x2="180" y2="30" stroke="#e6be58" stroke-width="1.8"/>
        <ellipse cx="180" cy="36" rx="36" ry="7" fill="none" stroke="#ffd86e" stroke-width="2"/>
        <ellipse cx="180" cy="52" rx="25" ry="5.5" fill="none" stroke="#ffd86e" stroke-width="1.8"/>
        <ellipse cx="180" cy="66" rx="14" ry="4" fill="none" stroke="#ffd86e" stroke-width="1.5"/>
        <circle cx="152" cy="40" r="2.6" fill="#fff3c4"/><circle cx="180" cy="43" r="3" fill="#fff3c4"/><circle cx="208" cy="40" r="2.6" fill="#fff3c4"/>
        <circle cx="164" cy="56" r="2.4" fill="#fff3c4"/><circle cx="196" cy="56" r="2.4" fill="#fff3c4"/><circle cx="180" cy="70" r="2.8" fill="#fff3c4"/>
        <!-- Wall washer sconces -->
        <rect x="82" y="108" width="12" height="20" rx="3" fill="#2d2316" stroke="#e6be58" stroke-width="1.3"/>
        <rect x="80" y="106" width="16" height="4" rx="1.5" fill="#fff0b8"/>
        <rect x="80" y="126" width="16" height="4" rx="1.5" fill="#fff0b8"/>
        <rect x="266" y="108" width="12" height="20" rx="3" fill="#2d2316" stroke="#e6be58" stroke-width="1.3"/>
        <rect x="264" y="106" width="16" height="4" rx="1.5" fill="#fff0b8"/>
        <rect x="264" y="126" width="16" height="4" rx="1.5" fill="#fff0b8"/>
        <!-- Floor pool + subtle 7 ft marker -->
        <ellipse cx="180" cy="184" rx="68" ry="10" fill="#ffd980" opacity="0.18"/>
        <line x1="230" y1="74" x2="230" y2="180" stroke="#e6be58" stroke-width="1" stroke-dasharray="3 3" opacity="0.55"/>
        <text x="236" y="132" fill="#e6be58" font-size="9" font-family="Montserrat,sans-serif" letter-spacing="0.06em" opacity="0.85">7 ft min</text>
      </svg>`,
    },
    living: {
      name: "Living Room",
      pills: [["Hero", "Halo / Ring Light"], ["Tone", "3000K Warm"], ["Layer", "Cove Profile"]],
      tip: "Pair a dimmable centerpiece with perimeter ceiling coves so movie nights and gatherings both feel right.",
      svg: `<svg viewBox="0 0 360 220" role="img" aria-label="Living room lighting diagram">
        <defs>
          <radialGradient id="rlCove" cx="50%" cy="0%" r="75%"><stop offset="0%" stop-color="#ffd578" stop-opacity="0.62"/><stop offset="100%" stop-color="#ffd578" stop-opacity="0"/></radialGradient>
          <radialGradient id="rlHalo" cx="50%" cy="32%" r="58%"><stop offset="0%" stop-color="#ffe194" stop-opacity="0.72"/><stop offset="100%" stop-color="#ffe194" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="360" height="220" fill="#100d09"/>
        <rect y="180" width="360" height="40" fill="#17120c"/>
        <line x1="0" y1="180" x2="360" y2="180" stroke="#2d2418" stroke-width="1.5"/>
        <!-- Ceiling cove strip -->
        <rect x="26" y="16" width="308" height="10" fill="#211910"/>
        <rect x="26" y="20" width="308" height="110" fill="url(#rlCove)"/>
        <rect x="30" y="24" width="300" height="3.5" rx="2" fill="#ffe79e"/>
        <!-- Wall art -->
        <rect x="132" y="96" width="96" height="50" rx="3" fill="#0d0a07" stroke="#3c2f1c" stroke-width="2"/>
        <circle cx="180" cy="121" r="14" fill="none" stroke="#e6be58" stroke-width="1.1" opacity="0.5"/>
        <!-- Halo ring light glow -->
        <ellipse cx="180" cy="70" rx="110" ry="62" fill="url(#rlHalo)"/>
        <line x1="158" y1="27" x2="158" y2="54" stroke="#b98916" stroke-width="1.2"/>
        <line x1="202" y1="27" x2="202" y2="54" stroke="#b98916" stroke-width="1.2"/>
        <ellipse cx="180" cy="58" rx="46" ry="8" fill="none" stroke="#fff3c4" stroke-width="3.2"/>
        <ellipse cx="180" cy="68" rx="30" ry="5.5" fill="none" stroke="#ffd86e" stroke-width="2.4"/>
        <!-- Sofa & coffee table -->
        <rect x="86" y="150" width="188" height="32" rx="8" fill="#1d1710" stroke="#362b1c" stroke-width="1.4"/>
        <rect x="78" y="158" width="14" height="26" rx="5" fill="#18130d" stroke="#362b1c"/>
        <rect x="268" y="158" width="14" height="26" rx="5" fill="#18130d" stroke="#362b1c"/>
        <rect x="144" y="175" width="72" height="5" rx="2" fill="#3a2d1b"/>
        <!-- Subtle floor pool -->
        <ellipse cx="180" cy="186" rx="92" ry="12" fill="#ffd980" opacity="0.16"/>
        <text x="34" y="42" fill="#e6be58" font-size="8.5" font-family="Montserrat,sans-serif" letter-spacing="0.06em" opacity="0.8">COVE STRIP</text>
      </svg>`,
    },
    dining: {
      name: "Dining Table",
      pills: [["Hero", "Linear Pendant"], ["Tone", "2700K Candle"], ["Height", "28–34 in above"]],
      tip: "Hanging pendants low over the tabletop creates a cozy pool of light that makes meals and conversation glow.",
      svg: `<svg viewBox="0 0 360 220" role="img" aria-label="Dining table lighting diagram">
        <defs>
          <linearGradient id="rdCone" x1="50%" y1="0%" x2="50%" y2="100%"><stop offset="0%" stop-color="#ffbe52" stop-opacity="0.65"/><stop offset="70%" stop-color="#ffbe52" stop-opacity="0.16"/><stop offset="100%" stop-color="#ffbe52" stop-opacity="0"/></linearGradient>
        </defs>
        <rect width="360" height="220" fill="#100d09"/>
        <rect y="182" width="360" height="38" fill="#17120c"/>
        <line x1="0" y1="182" x2="360" y2="182" stroke="#2d2418" stroke-width="1.5"/>
        <!-- Warm cone over table -->
        <polygon points="104,88 256,88 308,184 52,184" fill="url(#rdCone)"/>
        <!-- Hanging cords & linear pendant bar -->
        <line x1="130" y1="0" x2="130" y2="76" stroke="#b98916" stroke-width="1.6"/>
        <line x1="230" y1="0" x2="230" y2="76" stroke="#b98916" stroke-width="1.6"/>
        <rect x="98" y="76" width="164" height="11" rx="5.5" fill="#2b2113" stroke="#e6be58" stroke-width="1.6"/>
        <rect x="106" y="84" width="148" height="4" rx="2" fill="#ffe79e"/>
        <!-- Dining chairs silhouettes -->
        <rect x="108" y="136" width="26" height="46" rx="4" fill="#1a140d" stroke="#2e2417"/>
        <rect x="167" y="136" width="26" height="46" rx="4" fill="#1a140d" stroke="#2e2417"/>
        <rect x="226" y="136" width="26" height="46" rx="4" fill="#1a140d" stroke="#2e2417"/>
        <!-- Tabletop -->
        <rect x="76" y="148" width="208" height="8" rx="3" fill="#3a2c19" stroke="#5b4527" stroke-width="1"/>
        <line x1="94" y1="156" x2="90" y2="184" stroke="#3a2c19" stroke-width="5"/>
        <line x1="266" y1="156" x2="270" y2="184" stroke="#3a2c19" stroke-width="5"/>
        <!-- Warm pool on tabletop -->
        <ellipse cx="180" cy="149" rx="76" ry="5" fill="#ffd26a" opacity="0.48"/>
        <!-- Height marker -->
        <line x1="296" y1="88" x2="296" y2="147" stroke="#e6be58" stroke-width="1" stroke-dasharray="3 3" opacity="0.65"/>
        <text x="302" y="120" fill="#e6be58" font-size="8.5" font-family="Montserrat,sans-serif" opacity="0.88">28–34"</text>
      </svg>`,
    },
    bedroom: {
      name: "Bedroom",
      pills: [["Hero", "Bedside Drops"], ["Tone", "2700K Candle"], ["Layer", "Hidden Strip"]],
      tip: "Replace harsh overhead glare with soft bedside pendants and a warm strip tucked under the headboard or wardrobe.",
      svg: `<svg viewBox="0 0 360 220" role="img" aria-label="Bedroom lighting diagram">
        <defs>
          <radialGradient id="rbHead" cx="50%" cy="65%" r="55%"><stop offset="0%" stop-color="#ffb84d" stop-opacity="0.62"/><stop offset="100%" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
          <linearGradient id="rbDrop" x1="50%" y1="0%" x2="50%" y2="100%"><stop offset="0%" stop-color="#ffc966" stop-opacity="0.68"/><stop offset="100%" stop-color="#ffc966" stop-opacity="0"/></linearGradient>
        </defs>
        <rect width="360" height="220" fill="#100d09"/>
        <rect y="182" width="360" height="38" fill="#17120c"/>
        <line x1="0" y1="182" x2="360" y2="182" stroke="#2d2418" stroke-width="1.5"/>
        <!-- Backlit headboard halo -->
        <ellipse cx="180" cy="112" rx="108" ry="52" fill="url(#rbHead)"/>
        <rect x="96" y="102" width="168" height="4" rx="2" fill="#ffd980" opacity="0.88"/>
        <!-- Bedside pendant light cones -->
        <polygon points="74,98 90,98 110,168 54,168" fill="url(#rbDrop)"/>
        <polygon points="270,98 286,98 306,168 250,168" fill="url(#rbDrop)"/>
        <!-- Cords & hanging glass drops -->
        <line x1="82" y1="0" x2="82" y2="82" stroke="#b98916" stroke-width="1.4"/>
        <line x1="278" y1="0" x2="278" y2="82" stroke="#b98916" stroke-width="1.4"/>
        <path d="M72 98c0-10 4-16 10-16s10 6 10 16z" fill="#2b2113" stroke="#ffd34d" stroke-width="1.6"/>
        <path d="M268 98c0-10 4-16 10-16s10 6 10 16z" fill="#2b2113" stroke="#ffd34d" stroke-width="1.6"/>
        <circle cx="82" cy="98" r="3" fill="#fff3c4"/><circle cx="278" cy="98" r="3" fill="#fff3c4"/>
        <!-- Bed -->
        <rect x="104" y="106" width="152" height="54" rx="8" fill="#1b150e" stroke="#362a1a" stroke-width="1.5"/>
        <rect x="116" y="132" width="54" height="16" rx="5" fill="#2a2115"/>
        <rect x="190" y="132" width="54" height="16" rx="5" fill="#2a2115"/>
        <rect x="96" y="148" width="168" height="36" rx="6" fill="#211910" stroke="#3d301d" stroke-width="1.4"/>
        <!-- Side tables -->
        <rect x="56" y="156" width="32" height="28" rx="4" fill="#1b140d" stroke="#342818"/>
        <rect x="272" y="156" width="32" height="28" rx="4" fill="#1b140d" stroke="#342818"/>
        <text x="128" y="94" fill="#e6be58" font-size="8.2" font-family="Montserrat,sans-serif" letter-spacing="0.06em" opacity="0.85">BACKLIT STRIP</text>
      </svg>`,
    },
    pooja: {
      name: "Pooja Room",
      pills: [["Hero", "Brass Accent"], ["Tone", "2700K Candle"], ["Layer", "Shelf Profile"]],
      tip: "Warm golden light brings out carved wood, brass diyas and stone textures for a serene morning & evening glow.",
      svg: `<svg viewBox="0 0 360 220" role="img" aria-label="Pooja room lighting diagram">
        <defs>
          <radialGradient id="rpHalo" cx="50%" cy="46%" r="54%"><stop offset="0%" stop-color="#ffc048" stop-opacity="0.78"/><stop offset="100%" stop-color="#ffc048" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="360" height="220" fill="#100c07"/>
        <rect y="182" width="360" height="38" fill="#18120a"/>
        <!-- Mandir arch niche -->
        <path d="M108 182V96Q108 42 180 28Q252 42 252 96V182Z" fill="#140f08" stroke="#a47610" stroke-width="2.2"/>
        <ellipse cx="180" cy="108" rx="88" ry="66" fill="url(#rpHalo)"/>
        <!-- Hidden arch / shelf LED strips -->
        <path d="M118 100Q118 52 180 40Q242 52 242 100" fill="none" stroke="#ffe599" stroke-width="2.5" opacity="0.82"/>
        <rect x="122" y="136" width="116" height="3.2" rx="1.5" fill="#ffd970"/>
        <!-- Twin brass hanging bells -->
        <line x1="142" y1="54" x2="142" y2="86" stroke="#e6be58" stroke-width="1.3"/>
        <path d="M136 96h12l-2-10h-8z" fill="#c8961c" stroke="#ffe27a" stroke-width="1"/>
        <line x1="218" y1="54" x2="218" y2="86" stroke="#e6be58" stroke-width="1.3"/>
        <path d="M212 96h12l-2-10h-8z" fill="#c8961c" stroke="#ffe27a" stroke-width="1"/>
        <!-- Center altar silhouette & glowing diyas -->
        <rect x="116" y="140" width="128" height="42" rx="4" fill="#21180e" stroke="#47351e"/>
        <circle cx="180" cy="112" r="14" fill="none" stroke="#ffd86e" stroke-width="1.4" opacity="0.75"/>
        <path d="M148 134q4-10 8 0z" fill="#fff2b5"/><path d="M204 134q4-10 8 0z" fill="#fff2b5"/>
        <circle cx="152" cy="129" r="9" fill="#ffb84d" opacity="0.32"/><circle cx="208" cy="129" r="9" fill="#ffb84d" opacity="0.32"/>
      </svg>`,
    },
    cafe: {
      name: "Café / Shop",
      pills: [["Hero", "Cluster Drops"], ["Tone", "3000K–4000K"], ["Layer", "Track / Wash"]],
      tip: "Mix warm pendant pools over seating with crisp 4000K display accents to make products and interiors stand out.",
      svg: `<svg viewBox="0 0 360 220" role="img" aria-label="Café and boutique lighting diagram">
        <defs>
          <linearGradient id="rcWarm" x1="50%" y1="0%" x2="50%" y2="100%"><stop offset="0%" stop-color="#ffc966" stop-opacity="0.62"/><stop offset="100%" stop-color="#ffc966" stop-opacity="0"/></linearGradient>
          <linearGradient id="rcCool" x1="50%" y1="0%" x2="50%" y2="100%"><stop offset="0%" stop-color="#fff4d6" stop-opacity="0.58"/><stop offset="100%" stop-color="#fff4d6" stop-opacity="0"/></linearGradient>
        </defs>
        <rect width="360" height="220" fill="#100d09"/>
        <rect y="182" width="360" height="38" fill="#18130d"/>
        <!-- Overhead track rail on right (display wall) -->
        <rect x="200" y="22" width="134" height="6" rx="2" fill="#2e261c" stroke="#a47610" stroke-width="1"/>
        <polygon points="228,42 240,42 262,150 206,150" fill="url(#rcCool)"/>
        <polygon points="292,42 304,42 326,150 270,150" fill="url(#rcCool)"/>
        <rect x="228" y="30" width="12" height="14" rx="2" fill="#4f4230" stroke="#e6be58"/>
        <rect x="292" y="30" width="12" height="14" rx="2" fill="#4f4230" stroke="#e6be58"/>
        <!-- Display shelves -->
        <rect x="206" y="96" width="122" height="4" rx="2" fill="#3a2d1b"/>
        <rect x="206" y="132" width="122" height="4" rx="2" fill="#3a2d1b"/>
        <rect x="220" y="76" width="16" height="20" rx="2" fill="#2b2216"/><rect x="260" y="80" width="18" height="16" rx="2" fill="#2b2216"/><rect x="298" y="74" width="14" height="22" rx="2" fill="#2b2216"/>
        <!-- Staggered cluster pendants on left (seating) -->
        <polygon points="56,74 76,74 102,182 30,182" fill="url(#rcWarm)"/>
        <polygon points="94,96 114,96 138,182 70,182" fill="url(#rcWarm)"/>
        <polygon points="132,64 152,64 176,182 108,182" fill="url(#rcWarm)"/>
        <line x1="66" y1="0" x2="66" y2="62" stroke="#b98916" stroke-width="1.3"/>
        <line x1="104" y1="0" x2="104" y2="84" stroke="#b98916" stroke-width="1.3"/>
        <line x1="142" y1="0" x2="142" y2="52" stroke="#b98916" stroke-width="1.3"/>
        <path d="M54 74c0-9 5-14 12-14s12 5 12 14z" fill="#2b2113" stroke="#ffd34d" stroke-width="1.5"/>
        <path d="M92 96c0-9 5-14 12-14s12 5 12 14z" fill="#2b2113" stroke="#ffd34d" stroke-width="1.5"/>
        <path d="M130 64c0-9 5-14 12-14s12 5 12 14z" fill="#2b2113" stroke="#ffd34d" stroke-width="1.5"/>
        <!-- Café table silhouette -->
        <rect x="64" y="148" width="84" height="6" rx="2" fill="#3a2c19"/>
        <line x1="106" y1="154" x2="106" y2="182" stroke="#3a2c19" stroke-width="4"/>
        <rect x="82" y="179" width="48" height="4" rx="2" fill="#3a2c19"/>
        <text x="208" y="166" fill="#e6be58" font-size="8" font-family="Montserrat,sans-serif" letter-spacing="0.06em" opacity="0.82">TRACK · 4000K</text>
        <text x="48" y="199" fill="#e6be58" font-size="8" font-family="Montserrat,sans-serif" letter-spacing="0.06em" opacity="0.82">CLUSTERS · 3000K</text>
      </svg>`,
    },
  };

  const recipe = document.getElementById("mRecipe");
  const recipeVisual = document.getElementById("mRecipeVisual");
  const recipePills = document.getElementById("mRecipePills");
  const recipeTip = document.getElementById("mRecipeTip");
  const recipeWa = document.getElementById("mRecipeWa");

  function renderSpace(key, { animate = false } = {}) {
    const s = SPACES[key] || SPACES.foyer;
    if (recipeVisual) recipeVisual.innerHTML = s.svg;
    if (recipePills) {
      recipePills.innerHTML = s.pills.map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join("");
    }
    if (recipeTip) recipeTip.textContent = s.tip;
    if (recipeWa) {
      const msg = `Hello Minch, please suggest decorative lighting for a ${s.name} (${s.pills[0][1]} + ${s.pills[2][1]}).`;
      recipeWa.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
    }
    if (animate && recipeVisual) animateIn(recipeVisual, { y: 10, scale: 0.96, duration: 420 });
    if (animate && recipe) animateIn(recipe, { y: 8, duration: 360 });
  }

  document.querySelectorAll("[data-space]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-space") || "foyer";
      document.querySelectorAll("[data-space]").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderSpace(key, { animate: true });
    });
  });
  renderSpace("foyer", { animate: false });

  // --------------------------------------------------------------------------
  // 6. Gold Foil Scratch Card Game (Google Sheets + Apps Script Ready)
  // --------------------------------------------------------------------------
  const CLAIM_STORAGE_KEY = "minch_coupon_claim_v1";
  const IS_LIVE_COUPON_API = Boolean(COUPON_API_URL && COUPON_API_URL.trim());

  const scratchGate = document.getElementById("mScratchGate");
  const scratchArena = document.getElementById("mScratchArena");
  const couponNameInput = document.getElementById("mCouponName");
  const couponPhoneInput = document.getElementById("mCouponPhone");
  const couponError = document.getElementById("mCouponError");
  const unlockBtn = document.getElementById("mUnlockCardBtn");
  const demoNotice = document.getElementById("mDemoNotice");

  const prizeLayer = document.getElementById("mPrizeLayer");
  const prizeRarity = document.getElementById("mPrizeRarity");
  const prizeStatus = document.getElementById("mPrizeStatus");
  const prizeDiscount = document.getElementById("mPrizeDiscount");
  const prizeCode = document.getElementById("mPrizeCode");
  const prizeExpiry = document.getElementById("mPrizeExpiry");
  const copyCodeBtn = document.getElementById("mCopyCodeBtn");
  const scratchCanvas = document.getElementById("mScratchCanvas");
  const scratchSparks = document.getElementById("mScratchSparks");
  const scratchHint = document.getElementById("mScratchHint");
  const revealNowBtn = document.getElementById("mRevealNowBtn");
  const claimWaBtn = document.getElementById("mClaimWaBtn");
  const resetDemoBtn = document.getElementById("mResetDemoBtn");
  const claimedMeta = document.getElementById("mClaimedMeta");

  const RARITY_LABELS = {
    COMMON: "COMMON",
    UNCOMMON: "UNCOMMON",
    LUCKY: "LUCKY ✦",
    RARE: "RARE ✦",
    ULTRA_RARE: "ULTRA RARE ✦✦",
  };

  let activeClaim = null;
  let foilCtx = null;
  let isScratching = false;
  let lastPoint = null;
  let moveCounter = 0;
  let isRevealed = false;
  let foilMarkImg = null;

  function normalizeIndianPhone(value) {
    let digits = String(value || "").replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    return /^[6-9]\d{9}$/.test(digits) ? digits : "";
  }

  function formatPhoneDisplay(digits) {
    const clean = normalizeIndianPhone(digits);
    return clean ? `+91 ${clean.slice(0, 5)} ${clean.slice(5)}` : String(digits || "");
  }

  function formatExpiryDisplay(dateStr) {
    if (!dateStr) return "Valid for 30 days in-store";
    const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return `Valid until ${dateStr}`;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthName = months[Number(m[2]) - 1] || m[2];
    return `Valid until ${Number(m[3])} ${monthName} ${m[1]}`;
  }

  function getRarityForDiscount(d) {
    if (d >= 8) return "ULTRA_RARE";
    if (d === 7) return "RARE";
    if (d === 6) return "LUCKY";
    if (d === 5) return "UNCOMMON";
    return "COMMON";
  }

  function drawDemoCoupon(name, phone) {
    const table = [
      { discount: 4, weight: 40, rarity: "COMMON" },
      { discount: 5, weight: 32, rarity: "UNCOMMON" },
      { discount: 6, weight: 18, rarity: "LUCKY" },
      { discount: 7, weight: 7, rarity: "RARE" },
      { discount: 8, weight: 3, rarity: "ULTRA_RARE" },
    ];
    let r = Math.random() * 100;
    let pick = table[0];
    for (const item of table) {
      if (r < item.weight) {
        pick = item;
        break;
      }
      r -= item.weight;
    }
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let suffix = "";
    for (let i = 0; i < 4; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const expDate = new Date(Date.now() + 30 * 86400000);
    const yyyy = expDate.getFullYear();
    const mm = String(expDate.getMonth() + 1).padStart(2, "0");
    const dd = String(expDate.getDate()).padStart(2, "0");
    return {
      mode: "demo",
      alreadyClaimed: false,
      name,
      phone,
      discount: pick.discount,
      rarity: pick.rarity,
      code: `DEMO-${suffix}`,
      expires: `${yyyy}-${mm}-${dd}`,
      status: "PREVIEW",
      scratched: false,
    };
  }

  function loadStoredClaim() {
    try {
      const raw = localStorage.getItem(CLAIM_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.code || !parsed.phone) return null;
      // Ignore old demo preview entries once live Google Sheets URL is configured
      if (IS_LIVE_COUPON_API && parsed.mode !== "live") return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function saveClaim(claim) {
    try {
      localStorage.setItem(CLAIM_STORAGE_KEY, JSON.stringify(claim));
    } catch {
      // ignore quota/private-mode errors
    }
  }

  function clearStoredClaim() {
    try {
      localStorage.removeItem(CLAIM_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function showScratchError(msg) {
    if (!couponError) return;
    couponError.textContent = msg;
    couponError.hidden = !msg;
  }

  function populatePrizeUI(claim) {
    const discount = Number(claim.discount) || 4;
    const rarity = claim.rarity || getRarityForDiscount(discount);
    if (prizeDiscount) prizeDiscount.textContent = `${discount}%`;
    if (prizeCode) prizeCode.textContent = claim.code;
    if (prizeRarity) prizeRarity.textContent = RARITY_LABELS[rarity] || "COMMON";
    if (prizeLayer) {
      prizeLayer.classList.toggle("is-rare", rarity === "RARE");
      prizeLayer.classList.toggle("is-ultra", rarity === "ULTRA_RARE");
    }
    if (prizeStatus) {
      const st = String(claim.status || "UNUSED").toUpperCase();
      prizeStatus.textContent = claim.mode === "demo" ? "PREVIEW" : st;
      prizeStatus.classList.toggle("is-redeemed", st === "REDEEMED");
      prizeStatus.classList.toggle("is-demo", claim.mode === "demo");
    }
    if (prizeExpiry) {
      prizeExpiry.textContent = claim.mode === "demo"
        ? "Demo code — connect Google Sheets for real coupons"
        : formatExpiryDisplay(claim.expires);
    }
    if (claimWaBtn) {
      const namePart = claim.name ? ` (${claim.name})` : "";
      const waText = claim.mode === "demo"
        ? `Hello Minch, I tried the Gold Scratch Card preview (${discount}% off) and would like to know more about decorative lighting.`
        : `Hello Minch, I won ${discount}% OFF on my Gold Scratch Card! Code: ${claim.code} | Mobile: ${formatPhoneDisplay(claim.phone)}${namePart}. Please share decorative lighting options.`;
      claimWaBtn.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(waText)}`;
    }
    if (claimedMeta) {
      claimedMeta.textContent = `Registered to ${formatPhoneDisplay(claim.phone)}${claim.name ? ` · ${claim.name}` : ""}`;
      claimedMeta.hidden = false;
    }
  }

  function paintGoldFoil() {
    if (!scratchCanvas) return;
    const w = scratchCanvas.width;
    const h = scratchCanvas.height;
    const ctx = scratchCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    foilCtx = ctx;

    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);

    // Rich diagonal brushed gold foil base
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0.0, "#7c560d");
    grad.addColorStop(0.18, "#d4a63d");
    grad.addColorStop(0.36, "#fff0b5");
    grad.addColorStop(0.52, "#c89424");
    grad.addColorStop(0.74, "#f4d170");
    grad.addColorStop(0.9, "#a57718");
    grad.addColorStop(1.0, "#704c09");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Soft satin sheen band
    const sheen = ctx.createLinearGradient(w * 0.1, h, w * 0.75, 0);
    sheen.addColorStop(0, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(0.45, "rgba(255, 248, 220, 0.24)");
    sheen.addColorStop(0.52, "rgba(255, 255, 255, 0.36)");
    sheen.addColorStop(0.6, "rgba(255, 248, 220, 0.08)");
    sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // Brushed metallic hairline grain
    for (let y = 0; y < h; y += 2) {
      const alpha = 0.025 + Math.random() * 0.045;
      ctx.fillStyle = Math.random() > 0.5
        ? `rgba(255, 248, 214, ${alpha.toFixed(3)})`
        : `rgba(82, 52, 4, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, y, w, 1);
    }

    // Subtle engraved inner double frame
    ctx.strokeStyle = "rgba(62, 40, 4, 0.42)";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.strokeStyle = "rgba(255, 244, 198, 0.48)";
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    // Embossed diamond corner accents
    const corners = [[20, 20], [w - 20, 20], [20, h - 20], [w - 20, h - 20]];
    ctx.fillStyle = "rgba(62, 40, 4, 0.55)";
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 6);
      ctx.lineTo(cx + 6, cy);
      ctx.lineTo(cx, cy + 6);
      ctx.lineTo(cx - 6, cy);
      ctx.closePath();
      ctx.fill();
    });

    // Embossed Minch sunburst logo
    if (foilMarkImg && foilMarkImg.complete && foilMarkImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = 0.34;
      const size = 128;
      ctx.drawImage(foilMarkImg, (w - size) / 2, h * 0.14, size, size);
      ctx.restore();
    }

    // Crisp foil typography
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(46, 30, 3, 0.86)";
    ctx.font = "700 38px Montserrat, sans-serif";
    ctx.fillText("SCRATCH HERE", w / 2, h * 0.56);

    ctx.fillStyle = "rgba(66, 42, 4, 0.82)";
    ctx.font = "600 20px Montserrat, sans-serif";
    ctx.fillText("✦  4% – 8% OFF  ·  MINCH  ✦", w / 2, h * 0.69);

    ctx.fillStyle = "rgba(46, 30, 3, 0.58)";
    ctx.font = "500 15px Montserrat, sans-serif";
    ctx.fillText("Drag your finger or mouse to uncover", w / 2, h * 0.80);

    scratchCanvas.classList.remove("is-revealed");
    scratchCanvas.style.opacity = "1";
    scratchCanvas.style.transform = "scale(1)";
  }

  function ensureFoilMarkLoaded() {
    if (foilMarkImg) return;
    foilMarkImg = new Image();
    foilMarkImg.onload = () => {
      if (!isRevealed && activeClaim && !scratchArena?.hidden) {
        paintGoldFoil();
      }
    };
    foilMarkImg.src = "assets/img/minch/mark.png";
  }

  function fireSparkBurst(rarity) {
    if (!scratchSparks || !canAnimate) return;
    scratchSparks.innerHTML = "";
    const count = rarity === "ULTRA_RARE" ? 50 : rarity === "RARE" ? 34 : 20;
    const palette = rarity === "ULTRA_RARE"
      ? ["#fff8d6", "#ffd34d", "#e6be58", "#ffffff"]
      : rarity === "RARE"
        ? ["#fff0b5", "#ffd34d", "#e6be58"]
        : ["#f6e095", "#e6be58", "#c99728"];

    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      dot.className = "m-spark-dot";
      const size = rarity === "ULTRA_RARE" ? 4 + Math.random() * 6 : 3 + Math.random() * 5;
      dot.style.width = `${size.toFixed(1)}px`;
      dot.style.height = `${size.toFixed(1)}px`;
      const color = palette[i % palette.length];
      dot.style.background = color;
      dot.style.boxShadow = `0 0 ${Math.round(size * 2.5)}px ${color}`;
      scratchSparks.appendChild(dot);

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 75 + Math.random() * (rarity === "ULTRA_RARE" ? 190 : 140);
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist * 0.72 - 18;
      const anim = dot.animate(
        [
          { opacity: 1, transform: "translate(-50%, -50%) scale(0.4)" },
          { opacity: 1, transform: `translate(calc(-50% + ${(dx * 0.65).toFixed(1)}px), calc(-50% + ${(dy * 0.65).toFixed(1)}px)) scale(1.2)`, offset: 0.45 },
          { opacity: 0, transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${(dy + 26).toFixed(1)}px)) scale(0.2)` },
        ],
        {
          duration: 680 + Math.random() * 540,
          delay: Math.random() * 90,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );
      anim.onfinish = () => dot.remove();
    }
  }

  function revealPrize({ skipAnimation = false, alreadyClaimed = false } = {}) {
    if (!activeClaim || isRevealed) return;
    isRevealed = true;
    isScratching = false;
    activeClaim.scratched = true;
    saveClaim(activeClaim);

    const rarity = activeClaim.rarity || getRarityForDiscount(activeClaim.discount);

    if (scratchCanvas) {
      if (skipAnimation || !canAnimate) {
        scratchCanvas.classList.add("is-revealed");
        scratchCanvas.style.opacity = "0";
      } else {
        const fade = scratchCanvas.animate(
          [
            { opacity: 1, transform: "scale(1)" },
            { opacity: 0, transform: "scale(1.06)" },
          ],
          { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
        );
        fade.onfinish = () => {
          scratchCanvas.classList.add("is-revealed");
          scratchCanvas.style.opacity = "0";
          fade.cancel();
        };
      }
    }

    if (!skipAnimation) {
      fireSparkBurst(rarity);
      if (prizeLayer && canAnimate) {
        runAnim(
          prizeLayer,
          [
            { transform: "scale(0.95)" },
            { transform: "scale(1.03)", offset: 0.55 },
            { transform: "scale(1)" },
          ],
          { duration: 560 }
        );
      }
    }

    if (revealNowBtn) revealNowBtn.hidden = true;
    if (claimWaBtn) claimWaBtn.hidden = false;
    if (resetDemoBtn) resetDemoBtn.hidden = activeClaim.mode !== "demo";

    if (scratchHint) {
      if (alreadyClaimed) {
        scratchHint.textContent = "This mobile number has already claimed its card — here is your saved coupon.";
      } else if (rarity === "ULTRA_RARE") {
        scratchHint.textContent = "Ultra Rare pull! Screenshot or copy your code to redeem in-store.";
      } else if (rarity === "RARE") {
        scratchHint.textContent = "Rare 7% pull! Show this code at Maithri Electric Co. for flat off.";
      } else if (activeClaim.mode === "demo") {
        scratchHint.textContent = "Preview revealed! Connect Google Sheets to turn on real one-per-number coupons.";
      } else {
        scratchHint.textContent = "Unlocked! Show this code at Maithri Electric Co., Puttur when billing.";
      }
    }
  }

  function getCanvasCoords(e) {
    const rect = scratchCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * scratchCanvas.width,
      y: ((e.clientY - rect.top) / rect.height) * scratchCanvas.height,
    };
  }

  function scratchLine(from, to) {
    if (!foilCtx || isRevealed) return;
    foilCtx.globalCompositeOperation = "destination-out";
    foilCtx.lineCap = "round";
    foilCtx.lineJoin = "round";
    foilCtx.lineWidth = 64;
    foilCtx.beginPath();
    foilCtx.moveTo(from.x, from.y);
    foilCtx.lineTo(to.x, to.y);
    foilCtx.stroke();

    foilCtx.beginPath();
    foilCtx.arc(to.x, to.y, 32, 0, Math.PI * 2);
    foilCtx.fill();
  }

  function checkClearedRatio() {
    if (!foilCtx || !scratchCanvas || isRevealed) return;
    const w = scratchCanvas.width;
    const h = scratchCanvas.height;
    const imgData = foilCtx.getImageData(0, 0, w, h).data;
    const step = 12; // fast sample across canvas
    let total = 0;
    let cleared = 0;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const idx = (y * w + x) * 4 + 3;
        total++;
        if (imgData[idx] < 120) cleared++;
      }
    }
    if (total > 0 && cleared / total >= 0.46) {
      revealPrize({ skipAnimation: false, alreadyClaimed: false });
    }
  }

  function openArenaWithClaim(claim, { skipFoil = false } = {}) {
    activeClaim = claim;
    isRevealed = false;
    moveCounter = 0;
    populatePrizeUI(claim);

    if (scratchGate) scratchGate.hidden = true;
    if (scratchArena) scratchArena.hidden = false;

    ensureFoilMarkLoaded();

    if (skipFoil || claim.scratched || claim.alreadyClaimed) {
      if (scratchCanvas) {
        scratchCanvas.classList.add("is-revealed");
        scratchCanvas.style.opacity = "0";
      }
      revealPrize({ skipAnimation: true, alreadyClaimed: Boolean(claim.alreadyClaimed) });
    } else {
      paintGoldFoil();
      if (revealNowBtn) revealNowBtn.hidden = false;
      if (claimWaBtn) claimWaBtn.hidden = true;
      if (resetDemoBtn) resetDemoBtn.hidden = true;
      if (scratchHint) {
        scratchHint.textContent = "Swipe or drag across the gold foil to reveal your discount";
      }
      if (scratchArena && canAnimate) {
        runAnim(
          scratchArena,
          [
            { opacity: 0, transform: "scale(0.94)" },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 480 }
        );
      }
    }
  }

  if (scratchCanvas) {
    scratchCanvas.addEventListener("pointerdown", (e) => {
      if (isRevealed || !foilCtx) return;
      e.preventDefault();
      isScratching = true;
      lastPoint = getCanvasCoords(e);
      scratchLine(lastPoint, lastPoint);
      try {
        scratchCanvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    });

    scratchCanvas.addEventListener("pointermove", (e) => {
      if (!isScratching || isRevealed || !foilCtx) return;
      e.preventDefault();
      const pt = getCanvasCoords(e);
      if (lastPoint) scratchLine(lastPoint, pt);
      lastPoint = pt;
      moveCounter++;
      if (moveCounter % 8 === 0) checkClearedRatio();
    });

    const stopScratch = () => {
      if (!isScratching) return;
      isScratching = false;
      lastPoint = null;
      checkClearedRatio();
    };
    scratchCanvas.addEventListener("pointerup", stopScratch);
    scratchCanvas.addEventListener("pointercancel", stopScratch);
    scratchCanvas.addEventListener("pointerleave", stopScratch);
  }

  revealNowBtn?.addEventListener("click", () => {
    revealPrize({ skipAnimation: false, alreadyClaimed: false });
  });

  copyCodeBtn?.addEventListener("click", async () => {
    const code = prizeCode?.textContent?.trim();
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    copyCodeBtn.textContent = "Copied ✓";
    setTimeout(() => { copyCodeBtn.textContent = "Copy"; }, 1800);
  });

  resetDemoBtn?.addEventListener("click", () => {
    if (IS_LIVE_COUPON_API) return;
    clearStoredClaim();
    activeClaim = null;
    isRevealed = false;
    if (scratchArena) scratchArena.hidden = true;
    if (scratchGate) scratchGate.hidden = false;
    if (claimedMeta) claimedMeta.hidden = true;
    showScratchError("");
    if (couponPhoneInput) couponPhoneInput.focus();
  });

  if (demoNotice) demoNotice.hidden = IS_LIVE_COUPON_API;

  if (couponPhoneInput) {
    couponPhoneInput.addEventListener("input", () => {
      const digits = couponPhoneInput.value.replace(/\D/g, "").slice(0, 10);
      if (couponPhoneInput.value !== digits) couponPhoneInput.value = digits;
      showScratchError("");
    });
  }

  scratchGate?.addEventListener("submit", async (e) => {
    e.preventDefault();
    showScratchError("");
    const name = (couponNameInput?.value || "").trim().slice(0, 60);
    const phone = normalizeIndianPhone(couponPhoneInput?.value || "");

    if (!phone) {
      showScratchError("Please enter a valid 10-digit mobile number.");
      couponPhoneInput?.focus();
      return;
    }

    if (!IS_LIVE_COUPON_API) {
      const demoClaim = drawDemoCoupon(name, phone);
      saveClaim(demoClaim);
      openArenaWithClaim(demoClaim, { skipFoil: false });
      return;
    }

    if (unlockBtn) {
      unlockBtn.disabled = true;
      unlockBtn.textContent = "Checking your card…";
    }

    try {
      const res = await fetch(COUPON_API_URL.trim(), {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "claim", name, phone }),
      });
      const data = await res.json();
      if (!data || !data.ok) {
        showScratchError(data?.error || "Could not unlock your card. Please try again.");
        return;
      }
      const claim = {
        mode: "live",
        alreadyClaimed: Boolean(data.alreadyClaimed),
        name: data.name || name,
        phone: data.phone || phone,
        discount: Number(data.discount) || 4,
        rarity: data.rarity || getRarityForDiscount(Number(data.discount) || 4),
        code: data.code,
        expires: data.expires || "",
        status: data.status || "UNUSED",
        claimedAt: data.claimedAt || "",
        scratched: Boolean(data.alreadyClaimed),
      };
      saveClaim(claim);
      openArenaWithClaim(claim, { skipFoil: claim.alreadyClaimed });
    } catch {
      showScratchError("Network error — please check your internet and try again.");
    } finally {
      if (unlockBtn) {
        unlockBtn.disabled = false;
        unlockBtn.textContent = "Unlock My Gold Card";
      }
    }
  });

  // Restore saved card on return visits
  const savedClaim = loadStoredClaim();
  if (savedClaim && scratchGate && scratchArena) {
    openArenaWithClaim(savedClaim, { skipFoil: Boolean(savedClaim.scratched || savedClaim.alreadyClaimed) });
  }

  // --------------------------------------------------------------------------
  // 7. Live Showroom Open/Closed Dot (IST)
  // --------------------------------------------------------------------------
  const statusEl = document.getElementById("mStoreStatus");
  if (statusEl) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kolkata",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());
      const get = (t) => parts.find((p) => p.type === t)?.value || "";
      const day = get("weekday");
      const mins = Number(get("hour")) * 60 + Number(get("minute"));
      const isOpen = day !== "Sun" && mins >= 570 && mins < 1170;
      statusEl.classList.toggle("is-open", isOpen);
      statusEl.querySelector("span").textContent = isOpen
        ? "Showroom open now · Until 7:30 PM"
        : day === "Sun"
          ? "Closed today · Opens Monday 9:30 AM"
          : mins < 570
            ? "Closed now · Opens today 9:30 AM"
            : "Closed now · Opens tomorrow 9:30 AM";
      statusEl.hidden = false;
    } catch {
      statusEl.hidden = true;
    }
  }
})();
