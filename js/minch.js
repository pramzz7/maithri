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
  // Opening Luminaire Loader + Choreographed Hero Reveal
  // --------------------------------------------------------------------------
  const loader = document.getElementById("mLoader");
  const loaderMark = document.getElementById("mLoaderMark");
  const loaderLine = document.getElementById("mLoaderLine");

  function revealHero() {
    const header = document.getElementById("mHeader");
    animateIn(header, { y: -14, duration: 500, delay: 0 });
    document.querySelectorAll(".m-hero .m-anim").forEach((el, i) => {
      const isLogo = el.classList.contains("m-hero-logo-wrap");
      animateIn(el, {
        y: isLogo ? 20 : 18,
        scale: isLogo ? 0.92 : 1,
        duration: isLogo ? 760 : 580,
        delay: 70 + i * 95,
      });
    });
  }

  function finishLoader() {
    if (loader && !loader.classList.contains("is-hidden")) {
      if (canAnimate) {
        const exit = loader.animate(
          [
            { opacity: 1 },
            { opacity: 0 },
          ],
          { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
        );
        exit.onfinish = () => loader.classList.add("is-hidden");
      } else {
        loader.classList.add("is-hidden");
      }
    }
    revealHero();
  }

  if (loader && canAnimate) {
    loaderMark?.animate(
      [
        { opacity: 0, transform: "scale(0.84)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
    );
    loaderLine?.animate(
      [
        { transform: "scaleX(0)" },
        { transform: "scaleX(1)" },
      ],
      { duration: 740, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }
    );
    setTimeout(finishLoader, 780);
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
