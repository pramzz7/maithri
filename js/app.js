/* ==========================================================================
   Maithri Electric Co., Puttur — Interactive JavaScript
   Works on desktop and mobile, supports file:// and HTTP hosting
   ========================================================================== */

(() => {
  "use strict";

  const WA_NUMBER = "919449324436";
  const STORAGE_KEY = "maithri_quote_list_v1";
  // Optional: paste a published Google Sheets CSV URL to load live offers/achievements
  const UPDATES_CSV_URL = "";

  const PAGES = ["home", "products", "updates", "about", "contact"];

  document.documentElement.classList.remove("no-js");

  // --------------------------------------------------------------------------
  // Toast helper
  // --------------------------------------------------------------------------
  const toastEl = document.getElementById("toast");
  let toastTimer;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2400);
  }

  // --------------------------------------------------------------------------
  // Copy helper (with fallback for older/file:// contexts)
  // --------------------------------------------------------------------------
  async function copyText(text, label) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      showToast(label ? `${label} copied` : "Copied to clipboard");
      return true;
    } catch {
      showToast("Could not copy automatically");
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // SPA Navigation + Deep-linking (#products/pumps)
  // --------------------------------------------------------------------------
  const navLinks = Array.from(document.querySelectorAll(".site-nav a[href^='#']"));
  const pageEls = PAGES.map((id) => document.getElementById(id)).filter(Boolean);

  function parseHash() {
    const raw = (location.hash || "#home").slice(1);
    const [pageRaw, subRaw] = raw.split("/");
    const page = PAGES.includes(pageRaw) ? pageRaw : "home";
    return { page, sub: subRaw ? decodeURIComponent(subRaw) : "" };
  }

  function showPage(pageId, { sub = "", scroll = true } = {}) {
    pageEls.forEach((el) => {
      el.classList.toggle("is-active", el.id === pageId);
    });
    navLinks.forEach((a) => {
      const active = a.getAttribute("href") === `#${pageId}`;
      a.classList.toggle("is-active", active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });

    if (pageId === "products" && sub) {
      openCategoryBySlug(sub);
    } else if (scroll) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // Trigger reveals & glide active nav indicator
    revealVisibleInActivePage();
    if (typeof updateNavIndicator === "function") {
      requestAnimationFrame(updateNavIndicator);
    }
  }

  // --------------------------------------------------------------------------
  // Branded Opening Loader + Choreographed Item Entry Animations (WAAPI)
  // --------------------------------------------------------------------------
  const siteLoader = document.getElementById("siteLoader");
  const loaderBarFill = document.getElementById("loaderBarFill");
  const canAnimate = typeof Element.prototype.animate === "function";

  function animateEntry(el, { y = 22, scale = 1, duration = 560, delay = 0 } = {}) {
    if (!el || !canAnimate) {
      el?.classList.add("is-revealed");
      return;
    }
    const fromTransform = scale !== 1 ? `translateY(${y}px) scale(${scale})` : `translateY(${y}px)`;
    const anim = el.animate(
      [
        { opacity: 0, transform: fromTransform },
        { opacity: 1, transform: "translateY(0px) scale(1)" },
      ],
      {
        duration,
        delay,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both",
      }
    );
    anim.onfinish = () => {
      el.classList.add("is-revealed");
      anim.cancel();
    };
  }

  function animateHeroSequence() {
    const header = document.querySelector(".site-header");
    animateEntry(header, { y: -14, duration: 480, delay: 0 });

    const hero = document.querySelector(".hero");
    if (!hero) return;
    const sequence = [
      { el: hero.querySelector(".hero-logo-wrap"), y: 18, scale: 0.9, duration: 560, delay: 40 },
      { el: hero.querySelector(".kn"), y: 14, duration: 460, delay: 130 },
      { el: hero.querySelector(".status-badge:not([hidden])"), y: 12, scale: 0.96, duration: 420, delay: 190 },
      { el: hero.querySelectorAll(".hero-pillar-row")[0], y: 18, duration: 500, delay: 230 },
      { el: hero.querySelectorAll(".hero-pillar-row")[1], y: 18, duration: 500, delay: 320 },
      { el: hero.querySelector(".hero-sub"), y: 14, duration: 480, delay: 400 },
      { el: hero.querySelector(".hero-actions"), y: 16, duration: 500, delay: 470 },
    ];
    sequence.forEach(({ el, ...opts }) => {
      if (el) animateEntry(el, opts);
    });

    hero.querySelectorAll(".hero-stat").forEach((stat, i) => {
      animateEntry(stat, { y: 18, scale: 0.96, duration: 480, delay: 520 + i * 70 });
    });
  }

  function animateSectionChildren(container) {
    if (!container || container.dataset.animated === "1") return;
    container.dataset.animated = "1";

    // Stagger individual tiles inside grids/lists
    if (container.matches(".brands")) {
      container.querySelectorAll("li").forEach((li, i) => {
        animateEntry(li, { y: 16, scale: 0.94, duration: 440, delay: Math.min(i * 28, 420) });
      });
      return;
    }

    if (container.matches(".pillars-grid, .grid, .timeline, .serve-grid, .achievements-grid, .contact-layout")) {
      const items = Array.from(container.children);
      items.forEach((item, i) => {
        animateEntry(item, { y: 22, scale: 0.97, duration: 520, delay: Math.min(i * 60, 480) });
      });
      return;
    }

    animateEntry(container, { y: 22, duration: 560, delay: 0 });
  }

  const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));
  let revealObserver = null;
  let pageReadyForReveals = false;

  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        if (!pageReadyForReveals) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateSectionChildren(entry.target);
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -24px 0px" }
    );
  }

  function revealVisibleInActivePage() {
    if (!pageReadyForReveals) return;
    const activePage = document.querySelector(".page.is-active");
    if (!activePage) return;
    let stagger = 0;
    activePage.querySelectorAll("[data-reveal]").forEach((el) => {
      if (el.dataset.animated === "1") return;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 1.04 || !revealObserver) {
        if (el.matches(".brands, .pillars-grid, .grid, .timeline, .serve-grid, .achievements-grid, .contact-layout")) {
          animateSectionChildren(el);
        } else {
          el.dataset.animated = "1";
          animateEntry(el, { y: 20, duration: 520, delay: Math.min(stagger, 360) });
          stagger += 60;
        }
        revealObserver?.unobserve(el);
      } else {
        revealObserver?.observe(el);
      }
    });
  }

  // Run branded opening splash smoothly (~720ms) then launch choreographed entry
  function finishLoader() {
    if (siteLoader && !siteLoader.classList.contains("is-hidden")) {
      if (canAnimate) {
        const logoWrap = siteLoader.querySelector(".loader-logo-wrap");
        const exitAnim = siteLoader.animate(
          [
            { opacity: 1, transform: "scale(1)" },
            { opacity: 0, transform: "scale(1.03)" },
          ],
          { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
        );
        logoWrap?.animate(
          [
            { transform: "scale(1)" },
            { transform: "scale(1.06)" },
          ],
          { duration: 320, easing: "ease-out", fill: "forwards" }
        );
        exitAnim.onfinish = () => {
          siteLoader.classList.add("is-hidden");
        };
      } else {
        siteLoader.classList.add("is-hidden");
      }
    }

    pageReadyForReveals = true;
    animateHeroSequence();
    requestAnimationFrame(revealVisibleInActivePage);
  }

  if (siteLoader && canAnimate) {
    const logoWrap = siteLoader.querySelector(".loader-logo-wrap");
    logoWrap?.animate(
      [
        { opacity: 0, transform: "scale(0.86) translateY(10px)" },
        { opacity: 1, transform: "scale(1) translateY(0px)" },
      ],
      { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
    );
    loaderBarFill?.animate(
      [
        { transform: "scaleX(0)" },
        { transform: "scaleX(1)" },
      ],
      { duration: 680, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }
    );
    setTimeout(finishLoader, 720);
  } else {
    finishLoader();
  }

  // Interactive light bloom on hero (mouse hover on desktop + tap/drag on phones)
  const heroEl = document.querySelector(".hero");
  if (heroEl) {
    const moveHeroGlow = (e) => {
      const r = heroEl.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      heroEl.style.setProperty("--mx", `${x.toFixed(1)}%`);
      heroEl.style.setProperty("--my", `${y.toFixed(1)}%`);
    };
    heroEl.addEventListener("pointermove", moveHeroGlow, { passive: true });
    heroEl.addEventListener("pointerdown", moveHeroGlow, { passive: true });
  }

  // Luminous tap ripple across interactive elements (great tactile feel on phones)
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const rippleTargets = ".btn, .pill, .site-nav a, a.card, .app-card, .serve-card, .brands li, summary, .copy-btn";
    document.addEventListener("pointerdown", (e) => {
      const target = e.target.closest(rippleTargets);
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement("span");
      ripple.className = "tap-ripple";
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      target.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
    }, { passive: true });
  }

  window.addEventListener("hashchange", () => {
    const { page, sub } = parseHash();
    showPage(page, { sub, scroll: !sub });
  });

  // Initial route
  const initialRoute = parseHash();
  showPage(initialRoute.page, { sub: initialRoute.sub, scroll: false });

  // Home category cards jump directly to the matching accordion on Products
  document.querySelectorAll("[data-jump-category]").forEach((card) => {
    card.addEventListener("click", (e) => {
      e.preventDefault();
      const slug = card.getAttribute("data-jump-category");
      if (location.hash === `#products/${slug}`) {
        showPage("products", { sub: slug });
      } else {
        location.hash = `#products/${slug}`;
      }
    });
  });

  // --------------------------------------------------------------------------
  // Sticky header shadow + Back-to-top button
  // --------------------------------------------------------------------------
  const header = document.querySelector(".site-header");
  const scrollTopBtn = document.getElementById("scrollTopBtn");

  function onScroll() {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle("scrolled", y > 16);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, y / maxScroll));
      header.style.setProperty("--scroll-p", progress.toFixed(4));
    }
    if (scrollTopBtn) scrollTopBtn.classList.toggle("is-visible", y > 360);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (scrollTopBtn) {
    scrollTopBtn.addEventListener("click", () => {
      if (typeof window.__maithriScrollTo === "function") {
        window.__maithriScrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  // Smooth Inertia Scrolling for Desktop Mouse Wheels (leaves mobile/touchpad native)
  if (window.matchMedia("(pointer: fine)").matches) {
    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let rafId = null;
    let lastTs = 0;

    const getMaxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    function canScrollChild(el, deltaY) {
      let node = el;
      while (node && node !== document.body && node !== document.documentElement) {
        if (node.tagName === "TEXTAREA" || node.tagName === "SELECT") return true;
        const style = getComputedStyle(node);
        const oy = style.overflowY;
        if ((oy === "auto" || oy === "scroll") && node.scrollHeight > node.clientHeight + 1) {
          if (deltaY < 0 && node.scrollTop > 0) return true;
          if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
        }
        node = node.parentElement;
      }
      return false;
    }

    function stopSmooth() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      currentY = window.scrollY;
      targetY = window.scrollY;
      lastTs = 0;
    }

    function setScrollTop(y) {
      try {
        window.scrollTo({ top: y, left: 0, behavior: "instant" });
      } catch {
        window.scrollTo(0, y);
      }
    }

    function step(ts) {
      const max = getMaxScroll();
      targetY = Math.max(0, Math.min(max, targetY));

      const dt = lastTs ? Math.min(ts - lastTs, 32) : 16;
      lastTs = ts;
      const ease = 1 - Math.exp(-dt * 0.015);
      currentY += (targetY - currentY) * ease;
      currentY = Math.max(0, Math.min(max, currentY));

      if (Math.abs(targetY - currentY) < 0.8) {
        setScrollTop(targetY);
        currentY = targetY;
        rafId = null;
        lastTs = 0;
        return;
      }
      setScrollTop(currentY);
      rafId = requestAnimationFrame(step);
    }

    function smoothScrollTo(y) {
      const max = getMaxScroll();
      if (rafId === null) currentY = window.scrollY;
      targetY = Math.max(0, Math.min(max, y));
      if (Math.abs(targetY - currentY) < 0.8) return;
      if (rafId === null) {
        lastTs = 0;
        rafId = requestAnimationFrame(step);
      }
    }

    window.__maithriScrollTo = smoothScrollTo;

    window.addEventListener("wheel", (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (document.body.classList.contains("drawer-open") || document.getElementById("lightbox")?.classList.contains("is-open")) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

      const deltaY = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * window.innerHeight * 0.85 : e.deltaY;
      if (Math.abs(deltaY) < 40) return; // keep fine trackpad scrolling native
      if (canScrollChild(e.target, deltaY)) return;

      const max = getMaxScroll();
      // Let boundary wheels pass naturally if already at top/bottom with no active inertia
      if (rafId === null && ((deltaY < 0 && window.scrollY <= 0) || (deltaY > 0 && window.scrollY >= max))) return;

      e.preventDefault();
      if (rafId === null) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
      // Cap runaway momentum during frantic scrolling so it stays silky and controlled
      const nextTarget = targetY + deltaY;
      const capped = Math.max(currentY - 680, Math.min(currentY + 680, nextTarget));
      smoothScrollTo(capped);
    }, { passive: false });

    // Cancel inertia immediately if the user drags the scrollbar, clicks, or uses navigation keys
    window.addEventListener("pointerdown", stopSmooth, { passive: true });
    window.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) {
        stopSmooth();
      }
    }, { passive: true });
    window.addEventListener("hashchange", stopSmooth, { passive: true });
  }

  // --------------------------------------------------------------------------
  // Live Store Open/Closed Badge (IST / Asia/Kolkata)
  // --------------------------------------------------------------------------
  function updateStoreStatus() {
    const badges = document.querySelectorAll("[data-store-status]");
    if (!badges.length) return;

    let dayName, hour, minute;
    try {
      const parts = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());
      const get = (type) => parts.find((p) => p.type === type)?.value || "";
      dayName = get("weekday");
      hour = parseInt(get("hour"), 10) % 24;
      minute = parseInt(get("minute"), 10);
    } catch {
      return;
    }

    const totalMins = hour * 60 + minute;
    const openMins = 9 * 60 + 30; // 9:30 AM
    const closeMins = 19 * 60 + 30; // 7:30 PM
    const isSunday = dayName === "Sun";
    const isOpen = !isSunday && totalMins >= openMins && totalMins < closeMins;

    let label;
    if (isOpen) {
      label = "Open now · Closes 7:30 PM IST";
    } else if (isSunday) {
      label = "Closed today (Sunday) · Opens Mon 9:30 AM";
    } else if (totalMins < openMins) {
      label = "Closed now · Opens today at 9:30 AM";
    } else if (dayName === "Sat") {
      label = "Closed now · Opens Mon 9:30 AM";
    } else {
      label = "Closed now · Opens tomorrow 9:30 AM";
    }

    badges.forEach((badge) => {
      badge.hidden = false;
      badge.classList.toggle("is-open", isOpen);
      badge.classList.toggle("is-closed", !isOpen);
      const textEl = badge.querySelector(".status-text");
      if (textEl) textEl.textContent = label;
    });
  }

  updateStoreStatus();
  setInterval(updateStoreStatus, 60000);

  // --------------------------------------------------------------------------
  // Accordions (single open when browsing, multi-open when searching)
  // --------------------------------------------------------------------------
  let isSearching = false;
  const secAccordions = Array.from(document.querySelectorAll("details.sec"));
  const groupAccordions = Array.from(document.querySelectorAll(".groups > details"));

  // Remove native HTML accordion grouping when JS runs so Search and "Expand all"
  // can keep multiple sections open simultaneously across all browsers.
  [...secAccordions, ...groupAccordions].forEach((d) => d.removeAttribute("name"));

  function bindExclusiveToggle(list) {
    list.forEach((d) => {
      d.addEventListener("toggle", () => {
        if (!d.open || isSearching) return;
        list.forEach((o) => {
          if (o !== d) o.open = false;
        });
        if (d.getBoundingClientRect().top < 110) {
          d.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });
  }

  bindExclusiveToggle(secAccordions);
  bindExclusiveToggle(groupAccordions);

  function openCategoryBySlug(slug) {
    // Reset filters so the target category is guaranteed visible
    if (productSearch && productSearch.value) {
      productSearch.value = "";
      highlightMatches("");
    }
    setActiveFilterPill("all");
    applyProductFilter();

    const target = secAccordions.find((d) => d.getAttribute("data-category-slug") === slug);
    if (!target) return;

    secAccordions.forEach((d) => (d.open = d === target));
    setTimeout(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  // --------------------------------------------------------------------------
  // Product Search, Category Filter Pills, Expand/Collapse All
  // --------------------------------------------------------------------------
  const productSearch = document.getElementById("productSearch");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const filterPills = Array.from(document.querySelectorAll("[data-filter]"));
  const resultCountEl = document.getElementById("resultCount");
  const emptyStateEl = document.getElementById("emptyState");
  const emptyWaBtn = document.getElementById("emptyWaBtn");
  const expandAllBtn = document.getElementById("expandAllBtn");
  const collapseAllBtn = document.getElementById("collapseAllBtn");

  let activeCategory = "all";

  function setActiveFilterPill(cat) {
    activeCategory = cat;
    filterPills.forEach((p) => {
      const active = p.getAttribute("data-filter") === cat;
      p.classList.toggle("is-active", active);
      p.setAttribute("aria-pressed", String(active));
    });
  }

  function applyProductFilter() {
    const query = (productSearch?.value || "").trim().toLowerCase();
    isSearching = Boolean(query) || activeCategory !== "all";

    if (clearSearchBtn) clearSearchBtn.hidden = !query;

    let visibleProducts = 0;

    secAccordions.forEach((sec) => {
      const slug = sec.getAttribute("data-category-slug") || "";
      const secTitle = (sec.querySelector("summary")?.textContent || "").toLowerCase();
      const categoryMatches = activeCategory === "all" || activeCategory === slug;

      if (!categoryMatches) {
        sec.hidden = true;
        return;
      }

      const cards = Array.from(sec.querySelectorAll("[data-product-card]"));
      let secVisible = 0;

      cards.forEach((card) => {
        const name = (card.getAttribute("data-product") || "").toLowerCase();
        const cat = (card.getAttribute("data-category") || "").toLowerCase();
        const group = (card.getAttribute("data-group") || "").toLowerCase();
        const matches =
          !query ||
          name.includes(query) ||
          cat.includes(query) ||
          group.includes(query) ||
          secTitle.includes(query);

        card.hidden = !matches;
        if (matches) {
          secVisible++;
          visibleProducts++;
        }
      });

      // Handle nested appliance groups
      sec.querySelectorAll(".groups > details").forEach((grp) => {
        const grpVisible = grp.querySelectorAll("[data-product-card]:not([hidden])").length;
        grp.hidden = grpVisible === 0;
        const badge = grp.querySelector("summary span");
        if (badge) badge.textContent = String(grpVisible);
        if (query && grpVisible > 0) grp.open = true;
      });

      const countBadge = sec.querySelector(".sec-count");
      if (countBadge) {
        countBadge.textContent = `${secVisible} ${secVisible === 1 ? "item" : "items"}`;
      }

      sec.hidden = secVisible === 0;
      if ((query || activeCategory !== "all") && secVisible > 0) {
        sec.open = true;
      }
    });

    if (resultCountEl) {
      resultCountEl.textContent =
        visibleProducts === 1
          ? "Showing 1 product"
          : `Showing ${visibleProducts} products`;
    }

    if (emptyStateEl) {
      emptyStateEl.hidden = visibleProducts > 0;
      if (emptyWaBtn && visibleProducts === 0) {
        emptyWaBtn.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
          `Hello, do you have "${productSearch.value.trim()}" available?`
        )}`;
      }
    }
  }

  if (productSearch) {
    productSearch.addEventListener("input", applyProductFilter);
  }

  if (clearSearchBtn) {
    clearSearchBtn.addEventListener("click", () => {
      if (productSearch) {
        productSearch.value = "";
        productSearch.focus();
      }
      applyProductFilter();
    });
  }

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      setActiveFilterPill(pill.getAttribute("data-filter") || "all");
      applyProductFilter();
    });
  });

  if (expandAllBtn) {
    expandAllBtn.addEventListener("click", () => {
      isSearching = true;
      secAccordions.forEach((d) => {
        if (!d.hidden) d.open = true;
      });
      groupAccordions.forEach((d) => {
        if (!d.hidden) d.open = true;
      });
      isSearching = Boolean((productSearch?.value || "").trim()) || activeCategory !== "all";
    });
  }

  if (collapseAllBtn) {
    collapseAllBtn.addEventListener("click", () => {
      secAccordions.forEach((d) => (d.open = false));
      groupAccordions.forEach((d) => (d.open = false));
    });
  }

  applyProductFilter();

  // --------------------------------------------------------------------------
  // Enquiry List / Quote Cart (persisted in localStorage)
  // --------------------------------------------------------------------------
  function loadQuoteList() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  let quoteList = loadQuoteList();

  function saveQuoteList() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(quoteList));
    } catch {
      // Ignore storage quota errors
    }
  }

  function formatQuoteMessage() {
    const lines = quoteList.map(
      (item, i) => `${i + 1}. ${item.name} (${item.category})`
    );
    return `Hello Maithri Electric Co.,\nPlease share price and availability for:\n${lines.join("\n")}`;
  }

  function syncQuoteUI({ animate = false } = {}) {
    const totalItems = quoteList.reduce((sum, item) => sum + item.qty, 0);

    document.querySelectorAll("[data-list-count]").forEach((el) => {
      el.textContent = String(totalItems);
      if (animate) {
        el.classList.remove("badge-bump");
        void el.offsetWidth;
        el.classList.add("badge-bump");
      }
    });

    // Update product card toggle buttons
    const namesInList = new Set(quoteList.map((i) => i.name));
    document.querySelectorAll("[data-add-product]").forEach((btn) => {
      const name = btn.getAttribute("data-add-product");
      const added = namesInList.has(name);
      btn.classList.toggle("is-added", added);
      btn.textContent = added ? "✓ Added" : "+ Add to list";
      btn.setAttribute("aria-pressed", String(added));
    });

    // Render drawer body
    const listEl = document.getElementById("quoteListEl");
    const emptyEl = document.getElementById("drawerEmpty");
    const footerEl = document.getElementById("drawerFooter");
    const waSendEl = document.getElementById("drawerWaBtn");

    if (!listEl || !emptyEl || !footerEl) return;

    listEl.textContent = "";
    if (quoteList.length === 0) {
      emptyEl.hidden = false;
      footerEl.hidden = true;
      return;
    }

    emptyEl.hidden = true;
    footerEl.hidden = false;

    quoteList.forEach((item) => {
      const li = document.createElement("li");
      li.className = "quote-item";

      const info = document.createElement("div");
      info.className = "quote-item-info";
      const nameSpan = document.createElement("span");
      nameSpan.className = "quote-item-name";
      nameSpan.textContent = item.name;
      const catSpan = document.createElement("span");
      catSpan.className = "quote-item-cat";
      catSpan.textContent = item.category;
      info.append(nameSpan, catSpan);

      const qtyCtrl = document.createElement("div");
      qtyCtrl.className = "qty-ctrl";
      const minus = document.createElement("button");
      minus.type = "button";
      minus.textContent = "−";
      minus.setAttribute("aria-label", `Decrease quantity of ${item.name}`);
      minus.addEventListener("click", () => updateQty(item.name, -1));

      const qtyVal = document.createElement("span");
      qtyVal.textContent = String(item.qty);

      const plus = document.createElement("button");
      plus.type = "button";
      plus.textContent = "+";
      plus.setAttribute("aria-label", `Increase quantity of ${item.name}`);
      plus.addEventListener("click", () => updateQty(item.name, 1));

      qtyCtrl.append(minus, qtyVal, plus);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "remove-item";
      removeBtn.textContent = "×";
      removeBtn.setAttribute("aria-label", `Remove ${item.name}`);
      removeBtn.addEventListener("click", () => removeItem(item.name));

      li.append(info, qtyCtrl, removeBtn);
      listEl.append(li);
    });

    if (waSendEl) {
      waSendEl.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(formatQuoteMessage())}`;
    }
  }

  function addItem(name, category) {
    const existing = quoteList.find((i) => i.name === name);
    if (existing) {
      quoteList = quoteList.filter((i) => i.name !== name);
      showToast(`Removed ${name} from list`);
    } else {
      quoteList.push({ name, category, qty: 1 });
      showToast(`Added ${name} to enquiry list`);
    }
    saveQuoteList();
    syncQuoteUI({ animate: true });
  }

  function updateQty(name, delta) {
    quoteList = quoteList
      .map((i) => (i.name === name ? { ...i, qty: i.qty + delta } : i))
      .filter((i) => i.qty > 0);
    saveQuoteList();
    syncQuoteUI({ animate: true });
  }

  function removeItem(name) {
    quoteList = quoteList.filter((i) => i.name !== name);
    saveQuoteList();
    syncQuoteUI({ animate: true });
  }

  // Bind add-to-list buttons
  document.querySelectorAll("[data-add-product]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.getAttribute("data-add-product");
      const category = btn.getAttribute("data-add-category") || "Products";
      addItem(name, category);
    });
  });

  // Drawer open/close
  const drawer = document.getElementById("quoteDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");

  function openDrawer() {
    if (!drawer || !drawerBackdrop) return;
    drawer.classList.add("is-open");
    drawerBackdrop.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    drawer.querySelector(".icon-close")?.focus();
  }

  function closeDrawer() {
    if (!drawer || !drawerBackdrop) return;
    drawer.classList.remove("is-open");
    drawerBackdrop.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-open-drawer]").forEach((btn) => {
    btn.addEventListener("click", openDrawer);
  });

  document.querySelectorAll("[data-close-drawer]").forEach((btn) => {
    btn.addEventListener("click", closeDrawer);
  });

  if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeDrawer);

  document.getElementById("drawerCopyBtn")?.addEventListener("click", () => {
    if (!quoteList.length) return;
    copyText(formatQuoteMessage(), "Enquiry list");
  });

  document.getElementById("drawerClearBtn")?.addEventListener("click", () => {
    quoteList = [];
    saveQuoteList();
    syncQuoteUI();
    showToast("Enquiry list cleared");
  });

  document.getElementById("drawerPrefillBtn")?.addEventListener("click", () => {
    if (!quoteList.length) return;
    const msgField = document.querySelector("#form textarea[name='text']");
    if (msgField) {
      msgField.value = quoteList
        .map((item) => `• ${item.name}`)
        .join("\n");
      msgField.dispatchEvent(new Event("input"));
    }
    closeDrawer();
    location.hash = "#contact";
    setTimeout(() => {
      document.getElementById("form")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
    showToast("Enquiry form filled with your list");
  });

  syncQuoteUI();

  // --------------------------------------------------------------------------
  // Image Lightbox
  // --------------------------------------------------------------------------
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCap = document.getElementById("lightboxCaption");

  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    if (lightboxCap) lightboxCap.textContent = alt || "";
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    lightbox.querySelector(".icon-close")?.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-lightbox]").forEach((img) => {
    img.addEventListener("click", () => openLightbox(img.src, img.alt));
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(img.src, img.alt);
      }
    });
  });

  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox || e.target.closest("[data-close-lightbox]")) {
      closeLightbox();
    }
  });

  // Global ESC key closes overlays
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (lightbox?.classList.contains("is-open")) closeLightbox();
      else if (drawer?.classList.contains("is-open")) closeDrawer();
    }
  });

  // --------------------------------------------------------------------------
  // Copy Buttons on Contact Info
  // --------------------------------------------------------------------------
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.getAttribute("data-copy") || "";
      const label = btn.getAttribute("data-copy-label") || "Details";
      const ok = await copyText(value, label);
      if (ok) {
        const orig = btn.textContent;
        btn.classList.add("copied");
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.classList.remove("copied");
          btn.textContent = orig;
        }, 1600);
      }
    });
  });

  // --------------------------------------------------------------------------
  // Contact Form: Validation, Live WhatsApp Preview & Copy
  // --------------------------------------------------------------------------
  const form = document.getElementById("form");
  const formError = document.getElementById("formError");
  const msgPreview = document.getElementById("msgPreview");
  const copyFormBtn = document.getElementById("copyFormBtn");

  function buildFormMessage() {
    if (!form) return "";
    const d = new FormData(form);
    return `New enquiry\nName: ${(d.get("n") || "").toString().trim()}\nPhone: ${(d.get("p") || "").toString().trim()}\nCategory: ${(d.get("c") || "").toString().trim()}\nRequirement: ${(d.get("text") || "").toString().trim()}`;
  }

  function updateFormPreview() {
    if (!form || !msgPreview) return;
    const d = new FormData(form);
    const hasContent =
      (d.get("n") || "").toString().trim() ||
      (d.get("text") || "").toString().trim();
    if (!hasContent) {
      msgPreview.hidden = true;
      return;
    }
    msgPreview.hidden = false;
    msgPreview.textContent = `WhatsApp message preview:\n\n${buildFormMessage()}`;
  }

  if (form) {
    form.addEventListener("input", () => {
      if (formError) formError.hidden = true;
      updateFormPreview();
    });
    form.addEventListener("change", updateFormPreview);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const phoneDigits = (d.get("p") || "").toString().replace(/\D/g, "");
      if (phoneDigits.length < 10) {
        if (formError) {
          formError.textContent = "Please enter a valid 10-digit phone number.";
          formError.hidden = false;
        }
        form.querySelector("input[name='p']")?.focus();
        return;
      }
      const message = buildFormMessage();
      window.open(
        `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`,
        "_blank",
        "noopener"
      );
      showToast("Opening WhatsApp with your enquiry...");
    });
  }

  copyFormBtn?.addEventListener("click", () => {
    copyText(buildFormMessage(), "Enquiry message");
  });

  // --------------------------------------------------------------------------
  // External CSV Updates Loader (optional)
  // --------------------------------------------------------------------------
  if (UPDATES_CSV_URL) {
    const parseCsv = (t) => {
      const rows = [[""]];
      let q = false;
      for (let i = 0; i < t.length; i++) {
        const c = t[i];
        const r = rows[rows.length - 1];
        if (q) {
          if (c === '"' && t[i + 1] === '"') {
            r[r.length - 1] += '"';
            i++;
          } else if (c === '"') {
            q = false;
          } else {
            r[r.length - 1] += c;
          }
        } else if (c === '"') {
          q = true;
        } else if (c === ",") {
          r.push("");
        } else if (c === "\n") {
          rows.push([""]);
        } else if (c !== "\r") {
          r[r.length - 1] += c;
        }
      }
      return rows;
    };

    const parseDay = (v) => {
      const m = (v || "").trim().match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
      return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 23, 59) : null;
    };

    fetch(UPDATES_CSV_URL)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load updates");
        return r.text();
      })
      .then((t) => {
        let first = true;
        for (const [type, date, title, details, until] of parseCsv(t).slice(1).reverse()) {
          if (!title || (parseDay(until) && parseDay(until) < new Date())) continue;
          const box = document.getElementById(/^ach/i.test((type || "").trim()) ? "won" : "news");
          if (!box) continue;
          if (box.id === "news" && first) {
            box.textContent = "";
            first = false;
          }
          const article = document.createElement("article");
          [
            ["small", [type, date].filter(Boolean).join(" · ")],
            ["h3", title],
            ["p", details],
          ].forEach(([tag, val]) => {
            const el = document.createElement(tag);
            el.textContent = val || "";
            article.append(el);
          });
          box.append(article);
        }
      })
      .catch(() => {
        // Silently keep static fallback content
      });
  }

  // --------------------------------------------------------------------------
  // Sliding Active Nav Indicator (smooth native-app pill glide)
  // --------------------------------------------------------------------------
  const siteNav = document.querySelector(".site-nav");
  const navIndicator = siteNav?.querySelector(".nav-indicator");

  function updateNavIndicator() {
    if (!siteNav || !navIndicator) return;
    const active = siteNav.querySelector("a.is-active");
    if (!active) return;
    const navRect = siteNav.getBoundingClientRect();
    const actRect = active.getBoundingClientRect();
    if (!actRect.width) return;
    const left = actRect.left - navRect.left;
    siteNav.classList.add("has-indicator");
    navIndicator.style.width = `${actRect.width}px`;
    navIndicator.style.transform = `translateX(${left}px)`;
  }

  window.addEventListener("resize", updateNavIndicator, { passive: true });
  window.addEventListener("hashchange", () => requestAnimationFrame(updateNavIndicator));
  navLinks.forEach((a) => a.addEventListener("click", () => setTimeout(updateNavIndicator, 20)));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateNavIndicator);
  }
  requestAnimationFrame(updateNavIndicator);

  // --------------------------------------------------------------------------
  // Header Quick Search Button & Keyboard Shortcuts ( / or Ctrl+K )
  // --------------------------------------------------------------------------
  function focusProductSearch() {
    if (location.hash !== "#products") {
      location.hash = "#products";
    } else {
      showPage("products", { scroll: true });
    }
    setTimeout(() => {
      productSearch?.scrollIntoView({ behavior: "smooth", block: "center" });
      productSearch?.focus({ preventScroll: true });
    }, 120);
  }

  document.getElementById("quickSearchBtn")?.addEventListener("click", focusProductSearch);

  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select";
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      focusProductSearch();
    } else if (e.key === "/" && !typing) {
      e.preventDefault();
      focusProductSearch();
    }
  });

  // --------------------------------------------------------------------------
  // Contact Form Quick Templates
  // --------------------------------------------------------------------------
  document.querySelectorAll("[data-template]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const text = chip.getAttribute("data-template") || "";
      const field = document.querySelector("#form textarea[name='text']");
      if (field) {
        field.value = text;
        field.dispatchEvent(new Event("input"));
        field.focus();
      }
    });
  });

  // Safe DOM-based search term highlighting inside product titles
  function highlightMatches(query) {
    const q = (query || "").trim();
    const qLow = q.toLowerCase();
    document.querySelectorAll("[data-product-card]").forEach((card) => {
      const labelEl = card.querySelector("h3") || card.querySelector(".app-link span");
      const rawName = card.getAttribute("data-product") || "";
      if (!labelEl) return;
      if (!qLow) {
        labelEl.textContent = rawName;
        return;
      }
      const idx = rawName.toLowerCase().indexOf(qLow);
      if (idx === -1) {
        labelEl.textContent = rawName;
        return;
      }
      labelEl.textContent = "";
      const before = document.createTextNode(rawName.slice(0, idx));
      const mark = document.createElement("mark");
      mark.className = "hl";
      mark.textContent = rawName.slice(idx, idx + q.length);
      const after = document.createTextNode(rawName.slice(idx + q.length));
      labelEl.append(before, mark, after);
    });
  }

  productSearch?.addEventListener("input", () => highlightMatches(productSearch.value));
  clearSearchBtn?.addEventListener("click", () => highlightMatches(""));
  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      pill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    });
  });

  // --------------------------------------------------------------------------
  // Hero Trust Strip Count-Up (once on load)
  // --------------------------------------------------------------------------
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelectorAll("[data-count]").forEach((el) => {
      const target = parseFloat(el.getAttribute("data-count") || "0");
      const start = parseFloat(el.getAttribute("data-start") || "0");
      const decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
      const prefix = el.getAttribute("data-prefix") || "";
      const suffix = el.getAttribute("data-suffix") || "";
      const duration = 900;
      const t0 = performance.now();

      function tick(now) {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = start + (target - start) * eased;
        el.textContent = `${prefix}${val.toFixed(decimals)}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  // --------------------------------------------------------------------------
  // Interactive Quick Electrical Helper (Light tone & wattage, Fan size, BLDC savings, Decorative lights)
  // --------------------------------------------------------------------------
  const helperTabs = Array.from(document.querySelectorAll("[data-helper-tab]"));
  const helperPanels = Array.from(document.querySelectorAll("[data-helper-panel]"));

  helperTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.getAttribute("data-helper-tab");
      helperTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      helperPanels.forEach((p) => {
        const match = p.getAttribute("data-helper-panel") === key;
        p.hidden = !match;
        p.classList.toggle("is-active", match);
      });
    });
  });

  // Live Kelvin Bulb Tone + LED Wattage Brightness Demo
  const TONE_DATA = {
    warm: {
      label: "Warm White (3000K)",
      short: "3000K",
      feel: "Cozy golden glow",
    },
    neutral: {
      label: "Neutral White (4000K)",
      short: "4000K",
      feel: "Balanced natural light",
    },
    cool: {
      label: "Cool Daylight (6500K)",
      short: "6500K",
      feel: "Crisp bright white",
    },
  };

  const WATT_DATA = {
    night: {
      watt: "3–5W",
      lumens: "~250–450 lumens",
      rooms: "night lamps, corridors, shelves & mood lighting.",
      roomLabel: "night / mood lighting",
    },
    bedroom: {
      watt: "9–12W",
      lumens: "~900–1200 lumens",
      rooms: "bedrooms, bathrooms & pooja rooms.",
      roomLabel: "a bedroom/bathroom",
    },
    living: {
      watt: "18–20W",
      lumens: "~1800–2200 lumens",
      rooms: "living rooms, kitchens, dining areas & shops.",
      roomLabel: "a living room/kitchen",
    },
    outdoor: {
      watt: "30W+",
      lumens: "3000+ lumens",
      rooms: "outdoor gates, compounds, parking & flood lighting.",
      roomLabel: "outdoor / compound lighting",
    },
  };

  const bulbDemo = document.getElementById("bulbDemo");
  const bulbResult = document.getElementById("bulbResult");
  const bulbStageTag = document.getElementById("bulbStageTag");
  const bulbWaLink = document.getElementById("bulbWaLink");
  let activeTone = "warm";
  let activeWatt = "bedroom";

  function updateBulbHelper() {
    if (!bulbDemo || !bulbResult) return;
    const t = TONE_DATA[activeTone] || TONE_DATA.warm;
    const w = WATT_DATA[activeWatt] || WATT_DATA.bedroom;
    bulbDemo.setAttribute("data-tone", activeTone);
    bulbDemo.setAttribute("data-brightness", activeWatt);
    if (bulbStageTag) bulbStageTag.textContent = `${t.short} · ${w.watt}`;
    bulbResult.querySelector("strong").textContent = `${t.label} · ${w.watt} LED`;
    bulbResult.querySelector("span").textContent = `${t.feel} · ${w.lumens} — great for ${w.rooms}`;
    const msg = `Hello, please suggest ${t.label} ${w.watt} LED lights for ${w.roomLabel}.`;
    if (bulbWaLink) bulbWaLink.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  document.querySelectorAll("[data-tone-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTone = btn.getAttribute("data-tone-btn") || "warm";
      document.querySelectorAll("[data-tone-btn]").forEach((b) => b.classList.toggle("is-active", b === btn));
      updateBulbHelper();
    });
  });

  document.querySelectorAll("[data-watt-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWatt = btn.getAttribute("data-watt-btn") || "bedroom";
      document.querySelectorAll("[data-watt-btn]").forEach((b) => b.classList.toggle("is-active", b === btn));
      updateBulbHelper();
    });
  });

  // Room Fan Size Recommender
  const FAN_DATA = {
    small: {
      title: 'Recommended: 900–1050 mm (36"–42")',
      desc: "Ideal for kitchens, study rooms, and compact bedrooms. Ask about energy-saving BLDC options.",
      wa: "Hello, please suggest a 900-1050mm ceiling fan for a small room.",
    },
    medium: {
      title: 'Recommended: 1200 mm (48")',
      desc: "India's standard size for bedrooms and living rooms — wide airflow & best brand variety.",
      wa: "Hello, please suggest a 1200mm ceiling fan for a standard room.",
    },
    large: {
      title: 'Recommended: 1400 mm (56") or twin fans',
      desc: "For spacious halls and dining areas — pair with high-air-delivery or BLDC models.",
      wa: "Hello, please suggest a 1400mm ceiling fan for a large hall.",
    },
    commercial: {
      title: "Recommended: HVLS or Industrial Wall Fans",
      desc: "Heavy-duty air circulation for shops, halls, churches, workshops & warehouses.",
      wa: "Hello, please suggest HVLS or commercial fans for a large space.",
    },
  };

  const fanResult = document.getElementById("fanResult");
  document.querySelectorAll("[data-fan-size]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-fan-size") || "medium";
      const data = FAN_DATA[key];
      if (!data || !fanResult) return;
      document.querySelectorAll("[data-fan-size]").forEach((b) => b.classList.toggle("is-active", b === btn));
      fanResult.querySelector("strong").textContent = data.title;
      fanResult.querySelector("span").textContent = data.desc;
      document.getElementById("fanWaLink").href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(data.wa)}`;
    });
  });

  // BLDC vs Regular Fan Savings Calculator (75W regular vs 28W BLDC, avg 8 hrs/day & ₹8/unit)
  const bldcFansInput = document.getElementById("bldcFans");
  const bldcFansOut = document.getElementById("bldcFansOut");
  const bldcYearSave = document.getElementById("bldcYearSave");
  const bldcMonthSave = document.getElementById("bldcMonthSave");
  const bldcUnitsSave = document.getElementById("bldcUnitsSave");
  const bldcWaLink = document.getElementById("bldcWaLink");
  const BLDC_AVG_HOURS = 8;
  const BLDC_AVG_RATE = 8;

  function formatINR(amount) {
    return `₹${Math.round(amount).toLocaleString("en-IN")}`;
  }

  function updateBldcSavings() {
    if (!bldcFansInput) return;
    const fans = Number(bldcFansInput.value) || 1;
    const savedKwPerFan = (75 - 28) / 1000; // 0.047 kW
    const unitsPerMonth = fans * BLDC_AVG_HOURS * 30 * savedKwPerFan;
    const unitsPerYear = fans * BLDC_AVG_HOURS * 365 * savedKwPerFan;
    const monthRupees = unitsPerMonth * BLDC_AVG_RATE;
    const yearRupees = unitsPerYear * BLDC_AVG_RATE;

    if (bldcFansOut) bldcFansOut.textContent = `${fans} ${fans === 1 ? "fan" : "fans"}`;
    if (bldcYearSave) bldcYearSave.textContent = `Save ~${formatINR(yearRupees)} / year`;
    if (bldcMonthSave) bldcMonthSave.textContent = `~${formatINR(monthRupees)}`;
    if (bldcUnitsSave) bldcUnitsSave.textContent = `~${Math.round(unitsPerYear).toLocaleString("en-IN")}`;

    if (bldcWaLink) {
      const fanWord = fans === 1 ? "fan" : "fans";
      const msg = `Hello, I am looking for energy-saving BLDC ceiling fans for ${fans} ${fanWord}.`;
      bldcWaLink.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
    }
  }

  bldcFansInput?.addEventListener("input", updateBldcSavings);
  updateBldcSavings();
  updateBulbHelper();

  // Decorative Light Picker
  const DECOR_DATA = {
    dining: {
      title: "Recommended: Hanging lights",
      desc: 'Hang pendants in Warm White (3000K) about 28–34" above the table for a cozy, inviting dining mood.',
      wa: "Hello, please suggest hanging lights for a dining table.",
      svg: '<svg viewBox="0 0 64 64"><path d="M32 4v18M20 34c0-7 5-12 12-12s12 5 12 12zM18 34h28M27 38a5 5 0 0 0 10 0M20 48l-2 4M32 49v5M44 48l2 4"/></svg>',
    },
    foyer: {
      title: "Recommended: Chandeliers",
      desc: "Multi-tier chandeliers create a welcoming focal point in living rooms, tall staircases & grand halls.",
      wa: "Hello, please suggest chandeliers for a living room or staircase.",
      svg: '<svg viewBox="0 0 64 64"><path d="M32 4v16M14 24c0 16 36 16 36 0M32 20v16M14 24v-6M50 24v-6M22 34v8M42 34v8M32 36v10"/><circle cx="22" cy="47" r="3"/><circle cx="42" cy="47" r="3"/><circle cx="32" cy="52" r="4"/></svg>',
    },
    wall: {
      title: "Recommended: Wall lights",
      desc: "Pair matching warm sconces beside beds, mirrors, pooja rooms, or corridors for soft layered lighting.",
      wa: "Hello, please suggest decorative wall lights for a bedroom or hall.",
      svg: '<svg viewBox="0 0 64 64"><rect x="10" y="16" width="10" height="32" rx="3"/><path d="M20 32h10M30 22h18l6 18H24zM35 46l-2 5M43 46l2 5"/></svg>',
    },
    ceiling: {
      title: "Recommended: Strip lights",
      desc: "Tuck flexible LED strip lights into false-ceiling coves, shelves, or behind TV units for a clean ambient glow.",
      wa: "Hello, please suggest LED strip lights for a false ceiling or TV unit.",
      svg: '<svg viewBox="0 0 64 64"><path d="M8 22h48v10H8zM16 27h2M26 27h2M36 27h2M46 27h2M14 40l-4 8M26 40l-2 9M38 40l2 9M50 40l4 8"/></svg>',
    },
  };

  const decorResult = document.getElementById("decorResult");
  const decorIcon = document.getElementById("decorIcon");
  const decorWaLink = document.getElementById("decorWaLink");
  document.querySelectorAll("[data-decor-spot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-decor-spot") || "dining";
      const data = DECOR_DATA[key];
      if (!data || !decorResult) return;
      document.querySelectorAll("[data-decor-spot]").forEach((b) => b.classList.toggle("is-active", b === btn));
      if (decorIcon) decorIcon.innerHTML = data.svg;
      decorResult.querySelector("strong").textContent = data.title;
      decorResult.querySelector("span:not(.decor-icon)").textContent = data.desc;
      if (decorWaLink) decorWaLink.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(data.wa)}`;
    });
  });

  // --------------------------------------------------------------------------
  // Native Share Button (Web Share API on mobile + Copy fallback on desktop)
  // --------------------------------------------------------------------------
  document.querySelectorAll("[data-share]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const shareData = {
        title: "Maithri Electric Co., Puttur",
        text: "Maithri Electric Co. — Complete electrical, lighting & pumping solutions in Puttur. Main Road, Puttur (Mon–Sat 9:30 AM – 7:30 PM). Ph: 94493 24436",
        url: location.href.split("#")[0],
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      copyText(`${shareData.text}\n${shareData.url}`, "Shop details");
    });
  });

  // --------------------------------------------------------------------------
  // Homepage Shop Tour Video (always silent autoplay loop, pauses off #home)
  // --------------------------------------------------------------------------
  const shopVideo = document.getElementById("shopVideo");
  if (shopVideo) {
    shopVideo.muted = true;
    shopVideo.defaultMuted = true;
    shopVideo.loop = true;
    shopVideo.playsInline = true;

    const tryPlayShopVideo = () => {
      const homeActive = document.getElementById("home")?.classList.contains("is-active");
      if (!homeActive) {
        shopVideo.pause();
        return;
      }
      shopVideo.muted = true;
      const p = shopVideo.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    };

    shopVideo.addEventListener("canplay", tryPlayShopVideo, { once: true });
    window.addEventListener("hashchange", tryPlayShopVideo);
    window.addEventListener("pageshow", tryPlayShopVideo);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) tryPlayShopVideo();
    });
    // Fallback if a browser blocks autoplay until the first tap/click
    document.addEventListener("pointerdown", () => {
      if (shopVideo.paused) tryPlayShopVideo();
    }, { once: true, passive: true });

    tryPlayShopVideo();
  }

  // --------------------------------------------------------------------------
  // Auto-Rotating Google Reviews Spotlight (cycles one by one, pauses on hover/tap)
  // --------------------------------------------------------------------------
  const GOOGLE_REVIEWS = [
    {
      name: "DR. ANILA DIPAK SHETTY",
      meta: "2 months ago",
      quote: "Excellent experience with Maitri Electric Co., Puttur. Good range of electrical and solar products, transparent billing and professional service. The invoice was detailed with proper product, discount and GST breakup. Reliable and trustworthy. Highly recommended.",
    },
    {
      name: "Chandini Kinila Ram",
      meta: "4 months ago",
      quote: "Excellent service, courteous staff and in depth information given to all our queries. One stop shop for all requirement.",
    },
    {
      name: "sharathkumar bengre",
      meta: "3 months ago",
      quote: "Nice ambience and people are well behaved . One word to say it's best shop for electrical good purchase",
    },
    {
      name: "AKASH Dsouza A",
      meta: "Local Guide · 2 months ago",
      quote: "They explain everything very well and show us whatever we need.",
    },
    {
      name: "SUNDAR K",
      meta: "2 months ago",
      quote: "Maithri electronics stafs given a good nice service...worth it for electric and electronic items...",
    },
    {
      name: "Ajay Shetty",
      meta: "4 months ago",
      quote: "Quality products, and friendly staff",
    },
    {
      name: "krishna kumara y",
      meta: "a year ago",
      quote: "Customer service is ultimate . Cheap and best quality materials available . Most recommended",
    },
    {
      name: "Karthikeya Mullunja Ramakrishna",
      meta: "Local Guide · 8 months ago",
      quote: "Good collection on atomberg ceiling fans. Competitive price matching. Good after sale service",
    },
    {
      name: "Geetha Kongot",
      meta: "a year ago",
      quote: "Recently brought high speed wall fan from here...perfect match for our requirements, they advised the best model for our hall size...it was nice experience there...",
    },
    {
      name: "Shravan Saliyan",
      meta: "a year ago",
      quote: "Good service and best quality product",
    },
    {
      name: "Amogha M",
      meta: "Local Guide · 2 years ago",
      quote: "The best electronics shop in Puttur. Shop has a lot of collections in everything from switches, BLDC fans, lights, holders to fancy show lights and everything in between! Items from alll the major brands are available at very competitive…",
    },
    {
      name: "Issac Luker",
      meta: "a year ago",
      quote: "Very good service and good product range of all good brands",
    },
  ];

  const reviewCard = document.getElementById("reviewSpotlight");
  const reviewBody = document.getElementById("reviewBody");
  const reviewQuote = document.getElementById("reviewQuote");
  const reviewAvatar = document.getElementById("reviewAvatar");
  const reviewName = document.getElementById("reviewName");
  const reviewTime = document.getElementById("reviewTime");
  const reviewProgressBar = document.getElementById("reviewProgressBar");
  const reviewPrev = document.getElementById("reviewPrev");
  const reviewNext = document.getElementById("reviewNext");

  if (reviewCard && reviewBody && reviewQuote && GOOGLE_REVIEWS.length > 0) {
    const REVIEW_MS = 8500;

    let reviewIdx = 0;
    let activeAnim = null;
    let isHovered = false;
    let isSliding = false;
    let touchStartX = null;
    let elapsedMs = 0;
    let lastFrameTime = null;

    const getInitial = (name) => {
      const cleaned = name.replace(/^(DR\.?|MR\.?|MRS\.?|MS\.?)\s+/i, "").trim();
      return (cleaned[0] || name[0] || "G").toUpperCase();
    };

    function setProgress(ratio) {
      if (!reviewProgressBar) return;
      const clamped = Math.max(0, Math.min(1, ratio));
      reviewProgressBar.style.transform = `scaleX(${clamped})`;
    }

    function canTick() {
      const homeActive = document.getElementById("home")?.classList.contains("is-active");
      return !isHovered && !isSliding && !document.hidden && Boolean(homeActive);
    }

    function renderReview(idx) {
      const r = GOOGLE_REVIEWS[idx];
      reviewQuote.textContent = `“${r.quote}”`;
      if (reviewAvatar) reviewAvatar.textContent = getInitial(r.name);
      if (reviewName) reviewName.textContent = r.name;
      if (reviewTime) reviewTime.textContent = r.meta;
    }

    function goToReview(targetIdx, { dir = 1, animate = true } = {}) {
      const next = (targetIdx + GOOGLE_REVIEWS.length) % GOOGLE_REVIEWS.length;
      reviewIdx = next;
      elapsedMs = 0;
      lastFrameTime = null;
      setProgress(0);

      if (activeAnim) {
        activeAnim.cancel();
        activeAnim = null;
      }

      if (!animate || typeof reviewBody.animate !== "function") {
        isSliding = false;
        reviewBody.style.transform = "";
        reviewBody.style.opacity = "";
        renderReview(reviewIdx);
        return;
      }

      isSliding = true;
      const exitX = dir >= 0 ? -56 : 56;
      const enterX = dir >= 0 ? 56 : -56;

      // Next (dir = 1): slide out left, enter smoothly from right. Prev (dir = -1): vice versa.
      const exitAnim = reviewBody.animate(
        [
          { transform: "translateX(0px)", opacity: 1 },
          { transform: `translateX(${exitX}px)`, opacity: 0 },
        ],
        { duration: 280, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }
      );
      activeAnim = exitAnim;

      exitAnim.onfinish = () => {
        if (activeAnim !== exitAnim) return;
        renderReview(reviewIdx);
        const enterAnim = reviewBody.animate(
          [
            { transform: `translateX(${enterX}px)`, opacity: 0 },
            { transform: "translateX(0px)", opacity: 1 },
          ],
          { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
        );
        activeAnim = enterAnim;
        enterAnim.onfinish = () => {
          if (activeAnim !== enterAnim) return;
          enterAnim.cancel();
          activeAnim = null;
          reviewBody.style.transform = "";
          reviewBody.style.opacity = "";
          isSliding = false;
          lastFrameTime = null;
        };
      };
    }

    function tick(now) {
      if (canTick()) {
        if (lastFrameTime !== null) {
          elapsedMs += Math.min(now - lastFrameTime, 100);
          setProgress(elapsedMs / REVIEW_MS);
          if (elapsedMs >= REVIEW_MS) {
            goToReview(reviewIdx + 1, { dir: 1 });
          }
        }
        lastFrameTime = now;
      } else {
        lastFrameTime = null;
      }
      requestAnimationFrame(tick);
    }

    reviewPrev?.addEventListener("click", () => goToReview(reviewIdx - 1, { dir: -1 }));
    reviewNext?.addEventListener("click", () => goToReview(reviewIdx + 1, { dir: 1 }));

    reviewCard.addEventListener("mouseenter", () => {
      isHovered = true;
      lastFrameTime = null;
    });
    reviewCard.addEventListener("mouseleave", () => {
      isHovered = false;
      lastFrameTime = null;
    });
    reviewCard.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0]?.clientX ?? null;
    }, { passive: true });
    reviewCard.addEventListener("touchend", (e) => {
      if (touchStartX === null) return;
      const dx = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 40) {
        const dir = dx < 0 ? 1 : -1;
        goToReview(reviewIdx + dir, { dir });
      }
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      lastFrameTime = null;
    });
    window.addEventListener("hashchange", () => {
      elapsedMs = 0;
      lastFrameTime = null;
      setProgress(0);
    });

    renderReview(0);
    setProgress(0);
    requestAnimationFrame(tick);
  }
})();
