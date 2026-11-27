/*
 * Research Trailmap: standalone platform layer.
 *
 * Inside claude.ai the app uses window.claude (Claude, a database and file
 * storage provided by the viewer). Outside claude.ai none of that exists, so
 * this file provides the same interface using:
 *   - IndexedDB in the user's own browser for the map, notes and PDFs
 *   - the user's own Anthropic API key for Claude (official SDK, browser mode)
 * If window.claude already exists, this file does nothing.
 *
 * Copyright (c) 2026 Bisma Majeed. MIT licence.
 */
(() => {
  "use strict";
  if (window.claude && typeof window.claude.use === "function") return;

  const SDK_URL = "https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.8.0/+esm";
  const DB_NAME = "research-trailmap";
  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  document.documentElement.dataset.standalone = "true";

  // ---------- IndexedDB ----------
  function openIdb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("docs")) db.createObjectStore("docs", { keyPath: "path" });
        if (!db.objectStoreNames.contains("blobs")) db.createObjectStore("blobs", { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  const tx = (idb, store, mode, fn) => new Promise((resolve, reject) => {
    const t = idb.transaction(store, mode); const s = t.objectStore(store);
    const out = fn(s);
    t.oncomplete = () => resolve(out && "result" in out ? out.result : undefined);
    t.onerror = () => reject(t.error);
  });

  // ---------- document store (same shape as the claude.ai db capability) ----------
  const docs = new Map();
  const listeners = new Set();
  let idb = null;
  const parentOf = (path) => path.split("/").slice(0, -1).join("/");
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const meta = { fromCache: false, hasPendingWrites: false };
  const docSnap = (path) => {
    const d = docs.get(path);
    return { id: path.split("/").pop(), exists: !!d, data: () => (d ? clone(d) : undefined), metadata: meta };
  };
  function colSnap(path, order) {
    let list = [...docs.keys()].filter((k) => parentOf(k) === path).map(docSnap);
    if (order) {
      const [f, dir] = order;
      list.sort((a, b) => { const x = a.data()[f], y = b.data()[f]; if (x === y) return 0; if (x === undefined) return 1; if (y === undefined) return -1; return (x < y ? -1 : 1) * (dir === "desc" ? -1 : 1); });
    } else list.sort((a, b) => (a.id < b.id ? -1 : 1));
    return { docs: list, size: list.length, empty: !list.length, metadata: meta, docChanges: () => [] };
  }
  let pending = new Set(), scheduled = false;
  function changed(path) {
    pending.add(path);
    if (scheduled) return; scheduled = true;
    setTimeout(() => {
      scheduled = false; const paths = pending; pending = new Set();
      for (const l of listeners) {
        const hit = [...paths].some((p) => (l.kind === "doc" ? p === l.path : parentOf(p) === l.path));
        if (hit) try { l.fire(); } catch (e) { console.error(e); }
      }
    }, 0);
  }
  function persist(path) {
    if (!idb) return;
    const d = docs.get(path);
    tx(idb, "docs", "readwrite", (s) => (d ? s.put({ path, data: d }) : s.delete(path))).catch((e) => console.error("save failed", e));
  }
  const randomId = (n = 20) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join(""); };
  const reject = (code, message) => Promise.reject({ code, message });

  function docRef(path) {
    return {
      id: path.split("/").pop(), path,
      get: async () => docSnap(path),
      set: async (data) => { docs.set(path, clone(data)); persist(path); changed(path); },
      update: async (data) => {
        const cur = docs.get(path); if (!cur) return reject("invalid_argument", "Document does not exist: " + path);
        docs.set(path, { ...cur, ...clone(data) }); persist(path); changed(path);
      },
      delete: async () => { docs.delete(path); persist(path); changed(path); },
      onSnapshot(next) {
        const l = { kind: "doc", path, fire: () => next(docSnap(path)) };
        listeners.add(l); setTimeout(l.fire, 0); return () => listeners.delete(l);
      },
      collection: (sub) => colRef(path + "/" + sub),
    };
  }
  function query(path, order) {
    return {
      orderBy: (f, dir) => query(path, [f, dir || "asc"]),
      where: () => query(path, order), limit: () => query(path, order),
      get: async () => colSnap(path, order),
      onSnapshot(next) {
        const l = { kind: "col", path, fire: () => next(colSnap(path, order)) };
        listeners.add(l); setTimeout(l.fire, 0); return () => listeners.delete(l);
      },
    };
  }
  function colRef(path) {
    return { ...query(path), path, doc: (id) => docRef(path + "/" + (id || randomId())), add: async (data) => { const r = docRef(path + "/" + randomId()); await r.set(data); return r; } };
  }
  const db = { doc: docRef, collection: colRef };

  // ---------- PDF storage ----------
  const blobUrls = new Map();
  const assets = {
    async upload(blob, opts) {
      const id = randomId(32); const type = (opts && opts.type) || blob.type || "application/pdf";
      await tx(idb, "blobs", "readwrite", (s) => s.put({ id, blob, type }));
      const url = URL.createObjectURL(blob); blobUrls.set(id, url);
      return { id, url, sizeBytes: blob.size, contentType: type };
    },
    async delete(ref) {
      const id = String(ref).replace(/^\/_blob\//, "");
      await tx(idb, "blobs", "readwrite", (s) => s.delete(id));
      return { deleted: true };
    },
    async list() { return { assets: [], usage: { files: 0, bytes: 0, maxFiles: Infinity, maxBytes: Infinity } }; },
  };
  // The app reads stored PDFs from "/_blob/<id>"; serve those from IndexedDB.
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input && input.url;
    if (url && url.startsWith("/_blob/")) {
      const id = url.slice(7);
      const row = await tx(idb, "blobs", "readonly", (s) => s.get(id));
      return row ? new Response(row.blob, { headers: { "content-type": row.type } }) : new Response("not found", { status: 404 });
    }
    return realFetch(input, init);
  };

  // ---------- Claude, with the user's own API key ----------
  const MODELS = [
    { id: "claude-opus-5-5", label: "Claude Opus 5.5 (most capable)" },
    { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5 (faster, cheaper)" },
    { id: "claude-haiku-5-5", label: "Claude Haiku 5.5 (fastest, cheapest)" },
  ];
  const settings = {
    get key() { return LS.get("rt-api-key") || ""; },
    get model() { return LS.get("rt-model") || MODELS[0].id; },
  };
  let sdkPromise = null;
  const loadSdk = () => (sdkPromise ||= import(SDK_URL).then((m) => m.default || m.Anthropic));

  async function run(input, opts = {}) {
    if (!settings.key) throw { code: "no_key", message: "Add your Anthropic API key in Settings to use AI features." };
    const Anthropic = await loadSdk();
    const client = new Anthropic({ apiKey: settings.key, dangerouslyAllowBrowser: true });
    const messages = typeof input === "string" ? [{ role: "user", content: input }] : input.map((m) => ({ role: m.role, content: m.content }));
    const tools = (opts.tools || []).map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema || { type: "object", properties: {} } }));
    const byName = new Map((opts.tools || []).map((t) => [t.name, t]));
    let final = null;
    try {
      for (let round = 0; round < 8; round++) {
        const req = { model: settings.model, max_tokens: 16000, messages };
        if (tools.length) req.tools = tools;
        const res = await client.messages.create(req, { signal: opts.signal });
        final = res;
        if (res.stop_reason === "refusal") throw { code: "refused", message: "Claude declined this request." };
        if (res.stop_reason === "pause_turn") { messages.push({ role: "assistant", content: res.content }); continue; }
        if (res.stop_reason !== "tool_use") break;
        messages.push({ role: "assistant", content: res.content });
        const uses = res.content.filter((b) => b.type === "tool_use");
        const results = await Promise.all(uses.map(async (u) => {
          const tool = byName.get(u.name);
          try {
            if (!tool) throw new Error("Unknown tool " + u.name);
            const out = await tool.execute(u.input || {}, { signal: opts.signal || new AbortController().signal });
            return { type: "tool_result", tool_use_id: u.id, content: typeof out === "string" ? out : JSON.stringify(out) };
          } catch (e) {
            return { type: "tool_result", tool_use_id: u.id, content: "Error: " + (e && e.message ? e.message : String(e)), is_error: true };
          }
        }));
        messages.push({ role: "user", content: results });
      }
    } catch (e) {
      if (e && e.code) throw e;
      if (opts.signal && opts.signal.aborted) throw { code: "cancelled", message: "Stopped." };
      const status = e && e.status;
      if (status === 401 || status === 403) throw { code: "bad_key", message: "Anthropic rejected the API key. Check it in Settings." };
      if (status === 429) throw { code: "rate_limited", message: "Rate limit reached. Try again shortly." };
      throw { code: "upstream_error", message: (e && e.message) || "Request failed." };
    }
    const text = (final?.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
    if (!text) throw { code: "empty_completion", message: "Claude returned no text." };
    if (opts.onText) try { opts.onText({ text, delta: text }); } catch {}
    return { text, truncated: final.stop_reason === "max_tokens", modelTierApplied: "default" };
  }
  function parseJson(text) {
    try { return JSON.parse(text); } catch {}
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/); if (fence) try { return JSON.parse(fence[1]); } catch {}
    const a = text.search(/[{[]/), b = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
    if (a >= 0 && b > a) try { return JSON.parse(text.slice(a, b + 1)); } catch {}
    throw { code: "invalid_json", message: "The reply was not valid JSON.", text };
  }
  const sample = (input, opts) => run(input, opts);
  sample.json = async (input, opts) => parseJson((await run(input, opts)).text);
  sample.limits = async () => ({ maxPromptBytes: 262144, tools: { maxCount: 10 } });

  const user = { canEdit: async () => true, isOwner: async () => true, can: async () => true, id: async () => "local", me: async () => ({ id: "local", name: "You" }) };

  // ---------- startup: open the database, load the demo on first visit ----------
  const ready = (async () => {
    idb = await openIdb();
    const rows = await tx(idb, "docs", "readonly", (s) => s.getAll());
    for (const r of rows || []) docs.set(r.path, r.data);
    if (!docs.size && !LS.get("rt-demo-dismissed")) {
      try {
        const demo = await (await realFetch("demo/research-map.json")).json();
        for (const d of demo.docs || []) { docs.set(d.path, d.data); persist(d.path); }
        LS.set("rt-demo", "1");
      } catch (e) { console.warn("Demo map could not be loaded", e); }
    }
  })();

  window.claude = {
    use: async (name) => {
      await ready;
      return { db, assets, sample, user }[name] || null;
    },
  };

  // ---------- Settings panel, export/import, demo banner ----------
  window.ResearchTrailmap = {
    MODELS, settings, ready,
    saveSettings(key, model) { if (key) LS.set("rt-api-key", key.trim()); else LS.del("rt-api-key"); if (model) LS.set("rt-model", model); },
    async exportMap() {
      await ready;
      return { format: "research-trailmap", version: 1, exportedAt: new Date().toISOString(), docs: [...docs].map(([path, data]) => ({ path, data })) };
    },
    async importMap(obj) {
      await ready;
      if (!obj || obj.format !== "research-trailmap" || !Array.isArray(obj.docs)) throw new Error("This file isn't a Research Trailmap export.");
      await tx(idb, "docs", "readwrite", (s) => s.clear());
      docs.clear();
      for (const d of obj.docs) { docs.set(d.path, d.data); persist(d.path); }
      LS.del("rt-demo"); LS.set("rt-demo-dismissed", "1");
    },
    async startOwnMap() {
      await ready;
      await tx(idb, "docs", "readwrite", (s) => s.clear());
      await tx(idb, "blobs", "readwrite", (s) => s.clear());
      docs.clear(); LS.del("rt-demo"); LS.set("rt-demo-dismissed", "1");
      try { localStorage.removeItem("cr-cam"); localStorage.removeItem("cr-last"); } catch {}
    },
    isDemo: () => LS.get("rt-demo") === "1",
  };
})();
