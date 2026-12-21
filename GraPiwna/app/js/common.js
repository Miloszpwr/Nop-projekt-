// Wspólne drobiazgi dla widoku gracza i panelu prowadzącego.
import { ratio } from "./engine.js";

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Tworzy element: h('div', {class:'x', onclick: fn}, 'tekst', dziecko...) */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

const nf = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmt = n => (n === null || n === undefined ? "–" : nf.format(n));
export const fmtRatio = t => {
  const r = ratio(t);
  return r === Infinity ? "∞" : nf2.format(r);
};

export function fmtTime(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Pozostały czas rundy wg stanu zegara z bazy. */
export function remainingMs(timer, now) {
  if (!timer) return 0;
  if (timer.state === "running") return Math.max(0, (timer.endsAt || 0) - now);
  return Math.max(0, timer.remainingMs || 0);
}

export function toast(msg, kind = "") {
  let box = $("#toasts");
  if (!box) { box = h("div", { id: "toasts" }); document.body.append(box); }
  const t = h("div", { class: `toast ${kind}` }, msg);
  box.append(t);
  setTimeout(() => t.remove(), 4500);
}

export function showOnly(id, ids) {
  for (const x of ids) { const el = document.getElementById(x); if (el) el.hidden = x !== id; }
}

export const normRoom = s => String(s || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

export function errText(e) {
  const m = String(e && (e.code || e.message) || e);
  if (m.includes("PERMISSION_DENIED") || m.includes("permission")) return "Brak uprawnień (operacja odrzucona przez bazę).";
  if (m === "CONFIG") return "Brak konfiguracji Firebase – uzupełnij plik js/firebase-config.js.";
  if (m.includes("auth/operation-not-allowed") || m.includes("admin-restricted")) return "Włącz logowanie anonimowe w Firebase (Authentication → Sign-in method → Anonymous).";
  return m;
}

/** Ekran błędu startu (np. brak konfiguracji Firebase) + przycisk trybu demo. */
export function bootError(e) {
  const msg = $("#loading-msg");
  msg.textContent = "Nie udało się połączyć: " + errText(e);
  msg.className = "err";
  const demoUrl = new URL(location.href);
  demoUrl.searchParams.set("demo", "1");
  msg.after(h("p", { class: "muted small" },
    "Chcesz najpierw wypróbować grę bez Firebase? ",
    h("a", { href: demoUrl.href }, "Uruchom tryb demo"),
    " – wszystko działa w tej jednej przeglądarce (otwórz panel prowadzącego i zespoły w osobnych kartach)."));
}

/** Widoczny znacznik trybu demo w pasku u góry. */
export function demoBadge(isDemo) {
  if (!isDemo) return;
  const off = new URL(location.href);
  off.searchParams.set("demo", "0");
  $(".topbar .brand").after(h("a", { class: "demo-badge", href: off.href, title: "Kliknij, aby wyjść z trybu demo" }, "TRYB DEMO ✕"));
}

export function setConn(online) {
  const el = $("#conn");
  if (!el) return;
  el.textContent = online ? "● połączono" : "● brak połączenia";
  el.className = `conn ${online ? "on" : "off"}`;
}
