// עורך ויזואלי מקומי. שימוש: node server.mjs <תיקיית האתר> [פורט]
// עובד רק על המחשב הזה (127.0.0.1), בלי חבילות להתקנה ובלי שליחת מידע החוצה.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const VOID = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
const RAW = new Set(["script", "style", "textarea", "title", "noscript", "iframe", "template"]);
const BLOCK = new Set("address article aside blockquote div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p section table ul".split(" "));
const PROPS = new Set(["font-size", "color", "background-color", "text-align", "width", "margin-top", "margin-bottom", "translate", "display"]);
const okValue = v => typeof v === "string" && v.length < 60 && /^[#\w.%\- ()]+$/.test(v);

// קורא את ה-HTML ומחזיר לכל תגית את המיקום המדויק שלה בקובץ
export function parse(src) {
  const nodes = [], stack = [];
  const top = () => stack[stack.length - 1];
  const close = (n, at, end) => { n.ce = at; n.end = end; };
  const text = (a, b) => {
    const t = src.slice(a, b); if (!t.trim() || !stack.length) return;
    const s = a + t.length - t.trimStart().length, e = a + t.trimEnd().length;
    nodes[top()].texts.push({ s, e });
  };
  let i = 0;
  while (i < src.length) {
    let lt = src.indexOf("<", i);
    while (lt >= 0 && !/[a-zA-Z!/?]/.test(src[lt + 1] || "")) lt = src.indexOf("<", lt + 1);
    if (lt < 0) { text(i, src.length); break; }
    text(i, lt);
    if (src.startsWith("<!--", lt)) { const e = src.indexOf("-->", lt + 4); i = e < 0 ? src.length : e + 3; continue; }
    if (/[!?]/.test(src[lt + 1])) { const e = src.indexOf(">", lt); i = e < 0 ? src.length : e + 1; continue; }
    const closing = src[lt + 1] === "/";
    const name = (/^[a-zA-Z][^\s/>]*/.exec(src.slice(lt + (closing ? 2 : 1), lt + 80)) || [""])[0].toLowerCase();
    let j = lt + 1, q = "";
    for (; j < src.length; j++) { const c = src[j]; if (q) { if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; else if (c === ">") break; }
    const oe = Math.min(j + 1, src.length);
    if (closing) {
      const k = stack.map(x => nodes[x].tag).lastIndexOf(name);
      if (k >= 0) while (stack.length > k) { const n = nodes[stack.pop()]; close(n, lt, stack.length === k ? oe : lt); }
      i = oe; continue;
    }
    if (stack.length) { const t = nodes[top()].tag; if ((t === "li" && name === "li") || (t === "p" && BLOCK.has(name))) close(nodes[stack.pop()], lt, lt); }
    const n = { n: nodes.length, tag: name, s: lt, oe, ce: oe, end: oe, parent: stack.length ? top() : -1, texts: [] };
    nodes.push(n); i = oe;
    if (VOID.has(name) || src[oe - 2] === "/" && stack.some(x => nodes[x].tag === "svg")) continue;
    if (RAW.has(name)) {
      const m = new RegExp("</" + name + "\\s*>", "i").exec(src.slice(oe));
      close(n, m ? oe + m.index : src.length, m ? oe + m.index + m[0].length : src.length); i = n.end; continue;
    }
    stack.push(n.n);
  }
  while (stack.length) close(nodes[stack.pop()], src.length, src.length);
  return nodes;
}

const attr = (open, k) => { const m = new RegExp(`\\s${k}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(open); return m ? m[2] ?? m[3] ?? m[4] : null; };
const escA = v => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const escT = v => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function setAttr(open, k, v) {
  const re = new RegExp(`(\\s${k}\\s*=\\s*)("[^"]*"|'[^']*'|[^\\s>]+)`, "i");
  if (re.test(open)) return open.replace(re, (m, a) => `${a}"${escA(v)}"`);
  return open.replace(/^<[^\s/>]+/, m => `${m} ${k}="${escA(v)}"`);
}

const BLOCK_RE = /<style id="visual-edits">[\s\S]*?<\/style>\n?/;
export function readStyles(src) {
  const out = {}, m = BLOCK_RE.exec(src); if (!m) return out;
  let dev = "base";
  for (const line of m[0].split("\n")) {
    if (line.startsWith("@media (max-width")) dev = "mob";
    else if (line === "}") dev = "base";
    const r = /^\s*\[data-edit="([\w-]+)"\]\{(.*)\}$/.exec(line); if (!r) continue;
    const o = ((out[r[1]] ??= { base: {}, mob: {} })[dev]);
    for (const d of r[2].split(";")) { const c = d.indexOf(":"); if (c > 0) { const k = d.slice(0, c).trim(), v = d.slice(c + 1).replace("!important", "").trim(); if (PROPS.has(k) && okValue(v)) o[k] = v; } }
  }
  return out;
}
export function cssOf(styles) {
  const rule = (id, o) => { const d = Object.entries(o).map(([k, v]) => `${k}:${v}!important`).join(";"); return d && `[data-edit="${id}"]{${d}}`; };
  const pick = (o, f) => Object.fromEntries(Object.entries(o).filter(([k]) => f(k)));
  const L = f => Object.entries(styles).map(([id, s]) => f(id, s)).filter(Boolean);
  const all = L((id, s) => rule(id, pick(s.base, k => k !== "translate")));
  const desk = L((id, s) => rule(id, pick(s.base, k => k === "translate")));
  const mob = L((id, s) => rule(id, s.mob));
  return [...all, ...(desk.length ? ["@media (min-width:768px){", ...desk, "}"] : []), ...(mob.length ? ["@media (max-width:767px){", ...mob, "}"] : [])].join("\n");
}

// מחיל את השינויים על קוד המקור. כל מה שלא נערך נשאר בדיוק כמו שהיה.
export function apply(src, edits = {}, orders = {}) {
  const nodes = parse(src), kids = {};
  for (const n of nodes) (kids[n.parent] ??= []).push(n.n);
  const styles = readStyles(src), used = new Set(nodes.map(n => attr(src.slice(n.s, n.oe), "data-edit")).filter(Boolean));
  const opens = {}, texts = {};
  for (const [key, e] of Object.entries(edits)) {
    const n = nodes[key]; if (!n) throw Error("האלמנט לא נמצא");
    let open = src.slice(n.s, n.oe);
    for (const k of ["src", "alt", "href"]) if (typeof e[k] === "string") {
      if (k !== "alt" && /^\s*(javascript|vbscript|data:text)/i.test(e[k])) throw Error("קישור לא תקין");
      open = setAttr(open, k, e[k]); if (k === "src") open = open.replace(/\ssrcset\s*=\s*("[^"]*"|'[^']*')/i, "");
    }
    if (e.base || e.mob) {
      const clean = o => { for (const [k, v] of Object.entries(o || {})) if (!PROPS.has(k) || !okValue(v)) throw Error("ערך עיצוב לא תקין: " + k); return o || {}; };
      let id = attr(open, "data-edit");
      if (!id) { let c = 1; while (used.has("e" + c)) c++; id = "e" + c; used.add(id); open = setAttr(open, "data-edit", id); }
      styles[id] = { base: clean(e.base), mob: clean(e.mob) };
    }
    opens[key] = open; if (e.texts) texts[key] = e.texts;
  }
  const out = n => (opens[n.n] ?? src.slice(n.s, n.oe)) + inner(n) + src.slice(n.ce, n.end);
  const inner = n => {
    const ch = kids[n.n] || [], ord = orders[n.n] || ch;
    if (ord.length !== ch.length || [...ord].sort((a, b) => a - b).some((x, i) => x !== ch[i])) throw Error("סדר לא תקין");
    const parts = [...ch.map((c, k) => ({ s: nodes[c].s, e: nodes[c].end, t: () => out(nodes[ord[k]]) })),
      ...n.texts.map((t, k) => ({ s: t.s, e: t.e, t: () => typeof texts[n.n]?.[k] === "string" ? escT(texts[n.n][k]) : src.slice(t.s, t.e) }))].sort((a, b) => a.s - b.s);
    let p = n.oe, r = ""; for (const x of parts) { r += src.slice(p, x.s) + x.t(); p = x.e; }
    return r + src.slice(p, n.ce);
  };
  let r = "", p = 0;
  for (const c of kids[-1] || []) { r += src.slice(p, nodes[c].s) + out(nodes[c]); p = nodes[c].end; }
  r += src.slice(p);
  const css = cssOf(styles); r = r.replace(BLOCK_RE, "");
  if (css) { const b = `<style id="visual-edits">\n${css}\n</style>\n`; const h = r.search(/<\/head\s*>/i); r = h < 0 ? b + r : r.slice(0, h) + b + r.slice(h); }
  return r;
}

export function tagged(src) { // עותק לתצוגה בלבד, עם מספר על כל תגית
  let r = "", p = 0;
  for (const n of parse(src)) { const at = n.s + 1 + n.tag.length; r += src.slice(p, at) + ` data-ve="${n.n}"`; p = at; }
  return r + src.slice(p);
}
export function model(src) {
  const st = readStyles(src);
  return parse(src).map(n => { const o = src.slice(n.s, n.oe), id = attr(o, "data-edit"); return { n: n.n, tag: n.tag, parent: n.parent, texts: n.texts.map(t => src.slice(t.s, t.e)), src: attr(o, "src"), alt: attr(o, "alt"), href: attr(o, "href"), style: (id && st[id]) || { base: {}, mob: {} } }; });
}

function start(rootArg, port) {
  const root = fs.realpathSync(path.resolve(rootArg)), here = path.dirname(fileURLToPath(import.meta.url));
  if (!fs.statSync(root).isDirectory()) throw Error("צריך לתת תיקייה");
  const token = crypto.randomBytes(18).toString("hex"), hash = b => crypto.createHash("sha256").update(b).digest("hex");
  const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".avif": "image/avif", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".mp4": "video/mp4", ".webm": "video/webm", ".woff2": "font/woff2", ".woff": "font/woff" };
  const safe = rel => { const f = path.resolve(root, "." + path.sep + rel); if (f !== root && !f.startsWith(root + path.sep)) return null; try { const r = fs.realpathSync(f); return r === root || r.startsWith(root + path.sep) ? r : null; } catch { return null; } };
  const list = (dir = root, o = []) => { for (const d of fs.readdirSync(dir, { withFileTypes: true })) { if (d.name.startsWith(".") || d.name === "node_modules") continue; const f = path.join(dir, d.name); if (d.isDirectory()) list(f, o); else o.push(path.relative(root, f).split(path.sep).join("/")); } return o; };
  const srv = http.createServer((q, s) => {
    const send = (c, b, t = "application/json; charset=utf-8") => { s.writeHead(c, { "content-type": t, "cache-control": "no-store", "x-content-type-options": "nosniff" }); s.end(b); };
    const p = srv.address().port;
    if (![`127.0.0.1:${p}`, `localhost:${p}`].includes(q.headers.host)) return send(403, "{}");
    try {
      const u = new URL(q.url, "http://x"), rel = decodeURIComponent(u.pathname).slice(1);
      if (rel === "__edit") return send(200, fs.readFileSync(path.join(here, "editor.html"), "utf8").replace("__TOKEN__", token), T[".html"]);
      if (rel.startsWith("__ve/")) {
        if (q.headers["x-ve-token"] !== token) return send(403, "{}");
        if (rel === "__ve/files") { const f = list(); return send(200, JSON.stringify({ pages: f.filter(x => /\.html?$/i.test(x)), images: f.filter(x => /\.(webp|avif|png|jpe?g|svg|gif)$/i.test(x)) })); }
        if (rel === "__ve/model") { const f = safe(u.searchParams.get("page")); if (!f) return send(404, "{}"); const b = fs.readFileSync(f, "utf8"); return send(200, JSON.stringify({ hash: hash(b), nodes: model(b) })); }
        if (rel === "__ve/save" && q.method === "POST") {
          let body = ""; q.setEncoding("utf8"); q.on("data", d => { body += d; if (body.length > 5e6) q.destroy(); });
          q.on("end", () => { try {
            const d = JSON.parse(body), f = safe(d.page); if (!f || !/\.html?$/i.test(f)) return send(404, '{"error":"העמוד לא נמצא"}');
            const src = fs.readFileSync(f, "utf8"); if (hash(src) !== d.hash) return send(409, '{"error":"הקובץ השתנה מאז שנפתח. רעננו את העורך ונסו שוב."}');
            const next = apply(src, d.edits, d.orders), bk = path.join(path.dirname(root), "visual-editor-backups"); fs.mkdirSync(bk, { recursive: true });
            const name = d.page.replace(/[\\/]/g, "_").replace(/\.html?$/i, "") + "-" + new Date().toISOString().replace(/[:.]/g, "-") + ".html";
            fs.writeFileSync(path.join(bk, name), src); fs.writeFileSync(f, next); send(200, JSON.stringify({ ok: true, backup: name }));
          } catch (e) { send(400, JSON.stringify({ error: e.message })); } }); return;
        }
        return send(404, "{}");
      }
      let f = safe(rel || "index.html"); if (f && fs.statSync(f).isDirectory()) f = safe(path.join(rel, "index.html"));
      if (!f) return send(404, "404", "text/plain");
      const t = T[path.extname(f).toLowerCase()] || "application/octet-stream";
      if (u.searchParams.has("__ve") && /\.html?$/i.test(f)) return send(200, tagged(fs.readFileSync(f, "utf8")), t);
      send(200, fs.readFileSync(f), t);
    } catch (e) { send(500, JSON.stringify({ error: e.message })); }
  });
  let tries = 0; srv.on("error", e => { if (e.code === "EADDRINUSE" && tries++ < 20) srv.listen(++port, "127.0.0.1"); else { console.error(e.message); process.exit(1); } });
  srv.listen(port, "127.0.0.1", () => console.log(`העורך פתוח: http://127.0.0.1:${srv.address().port}/__edit`));
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  if (!process.argv[2]) { console.error("שימוש: node server.mjs <תיקיית האתר> [פורט]"); process.exit(1); }
  start(process.argv[2], Number(process.argv[3]) || 8730);
}
