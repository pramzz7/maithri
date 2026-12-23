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
  // Subtle Scroll Reveal + Desktop Hero Spotlight
  // --------------------------------------------------------------------------
  const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));
  let revealObserver = null;

  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-revealed"));
  }

  function revealVisibleInActivePage() {
    const activePage = document.querySelector(".page.is-active");
    if (!activePage) return;
    activePage.querySelectorAll("[data-reveal]").forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 1.05 || !revealObserver) {
        el.classList.add("is-revealed");
        revealObserver?.unobserve(el);
      }
    });
  }

  // Initial reveal on first paint
  requestAnimationFrame(revealVisibleInActivePage);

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
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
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
  // Popular Search Chips & Contact Form Quick Templates
  // --------------------------------------------------------------------------
  document.querySelectorAll("[data-quick-search]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const q = chip.getAttribute("data-quick-search") || "";
      if (productSearch) {
        productSearch.value = q;
        setActiveFilterPill("all");
        applyProductFilter();
        highlightMatches(q);
      }
    });
  });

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
  // Interactive Quick Electrical Helper (Light tone, Fan size, Pump type)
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

  // Live Kelvin Bulb Tone Demo
  const TONE_DATA = {
    warm: {
      title: "Warm White (3000K)",
      desc: "Cozy golden glow — best for bedrooms, dining rooms, pooja areas & decorative lights.",
      wa: "Hello, please suggest Warm White (3000K) LED lights.",
    },
    neutral: {
      title: "Neutral White (4000K)",
      desc: "Balanced daylight warmth — ideal for living rooms, kitchens, offices & showrooms.",
      wa: "Hello, please suggest Neutral White (4000K) LED lights.",
    },
    cool: {
      title: "Cool Daylight (6500K)",
      desc: "Crisp bright white — great for study rooms, workshops, shops & outdoor flood lights.",
      wa: "Hello, please suggest Cool Daylight (6500K) LED lights.",
    },
  };

  const bulbDemo = document.getElementById("bulbDemo");
  const bulbResult = document.getElementById("bulbResult");
  document.querySelectorAll("[data-tone-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tone = btn.getAttribute("data-tone-btn") || "warm";
      const data = TONE_DATA[tone];
      if (!data || !bulbDemo || !bulbResult) return;
      bulbDemo.setAttribute("data-tone", tone);
      document.querySelectorAll("[data-tone-btn]").forEach((b) => b.classList.toggle("is-active", b === btn));
      bulbResult.querySelector("strong").textContent = data.title;
      bulbResult.querySelector("span").textContent = data.desc;
      document.getElementById("bulbWaLink").href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(data.wa)}`;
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

  // Pump Selector
  const PUMP_DATA = {
    overhead: {
      title: "Recommended: Domestic water pump",
      desc: "Self-priming monoblock or centrifugal pumps for smooth everyday tank filling.",
      wa: "Hello, please suggest a domestic water pump for my home tank.",
    },
    borewell: {
      title: "Recommended: Submersible pump",
      desc: "Quiet, submerged pumping engineered for deep borewells and open wells.",
      wa: "Hello, please suggest a submersible pump for my well/borewell.",
    },
    pressure: {
      title: "Recommended: Pressure booster pump",
      desc: "Steady, strong water flow for showers, top-floor bathrooms & solar heaters.",
      wa: "Hello, please suggest a pressure booster pump for my home.",
    },
    farm: {
      title: "Recommended: Slurry / Agricultural pump",
      desc: "Rugged pumps built for farms, irrigation, plantations & heavy-duty industrial use.",
      wa: "Hello, please suggest a farm/agricultural or slurry pump.",
    },
  };

  const pumpResult = document.getElementById("pumpResult");
  document.querySelectorAll("[data-pump-use]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-pump-use") || "overhead";
      const data = PUMP_DATA[key];
      if (!data || !pumpResult) return;
      document.querySelectorAll("[data-pump-use]").forEach((b) => b.classList.toggle("is-active", b === btn));
      pumpResult.querySelector("strong").textContent = data.title;
      pumpResult.querySelector("span").textContent = data.desc;
      document.getElementById("pumpWaLink").href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(data.wa)}`;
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
})();
