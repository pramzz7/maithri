/* ==========================================================================
   Minch — The Luminaries
   Interactive Room Studio, Fixture Showcase, Before/After & Space Recipes
   ========================================================================== */

(() => {
  "use strict";

  const WA_NUMBER = "919449324436";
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
  const scrollCue = document.getElementById("mScrollCue");
  const scrollBar = document.getElementById("mScrollBar");
  const mHeader = document.getElementById("mHeader");
  const stageItems = Array.from(document.querySelectorAll(".m-stage-item"));

  const clamp01 = (n) => Math.max(0, Math.min(1, n));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const rangeP = (p, start, end) => easeOutCubic(clamp01((p - start) / (end - start)));

  function updateOnScroll() {
    // Header progress line & background
    const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const sp = clamp01(window.scrollY / docMax);
    if (scrollBar) scrollBar.style.transform = `scaleX(${sp.toFixed(4)})`;
    mHeader?.classList.toggle("is-scrolled", window.scrollY > 24);

    // Hero scroll choreography
    if (!heroScroll || !heroLogo) return;
    const totalScroll = Math.max(1, heroScroll.offsetHeight - window.innerHeight);
    const rect = heroScroll.getBoundingClientRect();
    const scrolled = Math.max(0, -rect.top);
    const p = clamp01(scrolled / totalScroll);

    const logoP = easeOutCubic(clamp01(p / 0.68));
    const isNarrow = window.innerWidth < 640;
    const startScale = isNarrow ? 0.96 : 1.06;
    const endScale = isNarrow ? 0.48 : 0.46;
    const scale = startScale + (endScale - startScale) * logoP;
    const shiftUpPx = (isNarrow ? 195 : 192) * logoP;
    heroLogo.style.transform = `translate(-50%, calc(-50% - ${shiftUpPx.toFixed(1)}px)) scale(${scale.toFixed(3)})`;

    if (heroRays) heroRays.style.opacity = (1 - logoP * 0.45).toFixed(3);
    if (scrollCue) {
      const cueOpacity = 1 - clamp01(p / 0.16);
      scrollCue.style.opacity = cueOpacity.toFixed(3);
      scrollCue.style.pointerEvents = cueOpacity > 0.2 ? "auto" : "none";
    }

    const windows = [
      [0.24, 0.56],
      [0.34, 0.68],
      [0.46, 0.80],
      [0.58, 0.92],
    ];
    stageItems.forEach((el, idx) => {
      const [s, e] = windows[idx] || [0.3, 0.8];
      const ip = rangeP(p, s, e);
      el.style.opacity = ip.toFixed(3);
      el.style.transform = `translateY(${((1 - ip) * 30).toFixed(1)}px)`;
    });

    heroStack?.classList.toggle("is-interactive", p > 0.62);
  }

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
  window.addEventListener("resize", scheduleScroll, { passive: true });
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
    } else if (id === "gallery") {
      const card = section.querySelector(".m-cta-card");
      runAnim(
        card,
        [
          { opacity: 0, transform: "scale(0.9) perspective(900px) rotateX(10deg)", filter: "blur(10px)" },
          { opacity: 1, transform: "scale(1) perspective(900px) rotateX(0deg)", filter: "blur(0px)" },
        ],
        { duration: 820, delay: 60 }
      );
      const foot = section.querySelector(".m-footer");
      runAnim(
        foot,
        [
          { opacity: 0, filter: "blur(4px)" },
          { opacity: 1, filter: "blur(0px)" },
        ],
        { duration: 700, delay: 340 }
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
      { threshold: 0.32 }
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
    candle: "2700K Candle",
    warm: "3000K Warm",
    neutral: "4000K Neutral",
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
    studioTone = "candle";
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
  // 5. Interactive Space Recipe Picker
  // --------------------------------------------------------------------------
  const SPACES = {
    foyer: {
      name: "Foyer",
      pills: [["Hero", "Tiered Chandelier"], ["Tone", "3000K Warm"], ["Layer", "Wall Washers"]],
      tip: "Leave 7 ft clearance under the lowest crystal drop — warm 3000K turns tall entries into a memorable welcome.",
    },
    living: {
      name: "Living Room",
      pills: [["Hero", "Halo / Ring Light"], ["Tone", "3000K Warm"], ["Layer", "Cove Profile"]],
      tip: "Pair a dimmable centerpiece with perimeter ceiling coves so movie nights and gatherings both feel right.",
    },
    dining: {
      name: "Dining Table",
      pills: [["Hero", "Linear Pendant"], ["Tone", "2700K Candle"], ["Height", "28–34 in above"]],
      tip: "Hanging pendants low over the tabletop creates a cozy pool of light that makes meals and conversation glow.",
    },
    bedroom: {
      name: "Bedroom",
      pills: [["Hero", "Bedside Drops"], ["Tone", "2700K Candle"], ["Layer", "Hidden Strip"]],
      tip: "Replace harsh overhead glare with soft bedside pendants and a warm strip tucked under the headboard or wardrobe.",
    },
    pooja: {
      name: "Pooja Room",
      pills: [["Hero", "Brass Accent"], ["Tone", "2700K Candle"], ["Layer", "Shelf Profile"]],
      tip: "Warm golden light brings out carved wood, brass diyas and stone textures for a serene morning & evening glow.",
    },
    cafe: {
      name: "Café / Shop",
      pills: [["Hero", "Cluster Drops"], ["Tone", "3000K–4000K"], ["Layer", "Track / Wash"]],
      tip: "Mix warm pendant pools over seating with crisp 4000K display accents to make products and interiors stand out.",
    },
  };

  const recipe = document.getElementById("mRecipe");
  const recipePills = document.getElementById("mRecipePills");
  const recipeTip = document.getElementById("mRecipeTip");
  const recipeWa = document.getElementById("mRecipeWa");

  document.querySelectorAll("[data-space]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-space") || "foyer";
      const s = SPACES[key] || SPACES.foyer;
      document.querySelectorAll("[data-space]").forEach((b) => b.classList.toggle("is-active", b === btn));
      if (recipePills) {
        recipePills.innerHTML = s.pills.map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join("");
      }
      if (recipeTip) recipeTip.textContent = s.tip;
      if (recipeWa) {
        const msg = `Hello Minch, please suggest decorative lighting for a ${s.name} (${s.pills[0][1]} + ${s.pills[2][1]}).`;
        recipeWa.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
      }
      if (recipe) animateIn(recipe, { y: 12, duration: 360 });
    });
  });

  // --------------------------------------------------------------------------
  // 6. Live Showroom Open/Closed Dot (IST)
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
