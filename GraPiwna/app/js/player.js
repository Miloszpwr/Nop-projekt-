// =====================================================================
//  player.js – widok zespołu (gracza)
// =====================================================================
import { DEMO, connect, getUid, r, serverNow, onConnection, onValue, get, set, update, remove, runTransaction, onDisconnect, serverTimestamp } from "./fb.js";
import { ROLES, ROLE_LABELS, CUSTOMERS, SUPPLIER, MAX_ORDER, totalCost } from "./engine.js";
import { $, h, fmt, fmtRatio, fmtTime, remainingMs, toast, showOnly, normRoom, errText, setConn, bootError, demoBadge } from "./common.js";

const SCREENS = ["s-loading", "s-join", "s-game"];
const KEY = "grapiwna.player";

const S = {
  room: null, role: null,
  meta: null, timer: null, view: null, myOrder: null, results: null,
  unsubs: [], orderUnsub: null, orderWeek: null, lastWeekSeen: null,
};

// ---------------------------------------------------------------- start
init();

async function init() {
  demoBadge(DEMO);
  try {
    await connect();
  } catch (e) {
    bootError(e);
    return;
  }
  onConnection(setConn);

  const saved = loadSession();
  const urlRoom = normRoom(new URLSearchParams(location.search).get("room"));
  if (saved) {
    try {
      const p = (await get(r(`games/${saved.room}/players/${saved.role}`))).val();
      if (p && p.uid === getUid()) return enterGame(saved.room, saved.role);
    } catch { /* brak dostępu – pokaż ekran dołączania */ }
  }
  showJoin(urlRoom || (saved && saved.room) || "");
}

function loadSession() {
  try { return JSON.parse(sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || "null"); } catch { return null; }
}
function saveSession(v) {
  const s = JSON.stringify(v);
  sessionStorage.setItem(KEY, s);
  localStorage.setItem(KEY, s);
}
function clearSession() { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); }

// ---------------------------------------------------------------- dołączanie
let playersUnsub = null;

function showJoin(prefill) {
  showOnly("s-join", SCREENS);
  $("#who").textContent = "";
  const input = $("#room-input");
  input.value = prefill;
  $("#room-form").onsubmit = async e => {
    e.preventDefault();
    await openRoom(normRoom(input.value));
  };
  if (prefill) openRoom(prefill);
}

async function openRoom(room) {
  $("#join-err").textContent = "";
  if (!room) return;
  try {
    const meta = (await get(r(`games/${room}/meta`))).val();
    if (!meta) { $("#join-err").textContent = `Nie ma gry o kodzie ${room}. Sprawdź kod u prowadzącego.`; return; }
  } catch (e) { $("#join-err").textContent = errText(e); return; }

  $("#room-input").value = room;
  $("#role-box").hidden = false;
  if (playersUnsub) playersUnsub();
  let first = true;
  playersUnsub = onValue(r(`games/${room}/players`), snap => {
    const players = snap.val() || {};
    // Powrót do roli po odświeżeniu: jeśli dokładnie jedna rola należy do tego urządzenia, wejdź od razu.
    if (first) {
      first = false;
      const mine = ROLES.filter(role => players[role] && players[role].uid === getUid());
      if (mine.length === 1) return enterGame(room, mine[0]);
    }
    renderRoles(room, players);
  });
}

function renderRoles(room, players) {
  const grid = $("#role-grid");
  grid.replaceChildren();
  for (const role of ROLES) {
    const p = players[role];
    const mine = p && p.uid === getUid();
    const taken = p && p.uid && !mine;
    grid.append(h("button", {
      type: "button",
      class: `role-btn ${taken ? "taken" : ""} ${mine ? "mine" : ""}`,
      disabled: taken,
      onclick: () => claimRole(room, role),
    }, h("strong", {}, ROLE_LABELS[role]), h("span", {}, taken ? "zajęta" : mine ? "Twoja – wróć" : "wolna")));
  }
}

async function claimRole(room, role) {
  const uid = getUid();
  try {
    const res = await runTransaction(r(`games/${room}/players/${role}`), cur => {
      if (!cur || !cur.uid || cur.uid === uid) return { uid, online: true, since: Date.now() };
      return undefined; // przerwij – rola zajęta
    });
    if (!res.committed) { toast("Ta rola jest już zajęta.", "bad"); return; }
    enterGame(room, role);
  } catch (e) { toast(errText(e), "bad"); }
}

// ---------------------------------------------------------------- gra
function enterGame(room, role) {
  if (playersUnsub) { playersUnsub(); playersUnsub = null; }
  S.room = room; S.role = role;
  saveSession({ room, role });
  showOnly("s-game", SCREENS);
  $("#who").textContent = `${ROLE_LABELS[role]} · pokój ${room}`;
  $("#g-role").textContent = ROLE_LABELS[role];
  const base = `games/${room}`;
  const pRef = r(`${base}/players/${role}`);

  // obecność (online/offline) – widoczna w panelu prowadzącego
  S.unsubs.push(onConnection(on => {
    if (!on) return;
    onDisconnect(r(`${base}/players/${role}/online`)).set(false).catch(() => {});
    update(pRef, { online: true, seen: serverTimestamp() }).catch(() => {});
  }));

  // wyrzucenie z roli przez prowadzącego
  S.unsubs.push(onValue(pRef, snap => {
    const p = snap.val();
    if (!p || p.uid !== getUid()) kicked();
  }));

  S.unsubs.push(onValue(r(`${base}/meta`), snap => { S.meta = snap.val(); onMeta(); }));
  S.unsubs.push(onValue(r(`${base}/timer`), snap => { S.timer = snap.val(); }));
  S.unsubs.push(onValue(r(`${base}/views/${role}`), snap => {
    const v = snap.val();
    S.view = v ? JSON.parse(v) : null;
    render();
  }, e => toast(errText(e), "bad")));
  S.unsubs.push(onValue(r(`${base}/results`), snap => {
    const v = snap.val();
    S.results = v ? JSON.parse(v) : null;
    render();
  }));

  $("#order-form").onsubmit = submitOrder;
  $("#leave-btn").onclick = leave;
  tick();
  setInterval(tick, 250);
}

function kicked() {
  if (!S.role) return;
  for (const u of S.unsubs) u();
  S.unsubs = [];
  clearSession();
  S.role = null;
  alert("Ta rola została zwolniona (przez prowadzącego lub wylogowanie). Dołącz ponownie.");
  location.reload();
}

async function leave() {
  if (!confirm("Na pewno zwolnić rolę? Inne urządzenie będzie mogło ją przejąć.")) return;
  const role = S.role, room = S.room;
  S.role = null;
  for (const u of S.unsubs) u();
  try {
    await onDisconnect(r(`games/${room}/players/${role}/online`)).cancel();
    await remove(r(`games/${room}/players/${role}`));
  } catch { /* ignoruj */ }
  clearSession();
  location.reload();
}

function onMeta() {
  const m = S.meta;
  if (!m) return;
  // subskrypcja własnego zamówienia w bieżącym tygodniu
  if (S.orderWeek !== m.weekKey) {
    if (S.orderUnsub) S.orderUnsub();
    S.orderWeek = m.weekKey;
    S.myOrder = null;
    S.orderUnsub = onValue(r(`games/${S.room}/orders/${m.weekKey}/${S.role}`), snap => {
      S.myOrder = snap.val();
      renderOrderStatus();
    }, () => {});
  }
  render();
}

async function submitOrder(e) {
  e.preventDefault();
  const input = $("#order-input");
  const q = Number(input.value);
  if (input.value === "" || !Number.isInteger(q) || q < 0 || q > MAX_ORDER) { toast(`Wpisz liczbę całkowitą od 0 do ${MAX_ORDER}.`, "bad"); return; }
  const m = S.meta;
  if (!m || m.status !== "running") { toast("Gra nie trwa.", "bad"); return; }
  $("#order-btn").disabled = true;
  try {
    await set(r(`games/${S.room}/orders/${m.weekKey}/${S.role}`), q);
    toast(`Zatwierdzono: ${q} beczek`, "good");
  } catch (err) {
    toast("Nie przyjęto zamówienia – runda jest właśnie zamykana albo już się skończyła. Sprawdź numer tygodnia.", "bad");
  } finally {
    $("#order-btn").disabled = false;
  }
}

// ---------------------------------------------------------------- render
function tick() {
  const el = $("#g-timer");
  const note = $("#g-timer-note");
  const m = S.meta;
  if (!m || m.status !== "running" || !S.timer) { el.textContent = "–:––"; note.textContent = ""; el.className = "timer"; return; }
  const ms = remainingMs(S.timer, serverNow());
  el.textContent = fmtTime(ms);
  el.className = "timer" + (ms <= 30000 ? " low" : "");
  note.textContent = S.timer.state !== "running" ? "pauza" : ms <= 0 ? "czas minął" : "do końca rundy";
}

function render() {
  const m = S.meta, v = S.view;
  if (!m) return;
  const lobby = m.status === "lobby" || !v || v.week === 0;
  const finished = m.status === "finished";
  $("#g-lobby").hidden = !lobby || finished;
  $("#g-main").hidden = lobby;
  $("#g-finished").hidden = !finished;
  $("#order-form").hidden = finished;
  $("#g-week").textContent = lobby ? "Przed startem" : `Tydzień ${m.week}`;
  if (finished) renderFinished();
  if (lobby || !v) return;

  if (S.lastWeekSeen !== null && S.lastWeekSeen !== v.week) {
    toast(`Tydzień ${v.week} – nowe dane na pulpicie`, "info");
    $("#order-input").value = "";
  }
  S.lastWeekSeen = v.week;

  const role = S.role;
  const custs = CUSTOMERS[role];
  const multi = custs.length > 1;
  const cur = v.current || {};
  const sumO = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const by = o => multi ? custs.map(c => `${ROLE_LABELS[c]}: ${o ? o[c] : 0}`).join(" · ") : "";

  $("#v-inv").textContent = fmt(v.inventory);
  $("#v-back").textContent = fmt(v.backlog);
  $("#v-back").parentElement.classList.toggle("warn", v.backlog > 0);
  $("#v-back-by").textContent = multi ? by(v.backlogBy) : "beczek";
  $("#v-inc").textContent = fmt(sumO(cur.incoming));
  $("#v-inc-by").textContent = multi ? by(cur.incoming) : "beczek (popyt klientów)";
  $("#v-rec").textContent = fmt(cur.received);
  $("#v-rec-unit").textContent = role === "browar" ? "beczek z produkcji" : "beczek";
  $("#v-ship").textContent = fmt(sumO(cur.shipped));
  $("#v-ship-by").textContent = multi ? by(cur.shipped) : "beczek klientom";

  $("#onorder-box").hidden = !v.showOnOrder;
  if (v.showOnOrder) $("#v-onorder").textContent = fmt(v.onOrder);

  $("#transit-title").textContent = role === "browar" ? "Produkcja w toku" : "Dostawy w drodze";
  $("#v-transit").replaceChildren(...(v.inTransit || []).map(t =>
    h("li", {}, h("span", {}, t.in === 1 ? "za 1 rundę" : `za ${t.in} rundy`), h("strong", {}, `${t.q} beczek`))));

  $("#v-rev").textContent = fmt(v.totals.revenue);
  $("#v-hold").textContent = fmt(v.totals.holding);
  $("#v-short").textContent = fmt(v.totals.shortage);
  $("#v-ratio").textContent = fmtRatio(v.totals);

  $("#order-label").textContent = role === "browar"
    // zlecenie z bieżącego tygodnia trafia na koniec kolejki produkcji -> gotowe za (długość kolejki + 1) rund = L_produkcja
    ? `Ile beczek warzymy? (zlecenie produkcji – gotowe za ${(v.inTransit || []).length + 1} ${(v.inTransit || []).length ? "rundy" : "rundę"})`
    : `Ile beczek zamawiacie u: ${ROLE_LABELS[SUPPLIER[role]]}?`;
  renderOrderStatus();
  renderHistory(v);
}

function renderOrderStatus() {
  const st = $("#order-status");
  const m = S.meta, v = S.view;
  if (!m || !v) return;
  const open = m.status === "running" && !m.lock;
  $("#order-btn").disabled = !open;
  $("#order-input").disabled = !open;
  if (m.lock) { st.textContent = "Runda jest zamykana…"; st.className = "muted"; return; }
  if (S.myOrder !== null && S.myOrder !== undefined) {
    st.textContent = `✔ Zatwierdzono: ${S.myOrder} beczek. Możecie zmienić decyzję do końca rundy.`;
    st.className = "ok";
  } else {
    st.textContent = `Jeszcze nie zatwierdzono. Bez decyzji powtórzymy Wasze ostatnie zamówienie (${v.lastOrder}).`;
    st.className = "muted";
  }
}

function renderHistory(v) {
  const multi = CUSTOMERS[S.role].length > 1;
  const sumO = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const head = h("tr", {},
    ...["Tydz.", "Odebrano", S.role.startsWith("sklep") ? "Popyt" : "Zamówienia", "Wysłano", "Zapas", "Zaległości",
      S.role === "browar" ? "Produkcja" : "Zamówienie", "Zysk", "Koszty"].map(t => h("th", {}, t)));
  const rows = [...(v.history || [])].reverse().map(x => h("tr", {},
    h("td", {}, x.week),
    h("td", { class: "num" }, x.received),
    h("td", { class: "num", title: multi ? JSON.stringify(x.incoming) : "" }, sumO(x.incoming)),
    h("td", { class: "num" }, sumO(x.shipped)),
    h("td", { class: "num" }, x.inventory),
    h("td", { class: "num" + (x.backlog > 0 ? " bad" : "") }, x.backlog),
    h("td", { class: "num" }, x.order === null ? "…" : x.order + (x.auto ? "*" : "")),
    h("td", { class: "num" }, fmt(x.revenue)),
    h("td", { class: "num" }, fmt(x.holding + x.shortage)),
  ));
  $("#v-hist").replaceChildren(h("thead", {}, head), h("tbody", {}, ...rows));
}

function renderFinished() {
  const res = S.results;
  if (!res) { $("#fin-me").textContent = "Czekamy na wyniki…"; return; }
  const lb = res.leaderboard;
  const idx = lb.findIndex(x => x.role === S.role);
  const me = lb[idx];
  $("#fin-me").textContent = me
    ? `Wasze miejsce: ${idx + 1} z ${lb.length}. Proporcja zysk/koszt: ${fmtRatio(me)}.`
    : "";
  const head = h("tr", {}, ...["#", "Zespół", "Zysk", "Koszt mag.", "Koszt braków", "Koszt razem", "Zysk/Koszt"].map(t => h("th", {}, t)));
  const rows = lb.map((x, i) => h("tr", { class: x.role === S.role ? "me" : "" },
    h("td", {}, i + 1), h("td", {}, ROLE_LABELS[x.role]),
    h("td", { class: "num" }, fmt(x.revenue)), h("td", { class: "num" }, fmt(x.holding)),
    h("td", { class: "num" }, fmt(x.shortage)), h("td", { class: "num" }, fmt(totalCost(x))),
    h("td", { class: "num strong" }, fmtRatio(x))));
  $("#fin-table").replaceChildren(h("thead", {}, head), h("tbody", {}, ...rows));
}
