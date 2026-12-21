// =====================================================================
//  host.js – panel prowadzącego. Przeglądarka prowadzącego jest „silnikiem”:
//  to ona przelicza rundy i zapisuje wyniki do bazy.
// =====================================================================
import { DEMO, connect, getUid, r, serverNow, onConnection, onValue, get, set, update, remove, runTransaction, serverTimestamp } from "./fb.js";
import {
  ROLES, ROLE_LABELS, CUSTOMERS, MAX_ORDER, defaultSettings, sanitizeSettings, parseDemand, createGame, beginRound, advance,
  buildAllViews, computeResults, normalizeState, demandFor,
} from "./engine.js";
import { $, h, fmtRatio, fmtTime, remainingMs, toast, showOnly, normRoom, errText, setConn, bootError, demoBadge } from "./common.js";
import { renderLeaderboard, createCharts, exportLeaderboardCSV, exportHistoryCSV, exportPNG } from "./results.js";

const SCREENS = ["s-loading", "s-login", "s-panel"];
const KEY = "grapiwna.host";
const DEFAULT_MS = 180000;
const LOCK_STALE_MS = 15000;

const H = {
  room: null, meta: null, timer: null, engine: null, players: {}, orders: {},
  ordersUnsub: null, ordersWeek: null, busy: false, allSince: null, charts: null,
};

init();

async function init() {
  demoBadge(DEMO);
  try { await connect(); } catch (e) { bootError(e); return; }
  onConnection(setConn);
  const saved = localStorage.getItem(KEY);
  if (saved) {
    try {
      if ((await get(r(`games/${saved}/hosts/${getUid()}`))).exists()) return enterPanel(saved);
    } catch { /* zaloguj ponownie */ }
  }
  showLogin();
}

// ---------------------------------------------------------------- logowanie
function showLogin() {
  showOnly("s-login", SCREENS);
  $("#create-form").onsubmit = async e => {
    e.preventDefault();
    const pin = $("#create-pin").value.trim();
    if (!/^\d{4,8}$/.test(pin)) { $("#login-err").textContent = "PIN musi mieć od 4 do 8 cyfr."; return; }
    try { await createRoom(pin); } catch (err) { $("#login-err").textContent = errText(err); }
  };
  $("#join-form").onsubmit = async e => {
    e.preventDefault();
    const room = normRoom($("#join-room").value), pin = $("#join-pin").value.trim();
    try {
      const meta = (await get(r(`games/${room}/meta`))).val();
      if (!meta) { $("#login-err").textContent = `Nie ma gry o kodzie ${room}.`; return; }
      await set(r(`games/${room}/hosts/${getUid()}`), pin);
      enterPanel(room);
    } catch (err) {
      $("#login-err").textContent = "Zły kod pokoju lub PIN.";
    }
  };
}

function randomCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  const rnd = crypto.getRandomValues(new Uint32Array(5));
  for (const x of rnd) s += A[x % A.length];
  return s;
}

async function createRoom(pin) {
  let room;
  for (let i = 0; i < 10; i++) {
    room = randomCode();
    if (!(await get(r(`games/${room}/meta`))).exists()) break;
  }
  await set(r(`secrets/${room}/${pin}`), true);           // nieczytelne dla nikogo
  await set(r(`games/${room}/hosts/${getUid()}`), pin);   // baza sprawdza PIN regułą
  await update(r(`games/${room}`), {
    meta: { status: "lobby", week: 0, weekKey: "0", createdAt: serverTimestamp(), auto: { all: true, timeout: true } },
    engine: JSON.stringify(createGame(defaultSettings())),
    timer: { state: "paused", remainingMs: DEFAULT_MS, durationMs: DEFAULT_MS },
  });
  enterPanel(room);
}

// ---------------------------------------------------------------- panel
function enterPanel(room) {
  H.room = room;
  localStorage.setItem(KEY, room);
  showOnly("s-panel", SCREENS);
  $("#who").textContent = `pokój ${room}`;
  $("#p-room").textContent = room;
  const link = new URL(`index.html?room=${room}`, location.href).href;
  $("#p-link").textContent = link;
  $("#p-link").href = link;

  const base = `games/${room}`;
  onValue(r(`${base}/meta`), s => { H.meta = s.val(); onMeta(); render(); });
  onValue(r(`${base}/timer`), s => { H.timer = s.val(); renderTimerInputs(); });
  onValue(r(`${base}/engine`), s => {
    const v = s.val();
    H.engine = v ? normalizeState(JSON.parse(v)) : null;
    renderSettings();
    render();
    renderResults();
  }, e => toast(errText(e), "bad"));
  onValue(r(`${base}/players`), s => { H.players = s.val() || {}; render(); });

  bindControls();
  tick();
  setInterval(tick, 250);
}

function onMeta() {
  const m = H.meta;
  if (!m) return;
  if (H.ordersWeek !== m.weekKey) {
    if (H.ordersUnsub) H.ordersUnsub();
    H.ordersWeek = m.weekKey;
    H.orders = {};
    H.allSince = null;
    H.ordersUnsub = onValue(r(`games/${H.room}/orders/${m.weekKey}`), s => { H.orders = s.val() || {}; render(); });
  }
  $("#c-auto-all").checked = !(m.auto && m.auto.all === false);
  $("#c-auto-time").checked = !(m.auto && m.auto.timeout === false);
  if (m.status === "finished") $("#results").open = true;
}

const submittedCount = () => ROLES.filter(role => Number.isInteger(H.orders[role])).length;

// ---------------------------------------------------------------- zegar i automatyka
function tick() {
  const m = H.meta, t = H.timer;
  const el = $("#p-timer"), note = $("#p-timer-note");
  if (!m || !t) return;
  const ms = remainingMs(t, serverNow());
  el.textContent = m.status === "running" ? fmtTime(ms) : fmtTime(t.durationMs || DEFAULT_MS);
  el.className = "timer" + (m.status === "running" && ms <= 30000 ? " low" : "");
  note.textContent = m.status !== "running" ? "" : t.state === "running" ? (ms > 0 ? "odliczanie" : "czas minął") : "pauza";
  $("#b-timer").textContent = t.state === "running" ? "⏸ Pauza zegara" : "▶ Start zegara";

  if (m.status !== "running" || m.lock || H.busy) return;
  const auto = m.auto || {};
  if (auto.timeout !== false && t.state === "running" && ms <= 0) { closeRound("czas minął"); return; }
  if (auto.all !== false && submittedCount() === ROLES.length) {
    if (!H.allSince) H.allSince = Date.now();
    if (Date.now() - H.allSince > 2500) closeRound("wszyscy zatwierdzili");
  } else H.allSince = null;
}

function timerRunning(durationMs) {
  return { state: "running", endsAt: serverNow() + durationMs, remainingMs: durationMs, durationMs };
}
function timerPaused(remaining, durationMs) {
  return { state: "paused", remainingMs: remaining, durationMs };
}
const duration = () => (H.timer && H.timer.durationMs) || DEFAULT_MS;

// ---------------------------------------------------------------- blokada rundy (tylko jeden komputer przelicza)
async function acquireLock(week, statuses = ["running"]) {
  const uid = getUid();
  const res = await runTransaction(r(`games/${H.room}/meta`), cur => {
    if (!cur || !statuses.includes(cur.status) || cur.week !== week) return undefined;
    if (cur.lock && serverNow() - cur.lock.at < LOCK_STALE_MS) return undefined;
    cur.lock = { uid, at: serverNow() };
    return cur;
  });
  return res.committed;
}
const releaseLock = () => set(r(`games/${H.room}/meta/lock`), null).catch(() => {});

async function readEngine() {
  const v = (await get(r(`games/${H.room}/engine`))).val();
  return normalizeState(JSON.parse(v));
}

function viewsUpdate(state, upd) {
  const views = buildAllViews(state);
  for (const role of ROLES) upd[`views/${role}`] = JSON.stringify(views[role]);
  return upd;
}

// ---------------------------------------------------------------- akcje
async function startGame() {
  if (!confirm("Rozpocząć grę z bieżącymi ustawieniami? Potem ustawień nie da się zmienić.")) return;
  H.busy = true;
  try {
    const st = await readEngine();
    if (st.week !== 0) throw new Error("Gra już trwa.");
    const next = beginRound(st);
    const upd = viewsUpdate(next, {
      engine: JSON.stringify(next),
      "meta/status": "running", "meta/week": 1, "meta/weekKey": "1", "meta/lock": null,
      timer: timerRunning(duration()),
    });
    await update(r(`games/${H.room}`), upd);
    toast("Gra rozpoczęta – tydzień 1", "good");
  } catch (e) { toast(errText(e), "bad"); }
  H.busy = false;
}

async function closeRound(reason) {
  if (H.busy || !H.meta) return;
  H.busy = true;
  const w = H.meta.week;
  try {
    if (!(await acquireLock(w))) return;
    try {
      const orders = (await get(r(`games/${H.room}/orders/${w}`))).val() || {};
      const st = await readEngine();
      if (st.week !== w) throw new Error(`Niezgodny tydzień silnika (${st.week} ≠ ${w}).`);
      const next = advance(st, orders);
      const upd = viewsUpdate(next, {
        engine: JSON.stringify(next),
        [`snapshots/${w}`]: JSON.stringify(st),
        "meta/week": w + 1, "meta/weekKey": String(w + 1), "meta/lock": null,
        timer: timerRunning(duration()),
      });
      await update(r(`games/${H.room}`), upd);
      const missing = ROLES.filter(role => !Number.isInteger(orders[role])).map(role => ROLE_LABELS[role]);
      toast(`Tydzień ${w} zamknięty (${reason}).` + (missing.length ? ` Auto-zamówienie: ${missing.join(", ")}.` : ""), "good");
    } catch (e) {
      await releaseLock();
      throw e;
    }
  } catch (e) { toast("Błąd zamykania rundy: " + errText(e), "bad"); }
  finally { H.busy = false; }
}

async function undoRound() {
  const w = H.meta.week;
  if (w <= 1) { toast("Nie ma czego cofać.", "bad"); return; }
  if (!confirm(`Cofnąć grę do początku tygodnia ${w - 1}? Wyniki tygodnia ${w} zostaną usunięte, zespoły mogą zmienić zamówienia z tygodnia ${w - 1}.`)) return;
  H.busy = true;
  try {
    if (!(await acquireLock(w))) throw new Error("Runda jest właśnie przeliczana.");
    try {
      const snap = (await get(r(`games/${H.room}/snapshots/${w - 1}`))).val();
      if (!snap) throw new Error("Brak zapisu poprzedniego tygodnia.");
      const prev = normalizeState(JSON.parse(snap));
      const upd = viewsUpdate(prev, {
        engine: JSON.stringify(prev),
        [`snapshots/${w - 1}`]: null,
        [`orders/${w}`]: null,
        "meta/week": w - 1, "meta/weekKey": String(w - 1), "meta/lock": null,
        timer: timerPaused(duration(), duration()),
      });
      await update(r(`games/${H.room}`), upd);
      toast(`Cofnięto do tygodnia ${w - 1}. Zegar zatrzymany – uruchom go, gdy zespoły będą gotowe.`, "good");
    } catch (e) { await releaseLock(); throw e; }
  } catch (e) { toast(errText(e), "bad"); }
  finally { H.busy = false; }
}

async function finishGame() {
  if (!confirm("Zakończyć grę i pokazać wyniki wszystkim zespołom?")) return;
  H.busy = true;
  let locked = false;
  try {
    locked = await acquireLock(H.meta.week);
    if (!locked) throw new Error("Runda jest właśnie przeliczana – spróbuj za chwilę.");
    const st = await readEngine();
    const res = computeResults(st);
    await update(r(`games/${H.room}`), {
      results: JSON.stringify({ leaderboard: res.leaderboard }),
      "meta/status": "finished", "meta/lock": null,
      timer: timerPaused(remainingMs(H.timer, serverNow()), duration()),
    });
    $("#results").open = true;
    $("#results").scrollIntoView({ behavior: "smooth" });
  } catch (e) { if (locked) await releaseLock(); toast(errText(e), "bad"); }
  H.busy = false;
}

async function resumeGame() {
  if (!confirm("Wznowić grę? Zespołom zniknie ekran wyników.")) return;
  try {
    await update(r(`games/${H.room}`), { "meta/status": "running", "meta/lock": null, results: null });
  } catch (e) { toast(errText(e), "bad"); }
}

async function toggleTimer() {
  const t = H.timer;
  if (!t) return;
  const upd = t.state === "running"
    ? timerPaused(remainingMs(t, serverNow()), duration())
    : { state: "running", endsAt: serverNow() + (remainingMs(t, serverNow()) || duration()), remainingMs: t.remainingMs, durationMs: duration() };
  await set(r(`games/${H.room}/timer`), upd).catch(e => toast(errText(e), "bad"));
}

async function resetTimer() {
  await set(r(`games/${H.room}/timer`), timerPaused(duration(), duration())).catch(e => toast(errText(e), "bad"));
}

async function enterOrderFor(role, input) {
  const q = Number(input.value);
  if (input.value === "" || !Number.isInteger(q) || q < 0 || q > MAX_ORDER) { toast(`Podaj liczbę całkowitą 0–${MAX_ORDER}.`, "bad"); return; }
  try {
    await set(r(`games/${H.room}/orders/${H.meta.weekKey}/${role}`), q);
    toast(`Wpisano zamówienie ${q} za: ${ROLE_LABELS[role]}`, "good");
    input.value = "";
  } catch (e) { toast(errText(e), "bad"); }
}

async function releaseRole(role) {
  if (!confirm(`Zwolnić rolę „${ROLE_LABELS[role]}”? Zespół będzie mógł zalogować się na nowym urządzeniu.`)) return;
  await remove(r(`games/${H.room}/players/${role}`)).catch(e => toast(errText(e), "bad"));
}

function bindControls() {
  $("#b-start-game").onclick = startGame;
  $("#b-timer").onclick = toggleTimer;
  $("#b-reset").onclick = resetTimer;
  $("#b-close").onclick = () => closeRound("ręcznie");
  $("#b-undo").onclick = undoRound;
  $("#b-finish").onclick = finishGame;
  $("#b-resume").onclick = resumeGame;
  $("#c-auto-all").onchange = e => set(r(`games/${H.room}/meta/auto/all`), e.target.checked);
  $("#c-auto-time").onchange = e => set(r(`games/${H.room}/meta/auto/timeout`), e.target.checked);
  $("#i-duration").onchange = e => {
    const s = Math.min(900, Math.max(30, Math.round(Number(e.target.value) || 180)));
    const t = H.timer || {};
    const upd = { durationMs: s * 1000 };
    if (t.state !== "running") upd.remainingMs = s * 1000;
    update(r(`games/${H.room}/timer`), upd);
  };
  $("#settings-form").onsubmit = saveSettings;
  $("#s-default").onclick = () => fillSettings(defaultSettings());
  $("#s-demand").oninput = demandInfo;
  $("#r-mode").onchange = renderResults;
  $("#results").ontoggle = renderResults;
  $("#x-rank").onclick = () => H.engine && exportLeaderboardCSV(computeResults(H.engine), H.room);
  $("#x-hist").onclick = () => H.engine && exportHistoryCSV(H.engine, H.room);
  $("#x-png1").onclick = () => H.charts && exportPNG(H.charts.orders, `gra-piwna-${H.room}-wykres1-zamowienia.png`);
  $("#x-png2").onclick = () => H.charts && exportPNG(H.charts.net, `gra-piwna-${H.room}-wykres2-zapas-netto.png`);
  $("#b-projector").onclick = () => {
    document.body.classList.toggle("projector");
    if (H.charts) setTimeout(() => { H.charts.orders.resize(); H.charts.net.resize(); }, 50);
  };
  $("#logout").onclick =() => { localStorage.removeItem(KEY); location.reload(); };
}

// ---------------------------------------------------------------- ustawienia
function fillSettings(s) {
  $("#s-demand").value = s.demand.join(", ");
  $("#s-linfo").value = s.Linfo;
  $("#s-ltrans").value = s.Ltransport;
  $("#s-lprod").value = s.Lprod;
  $("#s-onorder").checked = !!s.showOnOrder;
  demandInfo();
}

function demandInfo() {
  const d = parseDemand($("#s-demand").value);
  $("#s-demand-info").textContent = d
    ? `${d.length} tygodni zaplanowanych (domyślnie 20 + 5 buforowych). Po ich wyczerpaniu popyt = ostatnia wartość. Gracze nie widzą liczby rund.`
    : "Błąd: wpisz liczby całkowite oddzielone przecinkami.";
  $("#s-demand-info").className = d ? "muted small" : "err small";
}

let settingsFilledFor = null;
function renderSettings() {
  if (!H.engine) return;
  const lobby = H.meta ? H.meta.status === "lobby" : H.engine.week === 0;
  // nie nadpisuj formularza, który prowadzący właśnie edytuje
  const sig = JSON.stringify(H.engine.settings);
  if (settingsFilledFor !== sig) { fillSettings(H.engine.settings); settingsFilledFor = sig; }
  for (const el of $("#settings-form").querySelectorAll("input, textarea, button")) el.disabled = !lobby;
  $("#s-locked").hidden = lobby;
}

async function saveSettings(e) {
  e.preventDefault();
  const demand = parseDemand($("#s-demand").value);
  if (!demand) { toast("Popraw tablicę popytu.", "bad"); return; }
  const s = sanitizeSettings({
    demand,
    Linfo: $("#s-linfo").value, Ltransport: $("#s-ltrans").value, Lprod: $("#s-lprod").value,
    showOnOrder: $("#s-onorder").checked,
  });
  if (H.meta.status !== "lobby") { toast("Gra już trwa.", "bad"); return; }
  try {
    await set(r(`games/${H.room}/engine`), JSON.stringify(createGame(s)));
    toast("Zapisano ustawienia", "good");
  } catch (err) { toast(errText(err), "bad"); }
}

function renderTimerInputs() {
  const el = $("#i-duration");
  if (document.activeElement !== el) el.value = Math.round(duration() / 1000);
}

// ---------------------------------------------------------------- widok
function render() {
  const m = H.meta, st = H.engine;
  if (!m || !st) return;
  const status = { lobby: "Lobby – przed startem", running: "Gra trwa", finished: "Gra zakończona" }[m.status] || m.status;
  $("#p-status").textContent = status + (m.lock ? " · przeliczanie…" : "");
  $("#p-week").textContent = m.week ? `Tydzień ${m.week}` : "";
  $("#p-demand").textContent = m.week
    ? `Popyt w tym tygodniu: ${demandFor(st.settings, m.week)} / sklep · zaplanowano ${st.settings.demand.length} tyg.`
    : "";

  const running = m.status === "running", lobby = m.status === "lobby", finished = m.status === "finished";
  $("#b-start-game").hidden = !lobby;
  $("#b-resume").hidden = !finished;
  for (const id of ["#b-timer", "#b-reset", "#b-close", "#b-finish"]) $(id).disabled = !running;
  $("#b-undo").disabled = !running || m.week <= 1;

  const n = submittedCount();
  $("#p-submitted").textContent = running ? `zatwierdziło ${n}/${ROLES.length}` : "";
  $("#p-submitted2").textContent = running ? `Zatwierdziło: ${n} / ${ROLES.length} zespołów` : "";
  document.body.classList.toggle("finished", finished);
  renderTeams();
}

function renderTeams() {
  const m = H.meta, st = H.engine;
  const head = h("tr", {}, ...["Zespół", "Połączenie", `Zamówienie (tydz. ${m.week || "–"})`, "Zapas", "Zaległości",
    "Zamówienia odbiorców", "Poprz. zamów.", "Zysk/Koszt", "Awaryjnie"].map(t => h("th", {}, t)));
  const rows = ROLES.map(role => {
    const p = H.players[role];
    const n = st.nodes[role];
    const cur = n.history.length ? n.history[n.history.length - 1] : null;
    const conn = !p || !p.uid ? h("span", { class: "muted" }, "○ wolna")
      : p.online ? h("span", { class: "ok" }, "● online") : h("span", { class: "bad" }, "● offline");
    const ord = H.orders[role];
    const ordCell = Number.isInteger(ord) ? h("span", { class: "ok" }, `✔ ${ord}`) : h("span", { class: "muted" }, "czeka…");
    const inc = cur ? CUSTOMERS[role].map(c => cur.incoming[c]).join(" + ") : "–";
    const input = h("input", { type: "number", min: "0", max: String(MAX_ORDER), step: "1", class: "tiny", placeholder: "ilość", "aria-label": `Zamówienie za ${ROLE_LABELS[role]}` });
    const prev = n.history.length > 1 ? n.history[n.history.length - 2].order : null;
    return h("tr", {},
      h("td", { class: "strong" }, ROLE_LABELS[role]),
      h("td", {}, conn),
      h("td", {}, m.status === "running" ? ordCell : "–"),
      h("td", { class: "num" }, n.inventory),
      h("td", { class: "num" + (cur && cur.backlog > 0 ? " bad" : "") }, cur ? cur.backlog : 0),
      h("td", { class: "num" }, inc),
      h("td", { class: "num" }, prev === null ? "–" : prev),
      h("td", { class: "num" }, fmtRatio(n.totals)),
      h("td", { class: "actions" },
        m.status === "running" ? input : null,
        m.status === "running" ? h("button", { class: "small", onclick: () => enterOrderFor(role, input) }, "Wpisz") : null,
        p && p.uid ? h("button", { class: "small link", onclick: () => releaseRole(role) }, "Zwolnij rolę") : null),
    );
  });
  // nie przerysowuj tabeli, gdy prowadzący wpisuje zamówienie za zespół
  const table = $("#p-teams");
  if (table.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
  table.replaceChildren(h("thead", {}, head), h("tbody", {}, ...rows));
}

function renderResults() {
  const det = $("#results");
  if (!det.open || !H.engine) return;
  const res = computeResults(H.engine);
  renderLeaderboard($("#r-table"), res.leaderboard);
  if (!window.Chart) { toast("Nie wczytano biblioteki wykresów (Chart.js) – sprawdź internet.", "bad"); return; }
  if (!H.charts) H.charts = createCharts($("#r-orders"), $("#r-net"));
  H.charts.update(res, $("#r-mode").value);

  // tabela danych (dostępność + kontrola wykresu)
  const head = h("tr", {}, h("th", {}, "Tydz."), h("th", {}, "Popyt/sklep"),
    ...ROLES.map(role => h("th", {}, `${ROLE_LABELS[role]}: zam. / netto`)));
  const rows = res.weeks.map((w, i) => h("tr", {}, h("td", {}, w), h("td", { class: "num" }, res.demandPerStore[i]),
    ...ROLES.map(role => h("td", { class: "num" }, `${res.orders[role][i] ?? "…"} / ${res.netInventory[role][i]}`))));
  $("#r-data").replaceChildren(h("thead", {}, head), h("tbody", {}, ...rows));
}
