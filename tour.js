/*
 * Research Trailmap: presentation tour.
 * Plays an animated walk through the map: stage by stage, cards appearing,
 * a cursor pressing buttons, captions, zooming out between stages.
 * Start it with the "Present" button, or open the page with ?tour=1.
 * Copyright (c) 2026 Bisma Majeed. MIT licence.
 */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const params = new URLSearchParams(location.search);

  const css = `
body.touring .lib, body.touring .boardtools, body.touring #boardHint, body.touring .byline, body.touring #settingsBtn, body.touring #presentBtn, body.touring #demoBanner, body.touring .viewseg { display: none !important; }
body.touring .mapmain { grid-template-columns: minmax(0, 1fr) !important; }
body.touring .world .card, body.touring .world .elabel, body.touring .world .band, body.touring .edges path.e {
  transition: opacity .7s ease, transform .7s cubic-bezier(.2,.8,.2,1); }
body.touring .world .card:not(.shown), body.touring .world .elabel:not(.shown) { opacity: 0; transform: translateY(18px) scale(.96); pointer-events: none; }
body.touring .world .band:not(.shown) { opacity: 0; }
body.touring .edges path.e:not(.shown) { opacity: 0; }
body.touring .card.spot { box-shadow: 0 0 0 4px rgba(42,79,134,.35), 0 14px 40px rgba(20,30,45,.25); }
body.touring .stchip:not(.reached) { opacity: .3; }
body.touring .stchip.reached { opacity: 1; }
.tour-caption { position: fixed; left: 50%; bottom: 34px; transform: translateX(-50%); z-index: 200; max-width: min(1100px, calc(100% - 64px));
  background: rgba(17,22,30,.92); color: #fff; border-radius: 16px; padding: 16px 26px; box-shadow: 0 12px 40px rgba(0,0,0,.3);
  font: 600 24px/1.35 "Inter", system-ui, sans-serif; text-align: center; transition: opacity .45s ease, transform .45s ease; }
.tour-caption small { display: block; font: 500 14px/1.3 "JetBrains Mono", monospace; letter-spacing: .08em; text-transform: uppercase; color: #9fc0f5; margin-bottom: 6px; }
.tour-caption.off { opacity: 0; transform: translateX(-50%) translateY(16px); }
.tour-title { position: fixed; inset: 0; z-index: 300; display: grid; place-items: center; text-align: center; padding: 40px;
  background: radial-gradient(ellipse at 50% 40%, #ffffff 0%, #eef2f7 70%); transition: opacity .9s ease; }
.tour-title.off { opacity: 0; pointer-events: none; }
.tour-title .k { font: 500 15px/1 "JetBrains Mono", monospace; letter-spacing: .14em; text-transform: uppercase; color: #2a4f86; }
.tour-title h1 { margin: 18px 0 14px; font: 500 64px/1.08 "Newsreader", Georgia, serif; letter-spacing: -.02em; color: #18202b; text-wrap: balance; }
.tour-title p { margin: 0; font: 400 22px/1.4 "Inter", system-ui, sans-serif; color: #4b5563; }
.tour-title .by { margin-top: 30px; font: 600 18px/1 "Inter", system-ui, sans-serif; color: #18202b; }
.tour-cursor { position: fixed; z-index: 250; width: 30px; height: 30px; left: 0; top: 0; pointer-events: none; transition: transform .9s cubic-bezier(.45,0,.2,1), opacity .4s; opacity: 0; }
.tour-cursor.on { opacity: 1; }
.tour-ripple { position: fixed; z-index: 249; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%; border: 3px solid #2a4f86; pointer-events: none; animation: tourRipple .7s ease-out forwards; }
@keyframes tourRipple { from { transform: scale(.4); opacity: 1; } to { transform: scale(3.4); opacity: 0; } }
`;

  let running = false;
  function el(tag, cls, html) { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  async function waitForApp() {
    for (let i = 0; i < 200; i++) {
      const A = window.RTApp;
      if (A && A.S && A.S.cardsLoaded && A.S.cards.length && document.querySelector("#world .card")) return A;
      await sleep(100);
    }
    throw new Error("The map did not load.");
  }

  async function play() {
    if (running) return; running = true;
    const A = await waitForApp(); const S = A.S;
    if (!document.getElementById("tourCss")) { const st = el("style"); st.id = "tourCss"; st.textContent = css; document.head.append(st); }
    if (S.view !== "map") A.setView("map");
    // start from a blank canvas: claims closed, nothing shown
    for (const c of S.cards) if (c.kind === "claim") S.claimOpen[c.id] = false;
    S.openLogs.clear();
    const shown = new Set(), stagesShown = new Set();
    document.body.classList.add("touring");
    A.renderBoard();

    // keep "shown" classes applied, because the board re-renders elements
    const tick = setInterval(() => {
      document.querySelectorAll("#world .card").forEach((n) => n.classList.toggle("shown", shown.has(n.dataset.id)));
      document.querySelectorAll("#world .band").forEach((n) => n.classList.toggle("shown", stagesShown.has(n.dataset.stage)));
      document.querySelectorAll("#edges path.e, #world .elabel").forEach((n) => n.classList.toggle("shown", shown.has(n.dataset.from) && shown.has(n.dataset.to)));
      const keys = S.stages.map((s) => s.key);
      document.querySelectorAll(".stchip").forEach((n, i) => n.classList.toggle("reached", stagesShown.has(keys[i])));
    }, 80);

    const caption = el("div", "tour-caption off"); document.body.append(caption);
    const say = async (label, text) => { caption.classList.add("off"); await sleep(350); caption.innerHTML = (label ? "<small>" + esc(label) + "</small>" : "") + esc(text); caption.classList.remove("off"); };
    const cursor = el("div", "tour-cursor", '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2l15 9.5-6.6 1.6 3.9 7.6-3 1.5-3.9-7.6L4 19z" fill="#18202b" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>');
    document.body.append(cursor);
    let cx = innerWidth * 0.6, cy = innerHeight * 0.7;
    const moveCursor = async (x, y) => { cursor.classList.add("on"); cursor.style.transform = `translate(${x - 4}px, ${y - 2}px)`; cx = x; cy = y; await sleep(950); };
    const click = async (node) => {
      if (!node) return;
      const r = node.getBoundingClientRect();
      await moveCursor(r.left + r.width / 2, r.top + r.height / 2);
      const rip = el("div", "tour-ripple"); rip.style.left = cx + "px"; rip.style.top = cy + "px"; document.body.append(rip); setTimeout(() => rip.remove(), 800);
      await sleep(120); node.click(); await sleep(350);
    };

    // smooth camera moves
    const board = $("#board");
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const camTo = (target, ms = 1400) => new Promise((resolve) => {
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
      const z = Math.max(0.2, Math.min(maxZ, (W * 0.88) / box.w, (H - top - bottom) / box.h));
      return { z, x: W / 2 - (box.x + box.w / 2) * z, y: top + (H - top - bottom) / 2 - (box.y + box.h / 2) * z };
    };
    const boxOf = (ids, pad = 40) => {
      const bs = ids.map((id) => A.cardBox(id)).filter(Boolean);
      if (!bs.length) return null;
      const x0 = Math.min(...bs.map((b) => b.x)), y0 = Math.min(...bs.map((b) => b.y));
      const x1 = Math.max(...bs.map((b) => b.x + b.w)), y1 = Math.max(...bs.map((b) => b.y + b.h));
      return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
    };
    const stageBox = (st) => {
      const ids = S.cards.filter((c) => c.kind !== "log" && A.stageOf(c) === st).map((c) => c.id);
      const b = boxOf(ids, 30);
      const bottom = b ? b.y + b.h : 400;
      return { x: st.x, y: -430, w: st.w, h: Math.max(700, bottom + 430) };
    };
    const reveal = async (ids, gap = 380) => { for (const id of ids) { shown.add(id); await sleep(gap); } };
    const cardsIn = (st) => S.cards.filter((c) => c.kind !== "log" && A.stageOf(c) === st && document.querySelector('#world .card[data-id="' + CSS.escape(c.id) + '"]')).sort((a, b) => (a.y || 0) - (b.y || 0) || (a.x || 0) - (b.x || 0)).map((c) => c.id);
    const btnIn = (id, sel) => document.querySelector('#world .card[data-id="' + CSS.escape(id) + '"] ' + sel);

    // --- 0. title card
    const title = el("div", "tour-title", `<div><div class="k">A research journey</div><h1>Same-family favouritism<br>in AI agents</h1><p>Which situations make AI models favour their own model family more, or less?</p><div class="by">Bisma Majeed</div></div>`);
    document.body.append(title);
    const all = boxOf(S.cards.map((c) => c.id), 80);
    if (all) { const f = frameFor(all, 0.6); S.cam = { ...f }; A.applyCam(); }
    if (params.get("tour") === "wait") { document.documentElement.dataset.tourReady = "true"; await new Promise((r) => (window.__startTour = r)); }
    await sleep(3000); title.classList.add("off"); setTimeout(() => title.remove(), 1000);

    // --- 1. background & literature
    const st1 = S.stages[0];
    await camTo(frameFor(stageBox(st1), 0.75), 1600);
    stagesShown.add(st1.key);
    await say("Stage 1 · " + st1.label, st1.takeaway || st1.sub);
    await sleep(900);
    const claims = S.cards.filter((c) => c.kind === "claim" && A.stageOf(c) === st1).sort((a, b) => (a.y || 0) - (b.y || 0) || (a.x || 0) - (b.x || 0));
    const mainClaim = claims.find((c) => /favour their own/i.test(c.text || "")) || claims[0];
    if (mainClaim) {
      shown.add(mainClaim.id);
      await camTo(frameFor(boxOf([mainClaim.id], 160), 1.6), 1300);
      await say("The claim", mainClaim.text);
      await sleep(1200);
      await click(btnIn(mainClaim.id, ".litbtn"));
      await sleep(500);
      const kids = S.edges.filter((e) => e.from === mainClaim.id).map((e) => e.to).filter((id) => S.cards.some((c) => c.id === id));
      const papers = kids.filter((id) => S.cards.find((c) => c.id === id)?.type === "paper");
      await camTo(frameFor(boxOf([mainClaim.id, ...kids], 60), 1.0), 1300);
      await say("Supporting literature", papers.length + " papers back the claim");
      await reveal(papers, 450);
      await sleep(1300);
      const others = kids.filter((id) => !papers.includes(id));
      for (const sub of others) {
        shown.add(sub);
        const subCard = S.cards.find((c) => c.id === sub);
        await sleep(500);
        if (subCard?.kind === "claim") {
          await say("But the literature also pushes back", subCard.text);
          await sleep(900);
          await click(btnIn(sub, ".litbtn"));
          await sleep(400);
          const subKids = S.edges.filter((e) => e.from === sub).map((e) => e.to);
          await camTo(frameFor(boxOf([sub, ...subKids], 60), 1.0), 1200);
          await reveal(subKids, 450);
          await sleep(1400);
        }
      }
    }
    for (const id of cardsIn(st1)) shown.add(id);

    // --- 2..8. the rest of the stages
    for (let i = 1; i < S.stages.length; i++) {
      const st = S.stages[i];
      const prev = S.stages[i - 1];
      cursor.classList.remove("on");
      // zoom out a little to show progress, then glide to the next stage
      const mid = { x: prev.x, y: -430, w: st.x + st.w - prev.x, h: 1300 };
      await camTo(frameFor(mid, 0.5), 1100);
      stagesShown.add(st.key);
      await camTo(frameFor(stageBox(st), 1.0), 1200);
      await say("Stage " + (i + 1) + " · " + st.label, st.takeaway || st.sub);
      const ids = cardsIn(st);
      await reveal(ids, 300);
      if (ids.length) { await sleep(400); await camTo(frameFor(boxOf(ids, 40), 1.1), 900); }
      if (st.key === "results") {
        const f = ids.find((id) => /\+60/.test(S.cards.find((c) => c.id === id)?.text || ""));
        const n = f && document.querySelector('#world .card[data-id="' + CSS.escape(f) + '"]');
        if (n) { n.classList.add("spot"); await camTo(frameFor(boxOf([f], 160), 1.25), 1100); await sleep(1600); n.classList.remove("spot"); }
      }
      await sleep(1300);
    }

    // --- journey log
    const logs = S.cards.filter((c) => c.kind === "log").sort((a, b) => (a.x || 0) - (b.x || 0));
    if (logs.length) {
      stagesShown.add("journey");
      const firstHalf = logs.slice(0, Math.ceil(logs.length / 2)).map((c) => c.id), secondHalf = logs.slice(Math.ceil(logs.length / 2)).map((c) => c.id);
      await camTo(frameFor(boxOf(firstHalf, 60), 1.0), 1500);
      await say("Journey log", "Every question I asked, and how it got resolved, in order");
      await reveal(firstHalf, 220);
      await camTo(frameFor(boxOf(secondHalf, 60), 1.0), 1300);
      await reveal(secondHalf, 220);
      await sleep(600);
      const pick = logs.find((c) => /label that drove/i.test(c.text || "")) || logs[logs.length - 1];
      await camTo(frameFor(boxOf([pick.id], 260), 1.2), 1200);
      await click(btnIn(pick.id, ".logtoggle"));
      await sleep(400);
      await camTo(frameFor(boxOf([pick.id], 80), 1.2), 900);
      await sleep(3200);
      cursor.classList.remove("on");
    }

    // --- whole map, then end card
    for (const c of S.cards) shown.add(c.id);
    for (const s of S.stages) stagesShown.add(s.key);
    caption.classList.add("off");
    await camTo(frameFor(boxOf(S.cards.map((c) => c.id), 80), 0.6), 1800);
    await say("", "From a question in the literature to a tested result and what comes next, in one map.");
    await sleep(3200);
    const end = el("div", "tour-title off", `<div><div class="k">Open source · MIT</div><h1>Research Trailmap</h1><p>Map your research from question to evidence.</p><div class="by">Created by Bisma Majeed · github.com/bismajeed/research-trailmap</div></div>`);
    document.body.append(end); await sleep(50); end.classList.remove("off");
    caption.classList.add("off");
    await sleep(4200);
    document.documentElement.dataset.tourDone = "true";
    clearInterval(tick);
    if (!params.has("tour")) {
      end.classList.add("off"); await sleep(900); end.remove(); caption.remove(); cursor.remove();
      document.body.classList.remove("touring");
      document.querySelectorAll("#world .shown").forEach((n) => n.classList.remove("shown"));
      running = false;
    }
  }

  window.ResearchTrailmapTour = { play };
  const btn = document.getElementById("presentBtn");
  if (btn) btn.addEventListener("click", () => play().catch((e) => console.error(e)));
  if (params.has("tour")) play().catch((e) => console.error(e));
})();
