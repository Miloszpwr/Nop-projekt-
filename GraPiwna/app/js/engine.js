// =====================================================================
//  engine.js – czysta logika Gry Piwnej (bez Firebase, bez DOM-u).
//  Sieć dostaw 1-2-4: Browar -> Hurtownia 1/2 -> Sklep 1..4.
//  Wszystkie funkcje zwracają NOWY stan (nie modyfikują argumentu).
// =====================================================================

export const ROLES = ['browar', 'hurtownia1', 'hurtownia2', 'sklep1', 'sklep2', 'sklep3', 'sklep4'];

export const ROLE_LABELS = {
  browar: 'Browar',
  hurtownia1: 'Hurtownia 1',
  hurtownia2: 'Hurtownia 2',
  sklep1: 'Sklep 1',
  sklep2: 'Sklep 2',
  sklep3: 'Sklep 3',
  sklep4: 'Sklep 4',
  klienci: 'Klienci',
};

export const TIER = {
  browar: 'browar',
  hurtownia1: 'hurtownia', hurtownia2: 'hurtownia',
  sklep1: 'sklep', sklep2: 'sklep', sklep3: 'sklep', sklep4: 'sklep',
};

export const SUPPLIER = {
  browar: null,
  hurtownia1: 'browar', hurtownia2: 'browar',
  sklep1: 'hurtownia1', sklep2: 'hurtownia1',
  sklep3: 'hurtownia2', sklep4: 'hurtownia2',
};

export const CUSTOMERS = {
  browar: ['hurtownia1', 'hurtownia2'],
  hurtownia1: ['sklep1', 'sklep2'],
  hurtownia2: ['sklep3', 'sklep4'],
  sklep1: ['klienci'], sklep2: ['klienci'], sklep3: ['klienci'], sklep4: ['klienci'],
};

// Maksymalne zamówienie / zlecenie produkcji w jednej rundzie (zmieniasz też w database.rules.json)
export const MAX_ORDER = 100;

// Punktacja (stała, wg zasad gry)
export const PRICES = { revenue: 3, holding: 0.5, shortage: 1 };

// 20 rund planu bazowego + 5 rund buforowych
export const DEFAULT_DEMAND = [4, 4, 4, 6, 6, 4, 8, 12, 8, 8, 8, 8, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4];

// Stany początkowe (stan ustalony: zapas, przepływ na rundę)
export const INITIAL = {
  sklep: { inventory: 12, flow: 4 },
  hurtownia: { inventory: 24, flow: 8 },
  browar: { inventory: 48, flow: 16 },
};

export function defaultSettings() {
  return {
    demand: DEFAULT_DEMAND.slice(),
    Linfo: 1,        // opóźnienie zamówienia (Sklep->Hurtownia, Hurtownia->Browar)
    Ltransport: 2,   // opóźnienie transportu
    Lprod: 2,        // czas produkcji w Browarze (bez opóźnienia informacyjnego)
    showOnOrder: true, // pole „Zamówione, a jeszcze nieotrzymane”
  };
}

const clampInt = (v, min, max, def) => {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
};

export function sanitizeSettings(s = {}) {
  const d = defaultSettings();
  let demand = Array.isArray(s.demand) ? s.demand : d.demand;
  demand = demand.map(x => clampInt(x, 0, 1000, 0)).slice(0, 100);
  if (demand.length === 0) demand = d.demand;
  return {
    demand,
    // Opóźnienia min. 1 runda: zamówienie złożone na końcu rundy t
    // najwcześniej dociera w rundzie t+1.
    Linfo: clampInt(s.Linfo, 1, 6, d.Linfo),
    Ltransport: clampInt(s.Ltransport, 1, 6, d.Ltransport),
    Lprod: clampInt(s.Lprod, 1, 6, d.Lprod),
    showOnOrder: s.showOnOrder === undefined ? d.showOnOrder : !!s.showOnOrder,
  };
}

/** Parsuje tekst typu "4, 4, 6 8;12" do tablicy liczb (lub null, gdy błąd). */
export function parseDemand(text) {
  const parts = String(text).split(/[\s,;]+/).filter(Boolean);
  if (!parts.length) return null;
  const out = [];
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    out.push(parseInt(p, 10));
  }
  return out;
}

const clone = o => JSON.parse(JSON.stringify(o));
const sum = arr => arr.reduce((a, b) => a + b, 0);
const sumObj = o => sum(Object.values(o || {}));

/** Tworzy stan gry przed pierwszą rundą (week = 0). */
export function createGame(settings) {
  const s = sanitizeSettings(settings);
  const nodes = {};
  for (const role of ROLES) {
    const init = INITIAL[TIER[role]];
    const isBrewery = role === 'browar';
    const backlog = {};
    for (const c of CUSTOMERS[role]) backlog[c] = 0;
    nodes[role] = {
      inventory: init.inventory,
      backlog,                                   // zaległości osobno dla każdego odbiorcy
      // Browar: produkcja w toku; reszta: dostawy w drodze. Indeks 0 dociera w następnej rundzie.
      inbound: Array(isBrewery ? s.Lprod : s.Ltransport).fill(init.flow),
      // Zamówienia „w drodze” do dostawcy (opóźnienie informacyjne). Browar: brak.
      infoOut: isBrewery ? [] : Array(s.Linfo).fill(init.flow),
      lastOrder: init.flow,
      totals: { revenue: 0, holding: 0, shortage: 0 },
      history: [],
    };
  }
  return { version: 1, week: 0, settings: s, nodes };
}

export function demandFor(settings, week) {
  const d = settings.demand;
  return d[Math.min(week - 1, d.length - 1)];
}

/**
 * Podział towaru przy brakach.
 * - stock >= suma: każdy dostaje 100%.
 * - 1 odbiorca: dostaje cały zapas.
 * - 2 odbiorców: A = round(stock * D_A / (D_A + D_B)), B = stock - A.
 */
export function allocate(stock, due, customers) {
  const total = sum(customers.map(c => due[c]));
  const out = {};
  if (stock >= total) {
    for (const c of customers) out[c] = due[c];
    return out;
  }
  if (customers.length === 1) {
    out[customers[0]] = stock;
    return out;
  }
  const [a, b] = customers;
  const A = total > 0 ? Math.round(stock * due[a] / total) : 0;
  out[a] = A;
  out[b] = stock - A;
  return out;
}

/**
 * Rozpoczyna nową rundę: kroki 1–4 (dostawy, zamówienia, wysyłka, punktacja).
 * Po tej funkcji gracze widzą wynik tygodnia i składają zamówienia (krok 5 = closeRound).
 */
export function beginRound(prev) {
  const st = clone(prev);
  st.week += 1;
  const w = st.week;
  const rec = {};

  // 1. Przyjęcie dostaw / zakończonej produkcji
  for (const role of ROLES) {
    const n = st.nodes[role];
    const received = n.inbound.length ? n.inbound.shift() : 0;
    n.inventory += received;
    rec[role] = { week: w, received };
  }

  // 2. Wpływ nowych zamówień
  for (const role of ROLES) {
    const incoming = {};
    for (const c of CUSTOMERS[role]) {
      if (c === 'klienci') incoming[c] = demandFor(st.settings, w);
      else {
        const q = st.nodes[c].infoOut.shift();
        incoming[c] = q === undefined ? 0 : q;
      }
    }
    rec[role].incoming = incoming;
  }

  // 3. Wysyłka i proporcjonalny podział przy brakach
  for (const role of ROLES) {
    const n = st.nodes[role];
    const custs = CUSTOMERS[role];
    const due = {};
    for (const c of custs) due[c] = rec[role].incoming[c] + n.backlog[c];
    const shipped = allocate(n.inventory, due, custs);
    for (const c of custs) {
      n.backlog[c] = due[c] - shipped[c];
      if (c !== 'klienci') st.nodes[c].inbound.push(shipped[c]);
    }
    n.inventory -= sumObj(shipped);
    Object.assign(rec[role], { due, shipped });
  }

  // 4. Zyski i koszty
  for (const role of ROLES) {
    const n = st.nodes[role];
    const r = rec[role];
    const shippedTotal = sumObj(r.shipped);
    const backlogTotal = sumObj(n.backlog);
    const revenue = PRICES.revenue * shippedTotal;
    const holding = PRICES.holding * n.inventory;
    const shortage = PRICES.shortage * backlogTotal;
    n.totals.revenue += revenue;
    n.totals.holding += holding;
    n.totals.shortage += shortage;
    n.history.push({
      week: w,
      received: r.received,
      incoming: r.incoming,
      due: r.due,
      shipped: r.shipped,
      inventory: n.inventory,
      backlog: backlogTotal,
      backlogBy: { ...n.backlog },
      revenue, holding, shortage,
      order: null,
      auto: false,
    });
  }
  return st;
}

/**
 * Krok 5: zamówienia / zlecenia produkcji. orders = { rola: liczba }.
 * Brak poprawnego zamówienia -> powtarzamy ostatnie zamówienie zespołu (auto = true).
 */
export function closeRound(prev, orders = {}) {
  const st = clone(prev);
  for (const role of ROLES) {
    const n = st.nodes[role];
    let q = orders ? orders[role] : undefined;
    const valid = Number.isInteger(q) && q >= 0 && q <= MAX_ORDER;
    if (!valid) q = n.lastOrder;
    if (role === 'browar') n.inbound.push(q);   // produkcja startuje od razu (L_info = 0)
    else n.infoOut.push(q);                     // zamówienie wędruje do dostawcy L_info rund
    n.lastOrder = q;
    const h = n.history[n.history.length - 1];
    if (h && h.week === st.week) { h.order = q; h.auto = !valid; }
  }
  return st;
}

/** Zamknięcie bieżącej rundy i otwarcie następnej w jednym kroku. */
export function advance(state, orders) {
  return beginRound(closeRound(state, orders));
}

/** Beczki zamówione / zlecone do produkcji, które jeszcze nie dotarły na magazyn. */
export function onOrder(st, role) {
  const n = st.nodes[role];
  if (role === 'browar') return sum(n.inbound);
  const sup = st.nodes[SUPPLIER[role]];
  return sum(n.infoOut) + sum(n.inbound) + (sup.backlog[role] || 0);
}

export function totalCost(t) {
  return t.holding + t.shortage;
}

/** Proporcja zysk/koszt. Koszt 0 -> Infinity (gdy był zysk) lub 0. */
export function ratio(t) {
  const c = totalCost(t);
  if (c > 0) return t.revenue / c;
  return t.revenue > 0 ? Infinity : 0;
}

/** Dane widoczne dla jednego zespołu (zasada izolacji informacji). */
export function buildView(st, role) {
  const n = st.nodes[role];
  return {
    role,
    week: st.week,
    inventory: n.inventory,
    backlog: sumObj(n.backlog),
    backlogBy: { ...n.backlog },
    current: n.history.length ? n.history[n.history.length - 1] : null,
    inTransit: n.inbound.map((q, i) => ({ q, in: i + 1 })),
    showOnOrder: !!st.settings.showOnOrder,
    onOrder: st.settings.showOnOrder ? onOrder(st, role) : null,
    totals: { ...n.totals },
    lastOrder: n.lastOrder,
    history: n.history,
  };
}

export function buildAllViews(st) {
  const out = {};
  for (const role of ROLES) out[role] = buildView(st, role);
  return out;
}

/** Ranking i serie danych do wykresów. */
export function computeResults(st) {
  const leaderboard = ROLES.map(role => {
    const t = st.nodes[role].totals;
    return {
      role,
      revenue: t.revenue,
      holding: t.holding,
      shortage: t.shortage,
      cost: totalCost(t),
    };
  });
  leaderboard.sort((a, b) => {
    const ra = ratio(a), rb = ratio(b);
    if (ra !== rb) return rb - ra;
    return b.revenue - a.revenue;
  });

  const weeks = st.nodes.sklep1.history.map(h => h.week);
  const orders = {}, netInventory = {}, demandPerStore = [];
  for (const role of ROLES) {
    orders[role] = st.nodes[role].history.map(h => h.order);           // null = runda niezamknięta
    netInventory[role] = st.nodes[role].history.map(h => h.inventory - h.backlog);
  }
  for (const h of st.nodes.sklep1.history) demandPerStore.push(h.incoming.klienci);
  return { weeks, leaderboard, orders, netInventory, demandPerStore };
}

/** Uzupełnia stan wczytany z bazy (na wypadek brakujących pól). */
export function normalizeState(st) {
  if (!st || !st.nodes) return null;
  for (const role of ROLES) {
    const n = st.nodes[role];
    n.inbound = n.inbound || [];
    n.infoOut = n.infoOut || [];
    n.history = n.history || [];
    n.backlog = n.backlog || {};
    for (const c of CUSTOMERS[role]) n.backlog[c] = n.backlog[c] || 0;
  }
  return st;
}
