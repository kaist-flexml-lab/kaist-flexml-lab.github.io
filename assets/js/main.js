/* ==========================================================================
   FlexML Lab — site scripts
   --------------------------------------------------------------------------
   Small pieces, no dependencies:
   1. header hairline on scroll
   2. mobile navigation
   3. foldable lists (People page) — smooth height animation
   4. reveal-on-scroll (progressive: everything is visible without JS)
   5. the homepage wordmark, on touch screens (tap to unfold the full name)
   6. publications search + year filter
   ========================================================================== */

(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------------------------------------------------------- header state */

  const header = document.querySelector(".site-header");
  if (header) {
    const sync = () => header.classList.toggle("scrolled", window.scrollY > 8);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
  }

  /* ------------------------------------------------------- mobile navigation */

  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (toggle && nav) {
    const mobileNav = window.matchMedia("(max-width: 720px)");
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("open", open);
      // Closing links leave keyboard navigation immediately, while CSS
      // finishes the visual transition. Desktop links always stay active.
      nav.inert = mobileNav.matches && !open;
    };
    setOpen(false);
    mobileNav.addEventListener("change", () => setOpen(false));
    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("click", (event) => {
      if (nav.classList.contains("open") && !event.target.closest(".site-header, #site-nav")) {
        setOpen(false);
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------- fold lists */

  // A fold is a .fold-toggle button followed by a [aria-controls] body.
  // CSS collapses the body when html.js is present; the height itself is
  // animated here so lists of any size open and close smoothly.
  document.querySelectorAll(".fold-toggle").forEach((foldToggle) => {
    const body = document.getElementById(foldToggle.getAttribute("aria-controls"));
    if (!body) return;

    const setOpen = (open) => {
      if (open) {
        body.style.height = `${body.scrollHeight}px`;
        const settle = (event) => {
          if (event.propertyName !== "height") return;
          body.style.height = "auto";
          body.removeEventListener("transitionend", settle);
        };
        body.addEventListener("transitionend", settle);
      } else {
        if (!body.style.height || body.style.height === "auto") {
          body.style.height = `${body.scrollHeight}px`;
          void body.offsetHeight; // flush, so the collapse starts from a pixel value
        }
        body.style.height = "0px";
      }
      foldToggle.classList.toggle("open", open);
      foldToggle.setAttribute("aria-expanded", String(open));
      body.inert = !open;
    };

    setOpen(false); // lists start folded
    foldToggle.addEventListener("click", () => {
      setOpen(foldToggle.getAttribute("aria-expanded") !== "true");
    });
  });

  /* ------------------------------------------------------- reveal on scroll */

  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if (reveals.length) {
    if (!("IntersectionObserver" in window) || reduceMotion.matches) {
      reveals.forEach((el) => el.classList.add("in"));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("in");
              observer.unobserve(entry.target);
            }
          }
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
      );
      reveals.forEach((el) => observer.observe(el));
    }
  }

  /* ------------------------------------------------------- wordmark unfold */

  // The hero wordmark unfolds to the full lab name on hover (pure CSS). On
  // touch screens there is no hover, so a tap toggles the same unfolded state.
  const heroName = document.querySelector(".hero-name");
  if (heroName && window.matchMedia("(hover: none)").matches) {
    heroName.addEventListener("click", () => heroName.classList.toggle("open"));
  }

  /* ------------------------------------------------- publications filter */

  const search = document.getElementById("pub-search");
  const yearSelect = document.getElementById("pub-year");
  if (search && yearSelect) {
    const pubs = Array.from(document.querySelectorAll(".pub"));
    const groups = Array.from(document.querySelectorAll(".year-group"));
    const clear = document.getElementById("pub-clear");
    const empty = document.getElementById("pub-empty");
    const reset = document.getElementById("pub-reset");

    const params = new URLSearchParams(window.location.search);
    if (params.get("q")) search.value = params.get("q");
    const requestedYear = params.get("year") || "all";
    if (Array.from(yearSelect.options).some((o) => o.value === requestedYear)) {
      yearSelect.value = requestedYear;
    }

    const apply = () => {
      const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;

      for (const pub of pubs) {
        const matches =
          (yearSelect.value === "all" || pub.dataset.year === yearSelect.value) &&
          terms.every((term) => pub.dataset.search.includes(term));
        pub.hidden = !matches;
        if (matches) shown += 1;
      }

      for (const group of groups) {
        const visibleCount = group.querySelectorAll(".pub:not([hidden])").length;
        group.hidden = visibleCount === 0;
      }

      clear.hidden = terms.length === 0 && yearSelect.value === "all";
      empty.hidden = shown !== 0;

      const next = new URLSearchParams();
      if (search.value.trim()) next.set("q", search.value.trim());
      if (yearSelect.value !== "all") next.set("year", yearSelect.value);
      history.replaceState(null, "", window.location.pathname + (next.size ? `?${next}` : ""));
    };

    search.addEventListener("input", apply);
    yearSelect.addEventListener("change", apply);
    clear.addEventListener("click", () => {
      search.value = "";
      yearSelect.value = "all";
      apply();
      search.focus();
    });
    reset?.addEventListener("click", () => {
      search.value = "";
      yearSelect.value = "all";
      apply();
      search.focus();
    });

    apply();
  }
})();
