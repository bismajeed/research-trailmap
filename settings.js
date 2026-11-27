/*
 * Research Trailmap: Settings panel (API key, model, export/import) and the demo banner.
 * Only used in the standalone version; inside claude.ai these controls are hidden.
 * Copyright (c) 2026 Bisma Majeed. MIT licence.
 */
(() => {
  "use strict";
  const RT = window.ResearchTrailmap;
  const btn = document.getElementById("settingsBtn");
  const banner = document.getElementById("demoBanner");
  if (!RT) { if (btn) btn.hidden = true; return; } // running inside claude.ai

  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null) n.append(k instanceof Node ? k : String(k));
    return n;
  };
  const reload = () => location.reload();

  // demo banner
  RT.ready.then(() => { if (RT.isDemo()) banner.hidden = false; });
  let armedStart = false;
  document.getElementById("startOwn").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    if (!armedStart) { armedStart = true; b.textContent = "Clear the example and start fresh?"; setTimeout(() => { armedStart = false; b.textContent = "Start my own map"; }, 4000); return; }
    await RT.startOwnMap(); reload();
  });

  function openSettings() {
    const keyIn = el("input", { type: "password", id: "rtKey", placeholder: "sk-ant-…", autocomplete: "off", spellcheck: "false" });
    keyIn.value = RT.settings.key;
    const modelSel = el("select", { id: "rtModel" }, RT.MODELS.map((m) => el("option", { value: m.id, selected: m.id === RT.settings.model }, m.label)));
    const fileIn = el("input", { type: "file", accept: "application/json,.json", hidden: true, id: "rtImport" });
    const status = el("p", { class: "note", role: "status" });
    let armedClear = false;
    const clearBtn = el("button", { class: "btn danger", type: "button", onclick: async () => {
      if (!armedClear) { armedClear = true; clearBtn.textContent = "Click again to delete everything"; setTimeout(() => { armedClear = false; clearBtn.textContent = "Start my own map (clears everything)"; }, 4000); return; }
      await RT.startOwnMap(); reload();
    } }, "Start my own map (clears everything)");

    const modal = el("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "rtSetTitle" },
      el("h2", { id: "rtSetTitle" }, "Settings"),
      el("h3", {}, "AI features"),
      el("label", {}, "Your Anthropic API key", keyIn),
      el("p", { class: "note" }, "The walkthrough, Quick scan and answers need a key. It is stored only in this browser and sent only to Anthropic, never to anyone else. Get one at console.anthropic.com. Without a key, everything else still works."),
      el("label", {}, "Model", modelSel),
      el("div", { class: "row" },
        el("button", { class: "btn primary", type: "button", onclick: () => { RT.saveSettings(keyIn.value, modelSel.value); status.textContent = keyIn.value ? "Saved. AI features are on." : "Saved. No key, so AI features are off."; } }, "Save"),
        keyIn.value ? el("button", { class: "btn ghost", type: "button", onclick: () => { keyIn.value = ""; RT.saveSettings("", modelSel.value); status.textContent = "Key removed from this browser."; } }, "Remove key") : null),
      status,
      el("h3", {}, "Your data"),
      el("p", { class: "note" }, "Your map, notes and PDFs are saved in this browser only. Export a backup file to keep them safe or move them to another computer. (Exports include your map and notes, not the PDF files.)"),
      el("div", { class: "row" },
        el("button", { class: "btn", type: "button", onclick: async () => {
          const data = await RT.exportMap();
          const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })), download: "research-trailmap-" + new Date().toISOString().slice(0, 10) + ".json" });
          document.body.append(a); a.click(); a.remove();
        } }, "Export backup"),
        el("button", { class: "btn", type: "button", onclick: () => fileIn.click() }, "Import backup"), fileIn),
      clearBtn,
      el("p", { class: "note" }, "Research Trailmap · created by Bisma Majeed · MIT licence · built with AI coding assistance (Claude)."),
      el("div", { class: "row", style: "justify-content:flex-end" }, el("button", { class: "btn", type: "button", onclick: () => bg.remove() }, "Close")));
    fileIn.addEventListener("change", async () => {
      const f = fileIn.files && fileIn.files[0]; if (!f) return;
      try { await RT.importMap(JSON.parse(await f.text())); reload(); }
      catch (e) { status.textContent = e && e.message ? e.message : "That file couldn't be imported."; }
    });
    const bg = el("div", { class: "modal-bg", onclick: (e) => { if (e.target === bg) bg.remove(); } }, modal);
    document.addEventListener("keydown", function esc(e) { if (e.key === "Escape") { bg.remove(); document.removeEventListener("keydown", esc); } });
    document.body.append(bg); keyIn.focus();
  }
  btn.addEventListener("click", openSettings);
})();
