
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function go(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  function clearHash() {
    if (location.hash) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      var id = link.getAttribute("href").slice(1);
      if (!id || !document.getElementById(id)) return;
      e.preventDefault();
      go(id);
      clearHash();
    });
  });


  var revealEls = Array.prototype.slice.call(
    document.querySelectorAll(".photo, .eyebrow, .hero h1, .hero .lede, .actions, section h2, .sub-title, .job, .tile, .skill-card, .free-card")
  );
  document.querySelectorAll(".skill-card .tags").forEach(function (ul) {
    Array.prototype.forEach.call(ul.children, function (li, i) { li.style.setProperty("--i", i); });
  });
  revealEls.forEach(function (el) {
    el.classList.add("reveal");

    var sibs = Array.prototype.filter.call(el.parentNode.children, function (n) { return n.classList.contains("reveal") || revealEls.indexOf(n) > -1; });
    var i = sibs.indexOf(el);
    if (el.closest(".free, .info, .skill-cards") && i > 0) el.style.transitionDelay = Math.min(i, 3) * 110 + "ms";
  });

  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
  
          (function (el) { setTimeout(function () { el.style.transitionDelay = ""; }, 1300); })(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }


  var navLinks = Array.prototype.slice.call(document.querySelectorAll("nav ul a[href^='#']"));
  var targets = navLinks
    .map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); })
    .filter(Boolean);
  var ticking = false;
  var lastActive = null;

  function updateActive() {
    ticking = false;
    var line = 52 + 24; 
    var current = null;

    targets.forEach(function (t, i) {

      var early = parseInt(navLinks[i].getAttribute("data-early"), 10) || 0;
      if (t.getBoundingClientRect().top <= line + early) current = t;
    });


    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = targets[targets.length - 1];
    }

    navLinks.forEach(function (a) {
      var on = current && a.getAttribute("href") === "#" + current.id;
      a.classList.toggle("active", !!on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });

    var activeLink = document.querySelector("nav ul a.active");
    var row = activeLink && activeLink.closest("ul");
    if (activeLink && row && row.scrollWidth > row.clientWidth && activeLink !== lastActive) {
      var left = activeLink.parentNode.offsetLeft - (row.clientWidth - activeLink.offsetWidth) / 2;
      row.scrollTo({ left: Math.max(0, left), behavior: reduce ? "auto" : "smooth" });
    }
    lastActive = activeLink;
  }

  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateActive); }
  }, { passive: true });
  window.addEventListener("resize", updateActive);
  window.addEventListener("load", updateActive);
  updateActive();


  if (location.hash.length > 1) {
    var id = decodeURIComponent(location.hash.slice(1));
    window.addEventListener("load", function () {
      go(id);
      clearHash();
    });
  }
})();


(function () {
  var nav = document.querySelector("nav");
  var btn = nav.querySelector(".nav-toggle");
  function setOpen(open) {
    nav.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Menu");
  }
  btn.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
  nav.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); btn.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (nav.classList.contains("open") && !nav.contains(e.target)) setOpen(false);
  });
  window.matchMedia("(min-width: 641px)").addEventListener("change", function (e) { if (e.matches) setOpen(false); });
})();



(function () {
  var dialog = document.getElementById("modal");
  if (!dialog || typeof dialog.showModal !== "function") return;

  var panel = dialog.querySelector(".modal-panel");
  var content = dialog.querySelector(".modal-content");
  var slots = {
    meta: document.getElementById("modal-meta"),
    title: document.getElementById("modal-title"),
    subtitle: document.getElementById("modal-sub"),
    body: document.getElementById("modal-body")
  };
  var root = document.documentElement;
  var returnFocus = null;
  var closing = false;
  var pressStartedOnBackdrop = false;

  function fill(slot, value) {
    slot.textContent = "";
    if (value == null || value === "") return;
    if (typeof value === "string") slot.innerHTML = value;
    else slot.appendChild(value);
  }

  function open(opts) {
    if (dialog.open) return;
    opts = opts || {};

    slots.title.textContent = opts.title || "";
    fill(slots.meta, opts.meta);
    fill(slots.subtitle, opts.subtitle);
    fill(slots.body, opts.body);

    var accent = opts.accent || {};
    ["c1", "c2"].forEach(function (k) {
      if (accent[k]) panel.style.setProperty("--" + k, accent[k]);
      else panel.style.removeProperty("--" + k);
    });

    returnFocus = opts.returnFocus || document.activeElement;
    closing = false;
    content.scrollTop = 0;
    root.classList.add("modal-open");
    dialog.showModal();

  
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (dialog.open && !closing) dialog.classList.add("is-open");
      });
    });
  }

  function close() {
    if (!dialog.open || closing) return;
    closing = true;
    dialog.classList.remove("is-open");

    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      panel.removeEventListener("transitionend", onEnd);
      if (dialog.open) dialog.close();
    }
    function onEnd(e) {
      if (e.target === panel && e.propertyName === "opacity") finish();
    }

    var ms = parseFloat(getComputedStyle(panel).transitionDuration) * 1000 || 0;
    if (ms === 0) { finish(); return; }
    panel.addEventListener("transitionend", onEnd);
    setTimeout(finish, ms + 120); 
  }


  dialog.addEventListener("close", function () {
    dialog.classList.remove("is-open");
    root.classList.remove("modal-open");
    closing = false;
    if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  });

  dialog.addEventListener("cancel", function (e) { e.preventDefault(); close(); });


  dialog.addEventListener("mousedown", function (e) { pressStartedOnBackdrop = e.target === dialog; });
  dialog.addEventListener("click", function (e) {
    if (e.target.closest("[data-modal-close]") || (e.target === dialog && pressStartedOnBackdrop)) close();
  });


  function fromTrigger(t) {
    function part(name) { return t.querySelector("[data-modal-" + name + "]"); }
    var title = part("title"), sub = part("subtitle"), meta = part("meta"), body = part("body");
    var bodyClone = null;
    if (body) { bodyClone = body.cloneNode(true); bodyClone.removeAttribute("data-modal-body"); bodyClone.removeAttribute("hidden"); }
    return {
      title: title ? title.textContent.trim() : "",
      subtitle: sub ? sub.innerHTML : "",
      meta: meta ? meta.innerHTML : "",
      body: bodyClone,
      accent: { c1: t.style.getPropertyValue("--c1").trim(), c2: t.style.getPropertyValue("--c2").trim() },
      returnFocus: t.querySelector("button, [data-modal-focus]") || t
    };
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest("a")) return; 
    var trigger = e.target.closest("[data-modal]");
    if (!trigger) return;
    var sel = window.getSelection();
    if (sel && !sel.isCollapsed && trigger.contains(sel.anchorNode)) return;
    open(fromTrigger(trigger));
  });

  window.Modal = { open: open, close: close };
})();
