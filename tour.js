/*
 * Research Trailmap: presentation tour (under one minute).
 * Starts on the app's main screen, then: the claim and its papers, a Quick scan,
 * clicking arXiv to open the paper itself, the guided walkthrough ("Results, in
 * plain words"), a page quote that jumps into the PDF, asking a question, a quick
 * pass through the study's stages, the journey log, and an end card.
 * Start it with the "Present" button, or open the page with ?tour=1.
 * Copyright (c) 2026 Bisma Majeed. MIT licence.
 */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const params = new URLSearchParams(location.search);
  const DEMO_PAPER = "p-welfare-regard";
  const DEMO_QA = "demo-qa-1";

  const css = `
body.touring #boardHint, body.touring .boardhint { display: none !important; }
body.touring .card.spot { box-shadow: 0 0 0 4px rgba(42,79,134,.35), 0 14px 40px rgba(20,30,45,.25); transition: box-shadow .4s; }
.tour-caption { position: fixed; left: 50%; bottom: 34px; transform: translateX(-50%); z-index: 200; max-width: min(1100px, calc(100% - 64px));
  background: rgba(17,22,30,.92); color: #fff; border-radius: 16px; padding: 16px 26px; box-shadow: 0 12px 40px rgba(0,0,0,.3);
  font: 600 24px/1.35 "Inter", system-ui, sans-serif; text-align: center; transition: opacity .35s ease, transform .35s ease; pointer-events: none; }
.tour-caption small { display: block; font: 500 14px/1.3 "JetBrains Mono", monospace; letter-spacing: .08em; text-transform: uppercase; color: #9fc0f5; margin-bottom: 6px; }
.tour-caption.off { opacity: 0; transform: translateX(-50%) translateY(16px); }
.tour-title { position: fixed; inset: 0; z-index: 300; display: grid; place-items: center; text-align: center; padding: 40px;
  background: radial-gradient(ellipse at 50% 40%, #ffffff 0%, #eef2f7 70%); transition: opacity .7s ease; }
.tour-title.off { opacity: 0; pointer-events: none; }
.tour-title .k { font: 500 15px/1 "JetBrains Mono", monospace; letter-spacing: .14em; text-transform: uppercase; color: #2a4f86; }
.tour-title h1 { margin: 18px 0 14px; font: 500 64px/1.08 "Newsreader", Georgia, serif; letter-spacing: -.02em; color: #18202b; text-wrap: balance; }
.tour-title p { margin: 0; font: 400 22px/1.4 "Inter", system-ui, sans-serif; color: #4b5563; }
.tour-title .by { margin-top: 30px; font: 600 18px/1 "Inter", system-ui, sans-serif; color: #18202b; }
.tour-cursor { position: fixed; z-index: 250; width: 30px; height: 30px; left: 0; top: 0; pointer-events: none; transition: transform .65s cubic-bezier(.45,0,.2,1), opacity .3s; opacity: 0; }
.tour-cursor.on { opacity: 1; }
.tour-ripple { position: fixed; z-index: 249; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%; border: 3px solid #2a4f86; pointer-events: none; animation: tourRipple .7s ease-out forwards; }
@keyframes tourRipple { from { transform: scale(.4); opacity: 1; } to { transform: scale(3.4); opacity: 0; } }
`;

  let running = false;
  function el(tag, cls, html) { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  async function waitFor(fn, ms = 20000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(80); }
    return null;
  }
  async function waitForApp() {
    const A = await waitFor(() => { const A = window.RTApp; return A && A.S && A.S.cardsLoaded && A.S.cards.length && document.querySelector("#world .card") && A; });
    if (!A) throw new Error("The map did not load.");
    return A;
  }

  async function play() {
    if (running) return; running = true;
    const A = await waitForApp(); const S = A.S;
    if (!document.getElementById("tourCss")) { const st = el("style"); st.id = "tourCss"; st.textContent = css; document.head.append(st); }
    if (S.view !== "map") A.setView("map");
    S.openLogs.clear(); S.openScan.clear();
    document.body.classList.add("touring");
    A.renderBoard();

    const caption = el("div", "tour-caption off"); document.body.append(caption);
    const say = async (label, text) => { caption.classList.add("off"); await sleep(300); caption.innerHTML = (label ? "<small>" + esc(label) + "</small>" : "") + esc(text); caption.classList.remove("off"); };
    const cursor = el("div", "tour-cursor", '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2l15 9.5-6.6 1.6 3.9 7.6-3 1.5-3.9-7.6L4 19z" fill="#18202b" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>');
    document.body.append(cursor);
    let cx = innerWidth * 0.6, cy = innerHeight * 0.7;
    const moveCursor = async (x, y) => { cursor.classList.add("on"); cursor.style.transform = `translate(${x - 4}px, ${y - 2}px)`; cx = x; cy = y; await sleep(700); };
    const tap = async (node, act = true) => {
      if (!node) return;
      const r = node.getBoundingClientRect();
      await moveCursor(r.left + Math.min(r.width / 2, 60), r.top + r.height / 2);
      const rip = el("div", "tour-ripple"); rip.style.left = cx + "px"; rip.style.top = cy + "px"; document.body.append(rip); setTimeout(() => rip.remove(), 800);
      await sleep(120); if (act) node.click(); await sleep(250);
    };

    // smooth camera moves on the map
    const board = $("#board");
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const camTo = (target, ms = 1100) => new Promise((resolve) => {
      const from = { ...S.cam }, t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / ms), k = ease(t);
        S.cam.x = from.x + (target.x - from.x) * k; S.cam.y = from.y + (target.y - from.y) * k; S.cam.z = from.z + (target.z - from.z) * k;
        A.applyCam();
        if (t < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
    const frameFor = (box, maxZ = 1.05) => {
      const W = board.clientWidth, H = board.clientHeight, top = 70, bottom = 130;
      const z = Math.max(0.15, Math.min(maxZ, (W * 0.92) / box.w, (H - top - bottom) / box.h));
      return { z, x: W / 2 - (box.x + box.w / 2) * z, y: top + (H - top - bottom) / 2 - (box.y + box.h / 2) * z };
    };
    // measure cards from the DOM, so boxes are right even after a card grows (e.g. an open Quick scan)
    const liveBox = (id) => {
      const c = S.cards.find((x) => x.id === id), n = document.querySelector('#world .card[data-id="' + CSS.escape(id) + '"]');
      if (c && n) return { x: c.x || 0, y: c.y || 0, w: n.offsetWidth, h: n.offsetHeight };
      return A.cardBox(id);
    };
    const boxOf = (ids, pad = 40) => {
      const bs = ids.map(liveBox).filter(Boolean);
      if (!bs.length) return null;
      const x0 = Math.min(...bs.map((b) => b.x)), y0 = Math.min(...bs.map((b) => b.y));
      const x1 = Math.max(...bs.map((b) => b.x + b.w)), y1 = Math.max(...bs.map((b) => b.y + b.h));
      return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
    };
    const cardsOfStages = (keys) => S.cards.filter((c) => c.kind !== "log" && keys.includes(A.stageOf(c)?.key)).map((c) => c.id);
    const stagesBox = (keys) => {
      const sts = S.stages.filter((s) => keys.includes(s.key));
      const b = boxOf(cardsOfStages(keys), 30);
      const x0 = Math.min(...sts.map((s) => s.x)), x1 = Math.max(...sts.map((s) => s.x + s.w));
      return { x: x0, y: -430, w: x1 - x0, h: Math.max(700, (b ? b.y + b.h : 400) + 430) };
    };
    const cardEl = (id) => document.querySelector('#world .card[data-id="' + CSS.escape(id) + '"]');
    const btnIn = (id, sel) => document.querySelector('#world .card[data-id="' + CSS.escape(id) + '"] ' + sel);
    const t0 = performance.now();

    // --- 1. the main screen, exactly as the app opens
    if (params.get("tour") === "wait") { document.documentElement.dataset.tourReady = "true"; await new Promise((r) => (window.__startTour = r)); }
    await say("Research Trailmap", "Map your research from question to evidence.");
    await sleep(2600);

    // --- 2. the claim and the papers behind it
    const paperCard = S.cards.find((c) => c.type === "paper" && c.paperId === DEMO_PAPER);
    const claim = S.cards.find((c) => c.kind === "claim" && /favour their own/i.test(c.text || ""));
    const kids = claim ? S.edges.filter((e) => e.from === claim.id).map((e) => e.to).filter((id) => S.cards.some((c) => c.id === id && c.type === "paper")) : [];
    if (claim) await camTo(frameFor(boxOf([claim.id, ...kids], 50), 1.0), 1300);
    await say("Background & literature", "A claim, with the papers that support or challenge it.");
    await sleep(2200);

    // --- 3. Quick scan: what it is, what they did, what they found
    if (paperCard) {
      cardEl(paperCard.id)?.classList.add("spot");
      await camTo(frameFor(boxOf([paperCard.id], 120), 1.25), 900);
      await tap(btnIn(paperCard.id, ".scanbtn"));
      await sleep(450);
      const sb = boxOf([paperCard.id], 40);
      await camTo(frameFor({ ...sb, h: Math.min(sb.h, 640) }, 1.3), 900);
      await say("Quick scan", "What it is, what they did, what they found.");
      await sleep(3000);

      // --- 4. click arXiv: the paper itself opens in the reader
      await say("One click", "Click arXiv: the paper opens right here.");
      await tap(btnIn(paperCard.id, ".arxivbtn"));
      cardEl(paperCard.id)?.classList.remove("spot");
      await waitFor(() => S.pdf && S.paper?.id === DEMO_PAPER && S.pageEls?.length, 30000);
      await sleep(1300);
    }

    // --- 5. guided walkthrough: results in plain words
    if (S.pdf) {
      A.setMode("walk");
      const stepBtns = [...document.querySelectorAll("#steps .step")];
      const resultsBtn = stepBtns[A.STEPS.findIndex((s) => s.key === "results")];
      await say("Guided walkthrough", "Results in plain words, with every number explained.");
      await tap(resultsBtn);
      await sleep(2200);
      const cites = $("#walkOut .cites");
      if (cites) { cites.scrollIntoView({ behavior: "smooth", block: "center" }); await sleep(1100); }

      // --- 6. click a page quote: the PDF jumps to it, highlighted
      await say("Checked quotes", "Every quote is checked against the paper. Click one to jump there.");
      await tap($("#walkOut .cite"));
      await sleep(2600);

      // --- 7. ask anything
      const qa = A.allNotes().find((n) => n.id === DEMO_QA) || A.allNotes().find((n) => n.kind === "answer" && !n.step);
      if (qa) {
        await say("Ask anything", "Ask in your own words. Answers point to the exact page.");
        await tap($("#segChat"));
        const qIn = $("#qIn"); qIn.value = "";
        await moveCursor(qIn.getBoundingClientRect().left + 40, qIn.getBoundingClientRect().top + 20);
        for (const ch of qa.question) { qIn.value += ch; await sleep(22); }
        await sleep(250);
        await tap($("#askBtn"), false);
        qIn.value = "";
        const chat = $("#chat");
        chat.append(A.h("div", { class: "msg-q" }, qa.question));
        const a = A.h("div", { class: "msg-a" });
        const status = A.h("div", { class: "status" }, A.h("span", { class: "dot" }), A.h("span", {}, "Searching the paper…"));
        a.append(status); chat.append(a); a.scrollIntoView({ block: "nearest" });
        await sleep(900);
        status.remove();
        A.renderAnswer(a, qa.answer, qa.cites || []);
        a.scrollIntoView({ block: "start", behavior: "smooth" });
        const first = (qa.cites || []).find((c) => c.page);
        if (first) A.jumpTo(first.page, first.quote);
        await sleep(3600);
      }
    }

    // --- 8. back to the map: the rest of the study, quickly
    cursor.classList.remove("on");
    A.setView("map");
    await sleep(300);
    S.openScan.clear(); A.renderBoard();
    await camTo(frameFor(stagesBox(["question", "hypotheses", "design"]), 0.75), 1300);
    await say("Question · Hypotheses · Design", "Which situations make same-family favouritism stronger or weaker?");
    await sleep(2400);
    await camTo(frameFor(stagesBox(["experiments", "results"]), 0.8), 1100);
    const finding = S.cards.find((c) => A.stageOf(c)?.key === "results" && /\+60/.test(c.text || ""));
    await say("Experiments · Results", "One audit line cut the favouritism gap from +60 to +7 points.");
    if (finding) { cardEl(finding.id)?.classList.add("spot"); await camTo(frameFor(boxOf([finding.id], 180), 1.2), 1000); }
    await sleep(1800);
    if (finding) cardEl(finding.id)?.classList.remove("spot");
    await camTo(frameFor(stagesBox(["assumptions", "next"]), 0.8), 1100);
    await say("Limitations · Next steps", "The model sensed a test, so believable privacy comes next.");
    await sleep(2200);

    // --- 9. journey log
    const logs = S.cards.filter((c) => c.kind === "log").sort((a, b) => (a.x || 0) - (b.x || 0));
    if (logs.length) {
      const pick = logs.find((c) => /planting motives/i.test(c.text || "")) || logs[0];
      const i = logs.indexOf(pick), near = logs.slice(Math.max(0, i - 1), i + 3).map((c) => c.id);
      await camTo(frameFor(boxOf(near, 60), 1.15), 1200);
      await say("Journey log", "Every question I asked, and the decision it led to.");
      await tap(btnIn(pick.id, ".logtoggle"));
      await sleep(250);
      await camTo(frameFor(boxOf([pick.id], 70), 1.3), 900);
      await sleep(2600);
      cursor.classList.remove("on");
    }

    // --- 10. end card
    caption.classList.add("off");
    await camTo(frameFor(boxOf(S.cards.map((c) => c.id), 80), 0.6), 1100);
    const end = el("div", "tour-title off", `<div><div class="k">Free &amp; open source · MIT</div><h1>Research Trailmap</h1><p>Map your research from question to evidence.</p><div class="by">Created by Bisma Majeed · github.com/bismajeed/research-trailmap</div></div>`);
    document.body.append(end); await sleep(50); end.classList.remove("off");
    await sleep(3200);
    document.documentElement.dataset.tourDone = "true";
    document.documentElement.dataset.tourSeconds = ((performance.now() - t0) / 1000).toFixed(1);
    if (!params.has("tour")) {
      end.classList.add("off"); await sleep(700); end.remove(); caption.remove(); cursor.remove();
      S.openLogs.clear(); A.renderBoard();
      document.body.classList.remove("touring");
      running = false;
    }
  }

  window.ResearchTrailmapTour = { play };
  const btn = document.getElementById("presentBtn");
  if (btn) btn.addEventListener("click", () => play().catch((e) => { console.error(e); running = false; }));
  if (params.has("tour")) play().catch((e) => console.error(e));
})();
