// =====================================================================
//  fake-db.js – TRYB DEMO: minimalna imitacja Firebase Realtime Database
//  w localStorage. Działa bez internetu, w jednej przeglądarce (kilka kart).
//  NIE sprawdza reguł bezpieczeństwa – służy tylko do ćwiczeń i testów.
// =====================================================================
const KEY = "grapiwna.demo.db";
const clone = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
const split = p => String(p).split("/").filter(Boolean);
const isEmpty = v => v === null || v === undefined || (typeof v === "object" && Object.keys(v).length === 0);

let data = load();
const listeners = new Set();

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(data)); }

// zmiany z innych kart
window.addEventListener("storage", e => {
  if (e.key === KEY) { data = load(); notify(); }
});

function readAt(path) {
  if (path === ".info/connected") return true;
  if (path === ".info/serverTimeOffset") return 0;
  let cur = data;
  for (const k of split(path)) {
    if (cur === null || typeof cur !== "object") return null;
    cur = cur[k];
  }
  return isEmpty(cur) ? null : clone(cur);
}

function resolve(v) {
  if (v && typeof v === "object") {
    if (v[".sv"] === "timestamp") return Date.now();
    const out = Array.isArray(v) ? [] : {};
    for (const [k, x] of Object.entries(v)) {
      const y = resolve(x);
      if (y !== null && y !== undefined) out[k] = y;
    }
    return out;
  }
  return v;
}

function writeAt(path, val) {
  const ks = split(path);
  const v = resolve(clone(val));
  if (!ks.length) { data = v || {}; return; }
  let cur = data;
  const trail = [];
  for (const k of ks.slice(0, -1)) {
    if (cur[k] === null || typeof cur[k] !== "object") cur[k] = {};
    trail.push([cur, k]);
    cur = cur[k];
  }
  const last = ks[ks.length - 1];
  if (isEmpty(v)) delete cur[last]; else cur[last] = v;
  // usuń puste gałęzie (jak w Firebase)
  for (let i = trail.length - 1; i >= 0; i--) {
    const [parent, k] = trail[i];
    if (isEmpty(parent[k])) delete parent[k]; else break;
  }
}

function snap(path) {
  const v = readAt(path);
  return { val: () => clone(v), exists: () => v !== null, key: split(path).pop() || null };
}

function notify() {
  for (const l of [...listeners]) {
    const json = JSON.stringify(readAt(l.path));
    if (json !== l.last) { l.last = json; try { l.cb(snap(l.path)); } catch (e) { console.error(e); } }
  }
}
let pending = false;
function commit() {
  save();
  if (!pending) { pending = true; queueMicrotask(() => { pending = false; notify(); }); }
}

export function demoUid() {
  const forced = new URLSearchParams(location.search).get("uid");
  if (forced) return "demo-" + forced;
  let id = sessionStorage.getItem("grapiwna.demo.uid");
  if (!id) { id = "demo-" + Math.random().toString(36).slice(2, 10); sessionStorage.setItem("grapiwna.demo.uid", id); }
  return id;
}

export const ref = path => ({ path: split(path).join("/") || "" , toString() { return this.path; } });
export function onValue(ref, cb) {
  const l = { path: ref.path, cb, last: undefined };
  listeners.add(l);
  setTimeout(() => { if (listeners.has(l)) { l.last = JSON.stringify(readAt(l.path)); cb(snap(l.path)); } }, 0);
  return () => listeners.delete(l);
}
export async function get(ref) { return snap(ref.path); }
// przed każdym zapisem wczytaj świeże dane (inne karty mogły coś zmienić)
export async function set(ref, v) { data = load(); writeAt(ref.path, v); commit(); }
export async function remove(ref) { data = load(); writeAt(ref.path, null); commit(); }
export async function update(ref, obj) {
  data = load();
  for (const [k, v] of Object.entries(obj)) writeAt(`${ref.path}/${k}`, v);
  commit();
}
export async function runTransaction(ref, fn) {
  data = load();
  const nv = fn(readAt(ref.path));
  if (nv === undefined) return { committed: false, snapshot: snap(ref.path) };
  writeAt(ref.path, nv);
  commit();
  return { committed: true, snapshot: snap(ref.path) };
}
export function onDisconnect() {
  return { set: async () => {}, cancel: async () => {}, remove: async () => {} };
}
export const serverTimestamp = () => ({ ".sv": "timestamp" });

export function clearDemo() { data = {}; save(); notify(); }
