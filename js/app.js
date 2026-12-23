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
    if (header) header.classList.toggle("scrolled", y > 16);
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

  function syncQuoteUI() {
    const totalItems = quoteList.reduce((sum, item) => sum + item.qty, 0);

    document.querySelectorAll("[data-list-count]").forEach((el) => {
      el.textContent = String(totalItems);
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
    syncQuoteUI();
  }

  function updateQty(name, delta) {
    quoteList = quoteList
      .map((i) => (i.name === name ? { ...i, qty: i.qty + delta } : i))
      .filter((i) => i.qty > 0);
    saveQuoteList();
    syncQuoteUI();
  }

  function removeItem(name) {
    quoteList = quoteList.filter((i) => i.name !== name);
    saveQuoteList();
    syncQuoteUI();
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
})();
