// Beam sales page. No dependencies and no eval; all text goes in through textContent.
(function () {
  "use strict";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- Theme ----------
  const THEMES = ["light", "dark", "system"];
  function applyTheme(t) {
    if (!THEMES.includes(t)) t = "system";
    root.dataset.theme = t;
    $$("[data-set-theme]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setTheme === t)));
  }
  let saved = "system";
  try { saved = localStorage.getItem("beam-theme") || "system"; } catch (_) { /* storage blocked */ }
  applyTheme(saved);

  // ---------- Visibility tracking (pauses loops that are off screen) ----------
  const seen = new WeakMap();
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => entries.forEach((e) => {
        seen.set(e.target, e.isIntersecting);
        const cb = e.target.__onShow;
        if (e.isIntersecting && cb) { e.target.__onShow = null; cb(); }
      }), { rootMargin: "0px 0px -10% 0px" })
    : null;
  const watch = (el) => { if (io && el) io.observe(el); };
  const onScreen = (el) => !io || !el || (seen.get(el) === true && !document.hidden);
  const once = (el, cb) => { if (!el) return; if (!io) return cb(); el.__onShow = cb; io.observe(el); };
  // Wait until the element is on screen (polling is cheap and works when observers are throttled).
  async function untilVisible(el) { while (!onScreen(el)) await sleep(250); }

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(root.dataset.theme);
    $$("[data-set-theme]").forEach((b) => b.addEventListener("click", () => {
      applyTheme(b.dataset.setTheme);
      try { localStorage.setItem("beam-theme", b.dataset.setTheme); } catch (_) {}
    }));
    setUpScroll();
    setUpHeroParallax();
    setUpDemo();
    setUpCounters();
    setUpTilt();
    setUpSpotlight();
    setUpStream();
    setUpFlow();
    setUpDesk();
    setUpTabs();
    setUpCode();
    setUpMarquee();
    setUpPlatform();
    setUpPlayground();
    setUpShortcuts();
    setUpDownloads();
    setUpFormatter();
    setUpVoiceScreen();
    setUpTour();
    setUpCopyButtons();
    setUpReveal();
    Stats.init();
  });

  // ---------- Scroll: progress bar, nav shadow, active link, buy bar ----------
  function setUpScroll() {
    const bar = $("#progress");
    const nav = $(".nav-wrap");
    const buy = $("#buybar");
    const heroCta = $(".cta-row");
    const card = $(".price-card");
    const final = $(".final");
    const links = $$(".nav-links a");
    const sections = $$("main section[id]");
    const vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    let lastShow = null, lastActive = null;
    const sync = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")";
      if (nav) nav.classList.toggle("scrolled", scrollY > 8);
      let active = null;
      for (const s of sections) if (s.getBoundingClientRect().top < innerHeight * 0.4) active = s.id;
      if (active !== lastActive) {
        lastActive = active;
        links.forEach((a) => {
          const on = a.getAttribute("href") === "#" + active;
          a.classList.toggle("active", on);
          if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
      }
      if (buy && heroCta) {
        const show = heroCta.getBoundingClientRect().bottom < 0 && !vis(card) && !vis(final);
        if (show !== lastShow) {
          lastShow = show;
          buy.classList.toggle("show", show);
          buy.setAttribute("aria-hidden", String(!show));
          buy.querySelector("a").tabIndex = show ? 0 : -1;
        }
      }
    };
    addEventListener("scroll", sync, { passive: true });
    addEventListener("resize", sync);
    sync();
  }

  // ---------- Hero: floating icons follow the pointer ----------
  function setUpHeroParallax() {
    const hero = $(".hero");
    if (!hero || reduce || !finePointer) return;
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      hero.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    hero.addEventListener("pointerleave", () => { hero.style.setProperty("--mx", "0"); hero.style.setProperty("--my", "0"); });
  }

  // ---------- Demo launcher ----------
  const T = (glyph, tint) => ({ glyph, tint });
  const ITEMS = [
    { title: "Safari", acc: "Application", icon: T("◎", "t-blue"), k: "safari browser web", toast: "Opening Safari" },
    { title: "Slack", acc: "Application", icon: T("#", "t-purple"), k: "slack chat", toast: "Opening Slack" },
    { title: "System Settings", acc: "Application", icon: T("⚙", "t-gray"), k: "system settings preferences", toast: "Opening System Settings" },
    { title: "Terminal", acc: "Application", icon: T(">_", "t-gray"), k: "terminal shell", toast: "Opening Terminal" },
    { title: "Visual Studio Code", acc: "Application", icon: T("⟨⟩", "t-blue"), k: "vsc vscode code editor", toast: "Opening Visual Studio Code" },
    { title: "Clipboard History", acc: "@clip", icon: T("⎘", "t-orange"), k: "clipboard history paste copy", toast: "Showing everything you copied" },
    { title: "Search Files", acc: "@file", icon: T("⌕", "t-cyan"), k: "files search find spotlight", toast: "Searching files" },
    { title: "Emoji & Symbols", acc: "@emoji", icon: T("☺", "t-yellow"), k: "emoji symbols", toast: "Opening emoji" },
    { title: "Kill Process", acc: "@kill", icon: T("✕", "t-pink"), k: "kill process quit force", toast: "Listing processes" },
    { title: "Ask AI", acc: "@ai", icon: T("✦", "t-purple"), k: "ai ask chat claude gpt gemini", toast: "Asking your AI model" },
    { title: "Dictionary", acc: "@define", icon: T("Aa", "t-brown"), k: "define dictionary word", toast: "Opening the dictionary" },
    { title: "Search Menu Items", acc: "@menu", icon: T("☰", "t-gray"), k: "menu items", toast: "Searching menus" },
    { title: "Automations", acc: "@auto", icon: T("⚡", "t-green"), k: "automations auto workflow", toast: "Opening automations" },
    { title: "Left Half", acc: "⌃⌥←", icon: T("◧", "t-purple"), k: "left half window tile", toast: "Window moved to the left half" },
    { title: "Right Half", acc: "⌃⌥→", icon: T("◨", "t-purple"), k: "right half window tile", toast: "Window moved to the right half" },
    { title: "Maximize", acc: "⌃⌥↩", icon: T("▣", "t-purple"), k: "maximize window full", toast: "Window maximised" },
    { title: "Toggle Hidden Files", acc: "System", icon: T("◌", "t-gray"), k: "hidden files show finder toggle", toast: "Hidden files are now visible" },
    { title: "Keep Awake", acc: "System", icon: T("☕", "t-orange"), k: "caffeinate awake sleep", toast: "Your Mac will stay awake" },
    { title: "Lock Screen", acc: "System", icon: T("🔒", "t-gray"), k: "lock screen", toast: "Locking your Mac" },
    { title: "Toggle Dark Mode", acc: "System", icon: T("◐", "t-purple"), k: "dark mode appearance", run: "theme" },
  ];
  const AT = ITEMS.filter((i) => i.acc.startsWith("@"));
  const DEFS = {
    serendipity: "the occurrence of events by chance in a happy or beneficial way.",
    beam: "a ray or shaft of light; to shine brightly.",
    launcher: "a person or thing that launches something.",
  };

  function score(item, q) {
    const hay = (item.title + " " + item.k).toLowerCase();
    if (item.title.toLowerCase().startsWith(q)) return 4;
    if (hay.includes(q)) return 3;
    if (hay.split(/\s+/).some((w) => w.startsWith(q))) return 2;
    const title = item.title.toLowerCase();
    let i = 0;
    for (const ch of title) if (ch === q[i]) i++;
    return i === q.length ? 1 : 0;
  }

  // Tiny arithmetic parser: + - * / ^ ( ) and decimals. No eval.
  function calc(src) {
    const s = src.replace(/\s+/g, "");
    if (!/^[0-9+\-*/^().]+$/.test(s) || !/[0-9]/.test(s) || s.length > 40) return null;
    let p = 0;
    const num = () => { const m = /^\d*\.?\d+/.exec(s.slice(p)); if (!m) throw 0; p += m[0].length; return parseFloat(m[0]); };
    const atom = () => {
      if (s[p] === "-") { p++; return -atom(); }
      if (s[p] === "(") { p++; const v = expr(); if (s[p++] !== ")") throw 0; return v; }
      return num();
    };
    const pow = () => { let v = atom(); while (s[p] === "^") { p++; v = Math.pow(v, atom()); } return v; };
    const term = () => { let v = pow(); while (s[p] === "*" || s[p] === "/") { const o = s[p++]; const r = pow(); v = o === "*" ? v * r : v / r; } return v; };
    const expr = () => { let v = term(); while (s[p] === "+" || s[p] === "-") { const o = s[p++]; const r = term(); v = o === "+" ? v + r : v - r; } return v; };
    try { const v = expr(); return p === s.length && Number.isFinite(v) ? v : null; } catch (_) { return null; }
  }

  // Unit conversion, like Beam's: "5 km to mi", "100 f in c", "2 lb to kg", "1.5 gb to mb".
  const UNITS = {
    km: ["length", 1000, "km"], m: ["length", 1, "m"], cm: ["length", 0.01, "cm"], mm: ["length", 0.001, "mm"], mi: ["length", 1609.344, "mi"], miles: ["length", 1609.344, "mi"], ft: ["length", 0.3048, "ft"], in: ["length", 0.0254, "in"], yd: ["length", 0.9144, "yd"],
    kg: ["mass", 1, "kg"], g: ["mass", 0.001, "g"], lb: ["mass", 0.45359237, "lb"], lbs: ["mass", 0.45359237, "lb"], oz: ["mass", 0.028349523125, "oz"],
    l: ["volume", 1, "L"], ml: ["volume", 0.001, "ml"], cup: ["volume", 0.2365882365, "cups"], cups: ["volume", 0.2365882365, "cups"], gal: ["volume", 3.785411784, "gal"],
    b: ["data", 1, "B"], kb: ["data", 1e3, "KB"], mb: ["data", 1e6, "MB"], gb: ["data", 1e9, "GB"], tb: ["data", 1e12, "TB"],
    s: ["time", 1, "s"], min: ["time", 60, "min"], h: ["time", 3600, "h"], hr: ["time", 3600, "h"], day: ["time", 86400, "days"], days: ["time", 86400, "days"], week: ["time", 604800, "weeks"], weeks: ["time", 604800, "weeks"],
    c: ["temp", 0, "°C"], f: ["temp", 0, "°F"], k: ["temp", 0, "K"],
  };
  function convert(q) {
    const m = /^(-?\d+(?:\.\d+)?)\s*([a-z]+)\s+(?:to|in|as)\s+([a-z]+)$/.exec(q);
    if (!m) return null;
    const v = parseFloat(m[1]), a = UNITS[m[2]], b = UNITS[m[3]];
    if (!a || !b || a[0] !== b[0] || m[1].length > 12) return null;
    let r;
    if (a[0] === "temp") {
      const c = m[2] === "c" ? v : m[2] === "f" ? (v - 32) * 5 / 9 : v - 273.15;
      r = m[3] === "c" ? c : m[3] === "f" ? c * 9 / 5 + 32 : c + 273.15;
    } else r = v * a[1] / b[1];
    const fmt = (n) => Number(n.toPrecision(6)).toLocaleString(undefined, { maximumFractionDigits: 4 });
    return { from: fmt(v) + " " + a[2], to: fmt(r) + " " + b[2] };
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function setUpDemo() {
    const input = $("#demo-input");
    const list = $("#demo-results");
    const toastEl = $("#demo-toast");
    const demo = $("#demo");
    if (!input || !list) return;
    let rows = [];      // selectable result objects in display order
    let sel = 0;
    let user = false;   // the visitor took over: stop auto-play
    let toastTimer = null;

    const toast = (msg) => {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
    };

    const row = (item, idx) => {
      const li = el("li", idx === sel ? "sel" : "");
      li.dataset.idx = String(idx);
      li.appendChild(el("span", "tile " + item.icon.tint, item.icon.glyph));
      li.appendChild(el("span", "title", item.title));
      if (item.sub) li.appendChild(el("span", "sub", item.sub));
      li.appendChild(el("span", "acc", item.acc));
      return li;
    };

    const paintSelection = () => $$("li[data-idx]", list).forEach((li) => li.classList.toggle("sel", Number(li.dataset.idx) === sel));

    function render() {
      const raw = input.value;
      const q = raw.trim().toLowerCase();
      list.replaceChildren();
      rows = [];
      sel = 0;
      const head = (t) => list.appendChild(el("li", "section-h", t));
      const addRows = (items) => items.forEach((it) => { list.appendChild(row(it, rows.length)); rows.push(it); });

      if (!q) { head("Suggestions"); addRows([ITEMS[0], ITEMS[5], ITEMS[9], ITEMS[13], ITEMS[16]]); return; }
      if (q.startsWith("@")) {
        const w = q.slice(1);
        head("Extensions");
        const hits = AT.filter((i) => !w || i.acc.slice(1).startsWith(w) || i.title.toLowerCase().startsWith(w));
        addRows((hits.length ? hits : AT).slice(0, 6));
        return;
      }
      const conv = convert(q);
      if (conv) {
        const li = el("li", "answer");
        li.appendChild(el("span", "sub", conv.from + " ="));
        li.appendChild(el("b", null, conv.to));
        li.appendChild(el("span", "sub", "↵ copies the answer"));
        list.appendChild(li);
        rows.push({ copy: conv.to, toast: "Copied " + conv.to + " to your clipboard" });
        return;
      }
      const math = calc(q.replace(/^=/, ""));
      if (math !== null && /[+\-*/^]/.test(q)) {
        const li = el("li", "answer");
        li.appendChild(el("span", "sub", q.replace(/^=\s*/, "") + " ="));
        li.appendChild(el("b", null, Number(math.toFixed(10)).toLocaleString()));
        li.appendChild(el("span", "sub", "↵ copies the answer"));
        list.appendChild(li);
        const answer = String(Number(math.toFixed(10)));
        rows.push({ copy: answer, toast: "Copied " + Number(answer).toLocaleString() + " to your clipboard" });
        return;
      }
      const def = /^(define|d|dict)\s+([a-z]+)$/.exec(q);
      if (def) {
        const li = el("li", "answer");
        li.appendChild(el("b", null, def[2]));
        const meaning = DEFS[def[2]];
        li.appendChild(el("span", "sub", meaning || "↵ looks it up on the web. Beam uses your Mac's dictionary, offline."));
        list.appendChild(li);
        rows.push(meaning ? { copy: def[2] + ": " + meaning, toast: "Copied the definition to your clipboard" }
                          : { web: "define " + def[2], toast: "Looking it up on the web" });
        return;
      }
      const scored = ITEMS.map((it) => [score(it, q), it]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]);
      const strong = scored.some((x) => x[0] >= 2);
      const ranked = scored.filter((x) => !strong || x[0] >= 2).map((x) => x[1]).slice(0, 5);
      const typed = raw.trim();
      const fallbacks = [
        { title: "Ask AI", sub: typed, acc: "Tab", icon: T("✦", "t-purple"), toast: "Asking your AI model" },
        { title: "Search Files", sub: typed, acc: "@file", icon: T("⌕", "t-cyan"), toast: "Searching files" },
        { title: "Search the Web", sub: typed, acc: "Browser", icon: T("◎", "t-blue"), web: typed, toast: "Searching the web in a new tab" },
      ];
      head(ranked.length ? "Results" : "Use “" + typed + "” with…");
      addRows(ranked.length ? ranked.concat(fallbacks.slice(0, 1)) : fallbacks);
    }

    // Runs what a browser can really do (copy, web search, theme); Mac-only actions describe what Beam does.
    const open = async () => {
      const r = rows[sel];
      if (!r) return;
      if (r.run === "theme") {
        const dark = root.dataset.theme === "dark" || (root.dataset.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
        const next = dark ? "light" : "dark";
        applyTheme(next);
        try { localStorage.setItem("beam-theme", next); } catch (_) { /* storage blocked */ }
        toast("Switched to " + next + " mode");
        return;
      }
      if (r.web) {
        const q = r.web.slice(0, 200);
        window.open("https://duckduckgo.com/?q=" + encodeURIComponent(q), "_blank", "noopener,noreferrer");
        toast(r.toast);
        return;
      }
      if (r.copy) {
        try { await navigator.clipboard.writeText(r.copy); toast(r.toast); }
        catch (_) { toast(r.copy); }
        return;
      }
      if (r.toast) toast(r.toast + " on your Mac");
    };
    const takeOver = () => { user = true; $$(".demo-hints button").forEach((b) => b.classList.remove("on")); };

    input.addEventListener("input", () => { takeOver(); render(); });
    input.addEventListener("pointerdown", takeOver);
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        takeOver();
        if (!rows.length) return;
        sel = (sel + (e.key === "ArrowDown" ? 1 : rows.length - 1)) % rows.length;
        paintSelection();
      } else if (e.key === "Enter") { e.preventDefault(); takeOver(); open(); }
      else if (e.key === "Escape") { takeOver(); input.value = ""; render(); }
    });
    list.addEventListener("click", (e) => {
      const li = e.target.closest("li[data-idx]");
      if (!li) return;
      takeOver();
      sel = Number(li.dataset.idx);
      paintSelection();
      open();
    });

    let typingRun = 0;
    async function typeOut(text, run) {
      for (let i = input.value.length; i > 0; i--) { if (run !== typingRun) return false; input.value = input.value.slice(0, -1); render(); await sleep(22); }
      for (let i = 1; i <= text.length; i++) { if (run !== typingRun) return false; input.value = text.slice(0, i); render(); await sleep(70); }
      return true;
    }
    $$(".demo-hints [data-q]").forEach((b) => b.addEventListener("click", async () => {
      takeOver();
      b.classList.add("on");
      const run = ++typingRun;
      await typeOut(b.dataset.q, run);
      input.focus({ preventScroll: true });
    }));

    render();
    if (reduce) return;
    // Auto-play: cycle through examples until the visitor interacts.
    (async () => {
      watch(demo);
      const script = ["saf", "@", "= 24*7+18", "5 km to mi", "define serendipity", "left half", "hidden files", ""];
      await sleep(1600);
      for (let n = 0; !user; n = (n + 1) % script.length) {
        await untilVisible(demo);
        if (user) break;
        const hint = $$(".demo-hints button").find((b) => b.dataset.q === script[n]);
        $$(".demo-hints button").forEach((b) => b.classList.toggle("on", b === hint));
        const run = ++typingRun;
        const ok = await typeOut(script[n], run);
        if (!ok || user) break;
        // Walk the selection down a row, like a real user would.
        await sleep(900);
        if (user) break;
        if (rows.length > 1) { sel = 1; paintSelection(); await sleep(700); sel = 0; paintSelection(); }
        await sleep(1500);
      }
    })();
  }

  // ---------- Count-up numbers ----------
  function setUpCounters() {
    $$(".count").forEach((c) => {
      const to = Number(c.dataset.to) || 0;
      if (reduce || to === 0) return;
      c.textContent = "0";
      once(c, () => {
        const start = performance.now(), dur = 1300;
        const step = () => {
          const t = Math.min(1, (performance.now() - start) / dur);
          c.textContent = String(Math.round(to * (1 - Math.pow(1 - t, 3))));
          if (t < 1) setTimeout(step, 16);
        };
        step();
      });
    });
  }

  // ---------- 3D tilt on screenshots ----------
  function setUpTilt() {
    if (reduce || !finePointer) return;
    $$(".tilt-wrap").forEach((wrap) => {
      const t = $(".tilt", wrap);
      if (!t) return;
      wrap.addEventListener("pointermove", (e) => {
        const r = wrap.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        t.style.setProperty("--ry", (x * 7).toFixed(2) + "deg");
        t.style.setProperty("--rx", (-y * 6).toFixed(2) + "deg");
      });
      wrap.addEventListener("pointerleave", () => { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); });
    });
  }

  // ---------- Spotlight that follows the pointer on cards ----------
  function setUpSpotlight() {
    if (!finePointer) return;
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest && e.target.closest(".card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--px", (e.clientX - r.left) + "px");
      card.style.setProperty("--py", (e.clientY - r.top) + "px");
    }, { passive: true });
  }

  // ---------- Quick AI: streaming replies from different models ----------
  function setUpStream() {
    const card = $("#stream-card"), q = $("#stream-q"), a = $("#stream-a"), chip = $("#model-chip");
    if (!card || !q || !a || !chip || reduce) return;
    const EXAMPLES = [
      { model: "Claude", q: "Make this friendlier: “Send me the report by 5.”", a: "Could you send the report over by 5? Thanks so much!" },
      { model: "GPT", q: "Translate to Spanish: “See you at the meeting.”", a: "Nos vemos en la reunión." },
      { model: "Gemini", q: "Shorten: “I wanted to reach out to follow up on our conversation.”", a: "Following up on our chat." },
      { model: "Llama · on this Mac", q: "Fix the grammar: “their going too the store tomorow”", a: "They're going to the store tomorrow." },
    ];
    watch(card);
    (async () => {
      for (let i = 0; ; i = (i + 1) % EXAMPLES.length) {
        await untilVisible(card);
        const ex = EXAMPLES[i];
        chip.classList.add("swap");
        await sleep(250);
        chip.textContent = ex.model;
        chip.classList.remove("swap");
        q.textContent = ex.q;
        a.textContent = "";
        await sleep(650);
        const words = ex.a.split(" ");
        for (let w = 0; w < words.length; w++) { a.textContent += (w ? " " : "") + words[w]; await sleep(85 + Math.random() * 80); }
        await sleep(2600);
      }
    })();
  }

  // ---------- Automation flow that runs itself ----------
  function setUpFlow() {
    const flow = $("#flow"), clip = $("#clip-text");
    if (!flow || !clip) return;
    const steps = $$(".flow-step", flow);
    const DIRTY = "https://shop.com/item?id=9&utm_source=news&fbclid=IwAR2x";
    const CLEAN = "https://shop.com/item?id=9";
    if (reduce) { steps.forEach((s) => s.classList.add("done")); clip.textContent = CLEAN; clip.classList.add("clean"); return; }
    watch(flow);
    (async () => {
      for (;;) {
        await untilVisible(flow);
        steps.forEach((s) => s.classList.remove("active", "done"));
        clip.textContent = DIRTY;
        clip.classList.remove("clean");
        await sleep(900);
        for (let i = 0; i < steps.length; i++) {
          steps[i].classList.add("active");
          await sleep(750);
          if (i === 1) { clip.textContent = CLEAN; }
          if (i === 3) { clip.classList.add("clean"); }
          steps[i].classList.remove("active");
          steps[i].classList.add("done");
          await sleep(200);
        }
        await sleep(2600);
      }
    })();
  }

  // ---------- Window snapping desktop ----------
  function setUpDesk() {
    const win = $("#win-a"), hud = $("#desk-hud"), keys = $("#keys"), desk = $(".desk");
    if (!win || !keys) return;
    const POS = {
      left: [0, 0, 50, 100], right: [50, 0, 50, 100], max: [0, 0, 100, 100], center: [17.5, 12, 65, 76],
      tl: [0, 0, 50, 50], br: [50, 50, 50, 50], third1: [0, 0, 33.34, 100], third3: [66.66, 0, 33.34, 100],
    };
    const buttons = $$(".keyrow", keys);
    let paused = 0;
    const go = (btn) => {
      const p = POS[btn.dataset.pos];
      if (!p) return;
      ["--x", "--y", "--w", "--h"].forEach((v, i) => win.style.setProperty(v, String(p[i])));
      buttons.forEach((b) => { b.classList.toggle("on", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
      if (hud) {
        hud.textContent = $("span", btn).textContent;
        hud.classList.remove("flash");
        void hud.offsetWidth; // restart the animation
        hud.classList.add("flash");
      }
    };
    buttons.forEach((b) => b.addEventListener("click", () => { paused = Date.now() + 7000; go(b); }));
    deskGo = (pos) => {
      const b = buttons.find((x) => x.dataset.pos === pos);
      if (!b) return false;
      paused = Date.now() + 9000;
      go(b);
      desk.classList.add("kbd-hit");
      setTimeout(() => desk.classList.remove("kbd-hit"), 350);
      return true;
    };
    go(buttons[0]);
    if (reduce) return;
    watch(desk);
    (async () => {
      let i = 0;
      for (;;) {
        await sleep(1700);
        await untilVisible(desk);
        if (Date.now() < paused) continue;
        i = (i + 1) % buttons.length;
        go(buttons[i]);
      }
    })();
  }

  // ---------- Tabs ----------
  function setUpTabs() {
    const tabs = $$('[role="tab"]');
    const select = (tab) => tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        select(next);
        next.focus();
      });
    });
  }

  // ---------- Code typewriter (types once when it scrolls into view) ----------
  function setUpCode() {
    const code = $("#code-type");
    if (!code || reduce) return;
    const full = code.textContent;
    const pre = code.parentElement;
    code.textContent = "";
    pre.classList.add("typing");
    once(pre, async () => {
      for (let i = 1; i <= full.length; i += 2) { code.textContent = full.slice(0, i); await sleep(14); }
      code.textContent = full;
      await sleep(1200);
      pre.classList.remove("typing");
    });
    // Safety net: if it never scrolls into view (e.g. printing), show the code anyway.
    setTimeout(() => { if (!code.textContent) { code.textContent = full; pre.classList.remove("typing"); } }, 20000);
  }

  // ---------- Marquee: duplicate once for a seamless loop ----------
  function setUpMarquee() {
    if (reduce) return;
    $$(".marquee-track").forEach((track) => Array.from(track.children).forEach((c) => {
      const copy = c.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.appendChild(copy);
    }));
  }

  let deskGo = null;

  // ---------- Playground ----------
  function setUpPlayground() {
    const tabs = $$(".play-tabs [role=tab]");
    if (!tabs.length) return;
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      Stats.event("playground", { tab: tab.id.replace("pt-", "") });
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
    setUpSnippets();
    setUpClipboard();
    setUpVoice();
    setUpLinkCleaner();
  }

  // Snippets: typing a keyword replaces it with its text, exactly like Beam's text expansion.
  function setUpSnippets() {
    const box = $("#snip-box"), keysEl = $("#snip-keys"), status = $("#snip-status");
    if (!box) return;
    const now = () => new Date();
    const SNIPS = [
      [";date", () => now().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), "today"],
      [";time", () => now().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }), "now"],
      [";shrug", () => "¯\\_(ツ)_/¯", "¯\\_(ツ)_/¯"],
      [";flip", () => "(╯°□°)╯︵ ┻━┻", "table flip"],
      [";thanks", () => "Thanks so much, I really appreciate it!", "reply"],
      [";addr", () => "221B Baker Street, London", "address"],
      [";meet", () => "Free for a quick call this week? Here's my calendar: cal.example.com/me", "meeting"],
    ];
    let count = 0;
    SNIPS.forEach(([k, , hint]) => {
      const b = el("button", null, k);
      b.type = "button";
      b.appendChild(el("span", null, hint));
      b.addEventListener("click", () => {
        box.focus();
        box.setRangeText(k, box.selectionStart, box.selectionEnd, "end");
        expand();
      });
      keysEl.appendChild(b);
    });
    function expand() {
      const pos = box.selectionStart;
      const before = box.value.slice(0, pos);
      for (const [k, make] of SNIPS) {
        if (before.endsWith(k)) {
          const text = make();
          box.setRangeText(text, pos - k.length, pos, "end");
          count++;
          status.textContent = count + (count === 1 ? " snippet" : " snippets") + " expanded · last: " + k;
          box.classList.remove("flash"); void box.offsetWidth; box.classList.add("flash");
          const btn = $$("button", keysEl).find((b) => b.firstChild.textContent === k);
          if (btn) btn.classList.add("used");
          Stats.event("snippet", { key: k });
          return;
        }
      }
    }
    box.addEventListener("input", (e) => { if (e.inputType && e.inputType.startsWith("insert")) expand(); });
  }

  // Clipboard history: remembers what you copy on this page (in memory only).
  function setUpClipboard() {
    const list = $("#clip-list"), q = $("#clip-q");
    if (!list) return;
    const items = [];
    let sel = 0;
    const kindOf = (t) => /^#[0-9a-f]{3,8}$/i.test(t) ? "colour" : /^https?:\/\//i.test(t) ? "link" : /^(ssh|git|npm|brew|cd|ls|sudo) /.test(t) ? "command" : "text";
    const glyph = { colour: "", link: "🔗", command: ">_", text: "¶" };
    const ago = (d) => { const s = Math.round((Date.now() - d) / 1000); return s < 5 ? "just now" : s < 60 ? s + "s ago" : Math.round(s / 60) + "m ago"; };
    function add(text) {
      const t = String(text || "").trim().slice(0, 500);
      if (!t) return;
      const i = items.findIndex((x) => x.text === t);
      if (i >= 0) items.splice(i, 1);
      items.unshift({ text: t, at: Date.now(), kind: kindOf(t) });
      if (items.length > 30) items.pop();
      sel = 0;
      render();
      Stats.event("clipboard");
    }
    function render() {
      const term = q.value.trim().toLowerCase();
      const shown = items.filter((x) => !term || x.text.toLowerCase().includes(term));
      list.replaceChildren();
      if (!shown.length) {
        list.appendChild(el("li", "empty", items.length ? "Nothing matches." : "Nothing yet. Copy something on this page."));
        return;
      }
      sel = Math.min(sel, shown.length - 1);
      shown.forEach((x, i) => {
        const li = el("li", i === sel ? "sel" : "");
        const k = el("span", "kind");
        if (x.kind === "colour") { const sw = el("span", "swatch"); sw.style.setProperty("background", x.text); k.appendChild(sw); }
        else k.textContent = glyph[x.kind];
        li.append(k, el("span", "txt", x.text), el("span", "when", ago(x.at)));
        li.addEventListener("click", () => recopy(x));
        list.appendChild(li);
      });
    }
    async function recopy(x) {
      try { await navigator.clipboard.writeText(x.text); flashToast("Copied again: " + x.text.slice(0, 40)); }
      catch (_) { flashToast("Your browser blocked clipboard access"); }
    }
    document.addEventListener("copy", () => {
      const t = String(window.getSelection() || "");
      if (t.trim()) setTimeout(() => add(t), 0);
    });
    $$("#clip-samples [data-copy]").forEach((b) => b.addEventListener("click", async () => {
      const t = b.dataset.copy;
      try { await navigator.clipboard.writeText(t); } catch (_) { /* still add to the demo history */ }
      b.classList.add("copied");
      add(t);
    }));
    q.addEventListener("input", () => { sel = 0; render(); });
    q.addEventListener("keydown", (e) => {
      const shown = $$("li:not(.empty)", list);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!shown.length) return;
        sel = (sel + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length;
        render();
      } else if (e.key === "Enter") {
        e.preventDefault();
        const term = q.value.trim().toLowerCase();
        const x = items.filter((i) => !term || i.text.toLowerCase().includes(term))[sel];
        if (x) recopy(x);
      }
    });
    setInterval(() => { if (items.length && onScreen(list)) render(); }, 15000);
    render();
    openClipboard = () => { $("#pt-clip").click(); $("#try").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); setTimeout(() => q.focus({ preventScroll: true }), reduce ? 0 : 450); };
  }
  let openClipboard = null;

  // Voice typing: the browser's speech recognition types into the box while you hold the button.
  function setUpVoice() {
    const btn = $("#voice-btn"), box = $("#voice-box"), label = $("#voice-label");
    if (!btn) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      btn.disabled = true;
      label.textContent = "Not in this browser";
      box.placeholder = "Your browser doesn't offer speech recognition. Try Safari or Chrome, or get Beam, which works in every app.";
      return;
    }
    let rec = null, base = "", active = false;
    const start = () => {
      if (active) return;
      active = true;
      base = box.value && !/\s$/.test(box.value) ? box.value + " " : box.value;
      rec = new SR();
      rec.lang = navigator.language || "en-US";
      rec.interimResults = true;
      rec.continuous = true;
      rec.onresult = (e) => {
        let text = "";
        let done = true;
        for (let i = 0; i < e.results.length; i++) { text += e.results[i][0].transcript; done = done && e.results[i].isFinal; }
        // Finished speech goes through the same formatting rules as Beam on the Mac.
        const shown = done ? BeamFormat.format(text, "formal") : text.trim().replace(/^./, (c) => c.toUpperCase());
        box.value = (base + shown).slice(0, 4000);
        box.scrollTop = box.scrollHeight;
      };
      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") flashToast("Allow microphone access to try voice typing");
        stop();
      };
      rec.onend = () => { if (active) stop(); };
      try { rec.start(); } catch (_) { stop(); return; }
      btn.classList.add("on");
      label.textContent = "Listening… release to finish";
      Stats.event("voice");
    };
    const stop = () => {
      if (!active) return;
      active = false;
      btn.classList.remove("on");
      label.textContent = "Hold to talk";
      try { rec && rec.stop(); } catch (_) { /* already stopped */ }
      if (box.value) { box.classList.remove("flash"); void box.offsetWidth; box.classList.add("flash"); }
    };
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); btn.setPointerCapture(e.pointerId); start(); });
    btn.addEventListener("pointerup", stop);
    btn.addEventListener("pointercancel", stop);
    btn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } });
    btn.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") stop(); });
    btn.addEventListener("blur", stop);
  }

  // Clean links: removes tracking parameters, like Beam's "Remove link tracking" automation step.
  function setUpLinkCleaner() {
    const input = $("#link-in"), out = $("#link-out"), copy = $("#link-copy"), stats = $("#link-stats");
    if (!input) return;
    const TRACK = /^(utm_[a-z_]+|fbclid|gclid|gclsrc|dclid|msclkid|mc_cid|mc_eid|igshid|si|ref_src|ref_url|_hsenc|_hsmi|yclid|twclid|ttclid|li_fat_id|wickedid|vero_id|oly_[a-z_]+|spm|s_cid)$/i;
    let clean = "";
    function run() {
      out.replaceChildren();
      let url;
      try { url = new URL(input.value.trim()); } catch (_) { out.textContent = "Paste a full link that starts with https://"; clean = ""; stats.textContent = ""; return; }
      if (!/^https?:$/.test(url.protocol)) { out.textContent = "Only web links can be cleaned."; clean = ""; return; }
      const removed = [];
      for (const key of Array.from(url.searchParams.keys())) if (TRACK.test(key)) removed.push(key);
      removed.forEach((k) => url.searchParams.delete(k));
      clean = url.toString();
      out.appendChild(document.createTextNode(clean));
      stats.textContent = removed.length ? "Removed " + removed.length + " tracker" + (removed.length === 1 ? "" : "s") + ": " + removed.join(", ") + " · " + (input.value.trim().length - clean.length) + " characters shorter" : "No tracking found. This link is already clean.";
    }
    input.addEventListener("input", run);
    copy.addEventListener("click", async () => {
      if (!clean) return;
      try { await navigator.clipboard.writeText(clean); flashToast("Clean link copied"); Stats.event("clean_link"); }
      catch (_) { flashToast("Your browser blocked clipboard access"); }
    });
    run();
  }

  // A small toast shared by the playgrounds.
  let toastTimerG = null;
  function flashToast(msg) {
    const t = $("#page-toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimerG);
    toastTimerG = setTimeout(() => t.classList.remove("show"), 2000);
  }

  // ---------- Real Beam shortcuts on this page ----------
  // ⌥Space opens the bar, ⌃⌥V opens clipboard history, ⌃⌥ arrows and letters move the window demo.
  function setUpShortcuts() {
    const CODES = { ArrowLeft: "left", ArrowRight: "right", Enter: "max", KeyC: "center", KeyU: "tl", KeyK: "br", KeyD: "third1", KeyG: "third3" };
    addEventListener("keydown", (e) => {
      if (e.metaKey) return;
      const typing = e.target.closest && e.target.closest("input, textarea, [contenteditable]");
      if (e.altKey && !e.ctrlKey && e.code === "Space") {
        e.preventDefault();
        const input = $("#demo-input");
        if (!input) return;
        $("#demo").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        setTimeout(() => { input.focus({ preventScroll: true }); input.select(); }, reduce ? 0 : 350);
        Stats.event("shortcut", { key: "opt-space" });
        return;
      }
      if (!(e.altKey && e.ctrlKey) || typing) return;
      if (e.code === "KeyV" && openClipboard) { e.preventDefault(); openClipboard(); Stats.event("shortcut", { key: "ctrl-opt-v" }); return; }
      const pos = CODES[e.code];
      if (pos && deskGo) {
        e.preventDefault();
        const desk = $(".desk");
        if (desk && !onScreen(desk)) $("#windows").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        deskGo(pos);
        Stats.event("shortcut", { key: "tile-" + pos });
      }
    });
  }

  // ---------- Downloads: start the file and show the install guide ----------
  function setUpDownloads() {
    if (document.documentElement.dataset.os === "other") return;   // setUpPlatform handles these buttons
    const dialog = $("#install");
    $$("[data-download]").forEach((a) => a.addEventListener("click", () => {
      const sec = a.closest("section[id]");
      Stats.event("download", { from: a.closest("header") ? "nav" : a.closest(".buybar") ? "buybar" : sec ? sec.id : "final" });
      if (dialog && typeof dialog.showModal === "function" && !dialog.open) setTimeout(() => dialog.showModal(), 250);
    }));
    if (dialog) dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  }

  // ---------- Platform: download buttons only for Macs ----------
  function isMac() {
    const data = navigator.userAgentData;
    if (data && data.platform) return data.platform === "macOS";
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/.test(ua)) return false;
    // iPadOS Safari presents itself as a Mac; touch support gives it away.
    return /Macintosh|Mac OS X/.test(ua) && !(navigator.maxTouchPoints > 1);
  }
  function platformName() {
    const ua = navigator.userAgent || "";
    const p = (navigator.userAgentData && navigator.userAgentData.platform) || "";
    if (/Android/i.test(ua) || p === "Android") return "Android";
    if (/iPhone|iPod/.test(ua)) return "an iPhone";
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "an iPad";
    if (/Windows/i.test(ua) || p === "Windows") return "Windows";
    if (/CrOS/.test(ua) || p === "Chrome OS") return "ChromeOS";
    if (/Linux/i.test(ua) || p === "Linux") return "Linux";
    return "this device";
  }
  function setUpPlatform() {
    if (isMac()) { document.documentElement.dataset.os = "mac"; return; }
    document.documentElement.dataset.os = "other";
    const url = location.origin + location.pathname;
    const name = platformName();
    const note = $("#os-note");
    if (note) {
      note.textContent = "Beam is a Mac app. You're on " + name + ", so the download buttons give you a link to open on your Mac.";
      note.hidden = false;
    }
    const send = async () => {
      if (navigator.share) {
        try { await navigator.share({ title: "Beam for Mac", text: "Get Beam on my Mac", url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
      }
      try { await navigator.clipboard.writeText(url); flashToast("Link copied. Open it on your Mac to download Beam."); }
      catch (_) { flashToast("Open " + url + " on your Mac to download Beam."); }
    };
    $$("[data-download]").forEach((a) => {
      a.removeAttribute("download");
      a.setAttribute("href", url);
      a.classList.add("btn-other");
      a.setAttribute("aria-describedby", "os-note");
      a.textContent = a.closest(".nav, .buybar") ? "Send to Mac" : "Get the link for your Mac";
      a.addEventListener("click", (e) => { e.preventDefault(); send(); });
    });
  }

  // ---------- Dictation formatting (same rules as Beam's on-device formatter) ----------
  const BeamFormat = (() => {
    const sub = (t, re, rep) => t.replace(re, rep);
    function scratchThat(input) {
      let t = input;
      const re = /\b(?:scratch|delete|strike) that\b[.,!]?/i;
      let m;
      while ((m = re.exec(t))) {
        const before = t.slice(0, m.index).replace(/[ ,]+$/, "");
        const after = t.slice(m.index + m[0].length).replace(/^[ .]+/, "");
        const lastBreak = Math.max(before.lastIndexOf("."), before.lastIndexOf("!"), before.lastIndexOf("?"), before.lastIndexOf("\n"));
        const current = before.slice(lastBreak + 1);
        let kept;
        if (!current.trim()) {
          const body = lastBreak >= 0 ? before.slice(0, lastBreak) : "";
          const prev = Math.max(body.lastIndexOf("."), body.lastIndexOf("!"), body.lastIndexOf("?"), body.lastIndexOf("\n"));
          kept = prev >= 0 ? body.slice(0, prev + 1) + " " : " ";
        } else {
          kept = lastBreak >= 0 ? before.slice(0, lastBreak + 1) + " " : " ";
        }
        t = kept + after;
      }
      return t;
    }
    function corrections(input) {
      let t = input;
      const re = /[\s,.]*\b(no wait|wait no|actually wait|actually no|or rather|sorry|i mean)\b[,.]?\s+(?=[a-z0-9])/gi;
      let from = 0, m;
      re.lastIndex = 0;
      while ((re.lastIndex = from, m = re.exec(t))) {
        const marker = m[1].toLowerCase();
        const strong = ["no wait", "wait no", "actually wait", "actually no", "or rather"].includes(marker);
        const before = t.slice(0, m.index), after = t.slice(m.index + m[0].length);
        const correction = after.split(/[.!?\n]/)[0];
        const cWords = correction.split(" ").filter(Boolean);
        if (!cWords.length) break;
        const first = cWords[0].toLowerCase().replace(/[^\w']/g, "");
        const reachesEnd = after.length === correction.length || /[.!?\n]/.test(after.charAt(correction.length));
        const words = before.split(" ").filter(Boolean);
        const start = Math.max(0, words.length - 8);
        let hit = -1;
        for (let i = words.length - 1; i >= start; i--) if (words[i].toLowerCase().replace(/[^\w']/g, "") === first) { hit = i; break; }
        if (hit >= 0) {
          const kept = words.slice(0, hit).join(" ");
          t = " " + kept + " " + after; from = kept.length + 2;
        } else if (words.length && (strong || (cWords.length <= 3 && reachesEnd))) {
          // No repeated word to anchor on: the fix replaces the single word just before it.
          const kept = words.slice(0, -1).join(" ");
          t = " " + kept + " " + after; from = kept.length + 2;
        } else {
          from = m.index + m[0].length;
        }
      }
      return t;
    }
    function numbered(input) {
      const nums = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
      const re = /[\s,.]*\bnumber (one|two|three|four|five|six|seven|eight|nine|ten|\d{1,2})\b[\s,.:]*/gi;
      const matches = input.match(re);
      if (!matches || matches.length < 2) return input;
      return input.replace(re, (_, w) => "\n" + (nums[w.toLowerCase()] || parseInt(w, 10) || 1) + ". ");
    }
    function capitalize(input) {
      let out = "", capNext = true, lineStart = true, afterStop = false;
      for (const ch of input) {
        if (afterStop) { afterStop = false; if (/\s/.test(ch)) capNext = true; else if (!"”)\"".includes(ch)) capNext = false; }
        if (capNext && /\p{L}/u.test(ch)) { out += ch.toUpperCase(); capNext = false; lineStart = false; continue; }
        out += ch;
        if (ch === "\n") { capNext = true; lineStart = true; continue; }
        if (".!?".includes(ch)) afterStop = true;
        else if (lineStart && (ch === "-" || /\d/.test(ch) || ch === " ")) { /* list marker */ }
        else if (!/\s/.test(ch) && ch !== "“" && ch !== "(") { capNext = false; lineStart = false; }
      }
      return out;
    }
    function format(raw, style) {
      const changes = new Set();
      let t = " " + String(raw).replace(/\r/g, "") + " ";
      const mark = (name, fn) => { const before = t; t = fn(t); if (t !== before) changes.add(name); };
      const commands = [
        [/[\s,.]*\bnew paragraph\b[\s,.]*/gi, "\n\n", "New lines"], [/[\s,.]*\b(?:new|next) line\b[\s,.]*/gi, "\n", "New lines"],
        [/[\s,.]*\b(?:new |next )?bullet(?: point)?\b[\s,.:]*/gi, "\n- ", "Bullet list"],
        [/[\s,.]*\bquestion mark\b[.,]?/gi, "?", "Spoken punctuation"], [/[\s,.]*\bexclamation (?:mark|point)\b[.,]?/gi, "!", "Spoken punctuation"],
        [/[\s,.]*\bfull stop\b[.,]?/gi, ".", "Spoken punctuation"], [/[\s,.]*\bperiod[.,]?(?=\s*$)/gi, ".", "Spoken punctuation"],
        [/[\s,]*\bcomma\b[.,]?/gi, ",", "Spoken punctuation"], [/[\s,.]*\bsemicolon\b[.,]?/gi, ";", "Spoken punctuation"],
        [/[\s,.]*\b(?:dot dot dot|ellipsis)\b[.,]?/gi, "…", "Spoken punctuation"],
      ];
      for (const [re, rep, name] of commands) mark(name, (x) => x.replace(re, rep));
      mark("Numbered list", numbered);
      mark("Took back a sentence", scratchThat);
      mark("Correction applied", corrections);
      mark("Fillers removed", (x) => sub(x, /(^|[\s,.])(?:um+|uh+|erm+|uhm+|hmm+)(?=[\s,.!?]|$)[,.]?/gi, "$1"));
      mark("Repeats removed", (x) => sub(x, /\b(?!(?:had|that|is)\b)([a-z']+)(?:[ \t,]+\1\b)+/gi, "$1"));
      mark("Email address", (x) => sub(x, /\b([a-z0-9._-]+) at ([a-z0-9-]+) dot (com|org|net|io|in|dev|co|ai|app|edu|me)\b/gi, "$1@$2.$3"));
      mark("Web address", (x) => sub(x, /\b([a-z0-9-]+) dot (com|org|net|io|in|dev|ai|app|me)\b/gi, "$1.$2"));
      const tidy = [[/[ \t]{2,}/g, " "], [/[ \t]+([,.!?;:)”…])/g, "$1"], [/([(“])[ \t]+/g, "$1"], [/[ \t]*\n[ \t]*/g, "\n"], [/\n{3,}/g, "\n\n"],
        [/^[,.;:]+[ \t]*/gm, ""], [/,+([.!?])/g, "$1"], [/([,;])\1+/g, "$1"], [/([.!?])[,.]+/g, "$1"], [/([,;!?])(?=[A-Za-z])/g, "$1 "]];
      for (const [re, rep] of tidy) t = t.replace(re, rep);
      t = t.trim().replace(/^[,.;:]+\s*/, "");
      t = t.replace(/(?<![\w'])i(?=(?:'(?:m|ll|ve|d|s))?(?![\w']))/g, "I");
      t = capitalize(t);
      if (style === "formal") {
        // Every full sentence line ends with a full stop; list items and short labels don't.
        t = t.split("\n").map((line) => (!/^(-|\d+\.) /.test(line) && line.split(" ").length >= 3 && /[\p{L}\p{N}]$/u.test(line) ? line + "." : line)).join("\n");
      } else if (style === "casual" || style === "veryCasual") {
        if (t.endsWith(".") && !t.endsWith("..")) t = t.slice(0, -1);
        if (style === "veryCasual") t = t.replace(/(^|[.!?]\s+|\n(?:- |\d+\. )?)([A-Z])(?![A-Z'’])/g, (_, a, b) => a + (b === "I" ? "I" : b.toLowerCase()));
      }
      return { text: t, changes: [...changes] };
    }
    return { format: (raw, style) => format(raw, style).text, explain: format };
  })();

  function setUpFormatter() {
    const input = $("#fmt-in"), out = $("#fmt-out"), tags = $("#fmt-tags");
    if (!input || !out) return;
    let style = "formal", counted = false;
    const render = () => {
      const r = BeamFormat.explain(input.value, style);
      out.textContent = r.text || "…";
      tags.replaceChildren(...r.changes.map((c) => { const li = document.createElement("li"); li.textContent = c; return li; }));
    };
    input.addEventListener("input", () => {
      render();
      if (!counted) { counted = true; Stats.event("playground", { tab: "format" }); }
    });
    $$("#fmt [data-fmt]").forEach((b) => b.addEventListener("click", () => { input.value = b.dataset.fmt; render(); }));
    $$("#fmt [data-style]").forEach((b) => b.addEventListener("click", () => {
      style = b.dataset.style;
      $$("#fmt [data-style]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render();
    }));
    render();
  }

  // ---------- Voice bar demo: hold fn, then double-tap fn and press Return ----------
  function setUpVoiceScreen() {
    const screen = $("#vscreen"), textEl = $("#vscreen-text"), key = $("#vscreen-key"), bar = $("#vbar");
    if (!screen) return;
    const first = "Can you let the team know the launch moves to Monday? ";
    const second = "We'll share a firm timeline by Thursday.";
    if (reduce) { textEl.textContent = first + second; return; }
    let timers = [], running = false;
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const type = (str, from, ms) => { for (let i = 1; i <= str.length; i++) at(from + (ms / str.length) * i, () => { textEl.textContent = textEl.dataset.base + str.slice(0, i); }); };
    const cycle = () => {
      timers.forEach(clearTimeout); timers = [];
      textEl.textContent = ""; textEl.dataset.base = "";
      screen.className = "vscreen"; key.textContent = "fn";
      at(900, () => { screen.classList.add("hold"); key.textContent = "fn held"; });
      at(1100, () => screen.classList.add("listening"));
      at(3200, () => { screen.classList.remove("hold", "listening"); key.textContent = "fn"; });
      type(first, 3300, 1300);
      at(5600, () => { textEl.dataset.base = first; key.textContent = "fn fn"; screen.classList.add("tap"); });
      at(5900, () => { screen.classList.remove("tap"); screen.classList.add("listening", "handsfree"); key.textContent = "hands-free"; });
      at(8600, () => { key.textContent = "⏎"; screen.classList.add("tap"); });
      at(8800, () => { screen.classList.remove("listening", "handsfree", "tap"); key.textContent = "fn"; });
      type(second, 8900, 900);
      at(12500, () => { if (running) cycle(); });
    };
    const io = new IntersectionObserver((entries) => {
      const visible = entries.some((e) => e.isIntersecting);
      if (visible && !running) { running = true; cycle(); }
      else if (!visible && running) { running = false; timers.forEach(clearTimeout); timers = []; }
    }, { threshold: 0.35 });
    io.observe(screen);
  }

  function setUpTour() {
    const v = $("#tour-video");
    if (!v) return;
    v.addEventListener("play", () => Stats.event("playground", { tab: "tour" }), { once: true });
  }

  // ---------- Copy buttons (Homebrew command) ----------
  function setUpCopyButtons() {
    $$("[data-copy-target]").forEach((btn) => btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      const value = target.textContent.trim();
      try {
        await navigator.clipboard.writeText(value);
        btn.textContent = "Copied";
        flashToast("Copied. Paste it into Terminal and press Return.");
      } catch (_) {
        // Clipboard blocked: select the text so it can be copied by hand.
        const range = document.createRange();
        range.selectNodeContents(target);
        const selection = getSelection();
        selection.empty();
        selection.addRange(range);
        flashToast("Press ⌘C to copy the command.");
      }
      setTimeout(() => { btn.textContent = "Copy"; }, 2000);
      Stats.event("download", { from: "homebrew" });
    }));
  }

  // ---------- Privacy-friendly stats (no cookies, no storage) ----------
  // Sends anonymous events to the Beam Stats server named in <meta name="beam-stats">. Off when empty.
  const Stats = (() => {
    const meta = document.querySelector('meta[name="beam-stats"]');
    const endpoint = meta && /^https:\/\/[a-z0-9.-]+(:\d+)?\/api\/collect$/i.test(meta.content) ? meta.content : "";
    const site = meta ? meta.dataset.site || "" : "";
    const dnt = navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true;
    const on = !!endpoint && !!site && !dnt;
    const started = Date.now();
    let maxScroll = 0, sent = 0;
    const params = new URLSearchParams(location.search);
    const base = () => ({
      site, path: location.pathname, ref: document.referrer ? new URL(document.referrer).hostname : "",
      utm_source: params.get("utm_source") || params.get("ref") || "", utm_medium: params.get("utm_medium") || "", utm_campaign: params.get("utm_campaign") || "",
      tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || "").slice(0, 64), lang: (navigator.language || "").slice(0, 16),
      w: screen.width, h: screen.height,
    });
    function send(name, props) {
      if (!on || sent > 200) return;
      sent++;
      const body = JSON.stringify(Object.assign(base(), { name: String(name).slice(0, 32), props: props || {} }));
      try {
        if (!navigator.sendBeacon(endpoint, new Blob([body], { type: "text/plain" }))) fetch(endpoint, { method: "POST", body, keepalive: true, mode: "no-cors" });
      } catch (_) { /* never break the page for stats */ }
    }
    function init() {
      if (!on) return;
      send("pageview");
      addEventListener("scroll", () => {
        const h = document.documentElement.scrollHeight - innerHeight;
        if (h > 0) maxScroll = Math.max(maxScroll, Math.round((scrollY / h) * 100));
      }, { passive: true });
      addEventListener("pagehide", () => send("leave", { seconds: Math.round((Date.now() - started) / 1000), scroll: maxScroll }));
      addEventListener("error", (e) => send("js_error", { message: String(e.message || "").slice(0, 160), source: String(e.filename || "").split("/").pop().slice(0, 60), line: e.lineno || 0 }));
      // Page speed from real visits.
      let lcp = 0, cls = 0, inp = 0, vitalsSent = false;
      try {
        new PerformanceObserver((l) => { const last = l.getEntries().pop(); if (last) lcp = Math.round(last.startTime); }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((l) => l.getEntries().forEach((x) => { if (!x.hadRecentInput) cls += x.value; })).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((l) => l.getEntries().forEach((x) => { inp = Math.max(inp, Math.round(x.duration)); })).observe({ type: "event", buffered: true, durationThreshold: 16 });
      } catch (_) { /* older browsers */ }
      addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden" && lcp && !vitalsSent) { vitalsSent = true; send("vitals", { lcp, cls: Math.round(cls * 1000) / 1000, inp }); }
      });
    }
    return { init, event: send };
  })();

  // ---------- Reveal on scroll, with stagger ----------
  function setUpReveal() {
    if (!io || reduce) return;
    const targets = $$(".section .eyebrow, .section h2, .section .sub, .tilt-wrap, .stream-card, .flow-wrap, .desk, .keys, .tabs, .code-split, .orbit, .price-card, .strip > div, .stagger > *");
    $$(".stagger").forEach((g) => Array.from(g.children).forEach((c, i) => c.style.setProperty("--delay", (i % 6) * 0.07 + "s")));
    $$(".strip > div").forEach((c, i) => c.style.setProperty("--delay", i * 0.08 + "s"));
    const rio = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); rio.unobserve(e.target); }
    }), { rootMargin: "0px 0px -6% 0px" });
    targets.forEach((t) => {
      // Anything already on screen at load shows immediately.
      const r = t.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) return;
      t.classList.add("reveal");
      rio.observe(t);
    });
    // Safety net: never leave content hidden if the observer is throttled.
    addEventListener("scroll", () => {
      $$(".reveal:not(.in)").forEach((t) => { const r = t.getBoundingClientRect(); if (r.top < innerHeight * 0.95 && r.bottom > 0) t.classList.add("in"); });
    }, { passive: true });
  }
})();
