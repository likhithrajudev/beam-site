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
    setUpReveal();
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
      const script = ["saf", "@", "= 24*7+18", "define serendipity", "left half", "hidden files", ""];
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
