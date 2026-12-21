// =====================================================================
//  results.js – ranking, wykresy (Chart.js) i eksport CSV / PNG
// =====================================================================
import { ROLES, ROLE_LABELS, TIER, ratio, totalCost } from "./engine.js";
import { h, fmt, fmtRatio } from "./common.js";

// Paleta kategoryczna (stała kolejność, sprawdzona pod kątem daltonizmu)
const SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2"];
const INK = "#191919", INK2 = "#666666", GRID = "#e7e7e7", AXIS = "#c2c2c2";

export function renderLeaderboard(table, leaderboard) {
  const head = h("tr", {}, ...["#", "Zespół", "Łączny zysk", "Koszt magazynowania", "Koszt braków", "Koszt całkowity", "Zysk / Koszt"]
    .map(t => h("th", {}, t)));
  const rows = leaderboard.map((x, i) => h("tr", { class: i === 0 ? "winner" : "" },
    h("td", {}, i === 0 ? "🏆 1" : i + 1),
    h("td", {}, ROLE_LABELS[x.role]),
    h("td", { class: "num" }, fmt(x.revenue)),
    h("td", { class: "num" }, fmt(x.holding)),
    h("td", { class: "num" }, fmt(x.shortage)),
    h("td", { class: "num" }, fmt(totalCost(x))),
    h("td", { class: "num strong" }, fmtRatio(x))));
  table.replaceChildren(h("thead", {}, head), h("tbody", {}, ...rows));
}

// Białe tło – żeby eksport PNG nie był przezroczysty
const whiteBg = {
  id: "whiteBg",
  beforeDraw(chart) {
    const { ctx, width, height } = chart;
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  },
};

const line = (label, data, color, extra = {}) => ({
  label, data, borderColor: color, backgroundColor: color,
  borderWidth: 2, pointRadius: 3, pointHoverRadius: 5, tension: 0, spanGaps: false, ...extra,
});

function sumSeries(arrs) {
  const n = Math.max(0, ...arrs.map(a => a.length));
  return Array.from({ length: n }, (_, i) => {
    let s = 0;
    for (const a of arrs) { if (a[i] === null || a[i] === undefined) return null; s += a[i]; }
    return s;
  });
}

function datasets(res, kind, mode) {
  const src = kind === "orders" ? res.orders : res.netInventory;
  const out = [];
  if (mode === "tier") {
    if (kind === "orders") out.push(line("Popyt klientów (suma 4 sklepów)", res.demandPerStore.map(d => d * 4), INK, { borderDash: [6, 4] }));
    const tiers = [["sklep", kind === "orders" ? "Sklepy – zamówienia (suma)" : "Sklepy (suma)"],
      ["hurtownia", kind === "orders" ? "Hurtownie – zamówienia (suma)" : "Hurtownie (suma)"],
      ["browar", kind === "orders" ? "Browar – produkcja" : "Browar"]];
    tiers.forEach(([t, label], i) => out.push(line(label, sumSeries(ROLES.filter(r => TIER[r] === t).map(r => src[r])), SERIES[i])));
  } else {
    if (kind === "orders") out.push(line("Popyt klientów (na 1 sklep)", res.demandPerStore, INK, { borderDash: [6, 4] }));
    ROLES.forEach((r, i) => out.push(line(ROLE_LABELS[r], src[r], SERIES[i])));
  }
  return out;
}

function options(title, yTitle) {
  return {
    responsive: true, maintainAspectRatio: false, animation: false,
    devicePixelRatio: Math.max(2, window.devicePixelRatio || 1), // ostrzejszy PNG do pracy pisemnej
    interaction: { mode: "index", intersect: false },
    plugins: {
      title: { display: true, text: title, color: INK, font: { size: 15, weight: "600" }, align: "start" },
      legend: { position: "bottom", labels: { color: INK2, usePointStyle: true, boxWidth: 8 } },
      tooltip: { callbacks: { title: items => `Tydzień ${items[0].label}` } },
    },
    scales: {
      x: { title: { display: true, text: "Tydzień", color: INK2 }, grid: { color: GRID }, border: { color: AXIS }, ticks: { color: INK2 } },
      y: { title: { display: true, text: yTitle, color: INK2 }, grid: { color: c => (c.tick && c.tick.value === 0 ? AXIS : GRID) }, border: { color: AXIS }, ticks: { color: INK2, precision: 0 } },
    },
  };
}

export function createCharts(ordersCanvas, netCanvas) {
  const Chart = window.Chart;
  const mk = (canvas, title, yTitle) => new Chart(canvas, {
    type: "line", data: { labels: [], datasets: [] }, options: options(title, yTitle), plugins: [whiteBg],
  });
  const orders = mk(ordersCanvas, "Wykres 1 – Efekt byczego bicza: zamówienia w czasie", "beczki na tydzień");
  const net = mk(netCanvas, "Wykres 2 – Zapas netto (zapas − zaległości)", "beczki");
  return {
    orders, net,
    update(res, mode) {
      for (const [chart, kind] of [[orders, "orders"], [net, "net"]]) {
        chart.data.labels = res.weeks;
        chart.data.datasets = datasets(res, kind, mode);
        chart.update();
      }
    },
  };
}

// ---------------------------------------------------------------- eksport
function download(name, blob) {
  const a = h("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

const num = v => (v === null || v === undefined ? "" : String(v).replace(".", ","));
const csv = rows => "\ufeff" + rows.map(r => r.map(c => {
  const s = String(c);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}).join(";")).join("\r\n");

export function exportLeaderboardCSV(res, room) {
  const rows = [["Miejsce", "Zespół", "Łączny zysk", "Koszt magazynowania", "Koszt braków", "Koszt całkowity", "Zysk/Koszt"]];
  res.leaderboard.forEach((x, i) => {
    const rt = ratio(x);
    rows.push([i + 1, ROLE_LABELS[x.role], num(x.revenue), num(x.holding), num(x.shortage), num(totalCost(x)),
      rt === Infinity ? "brak kosztów" : num(Math.round(rt * 1000) / 1000)]);
  });
  download(`gra-piwna-${room}-ranking.csv`, new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }));
}

export function exportHistoryCSV(state, room) {
  const rows = [["Tydzień", "Zespół", "Szczebel", "Popyt klientów (na sklep)", "Odebrana dostawa", "Nowe zamówienia od odbiorców",
    "Do realizacji (z zaległościami)", "Wysłano", "Zapas", "Zaległości", "Zapas netto", "Złożone zamówienie / produkcja",
    "Zamówienie automatyczne", "Zysk", "Koszt magazynowania", "Koszt braków", "Opóźnienia (info/transport/produkcja)"]];
  const s = state.settings;
  const sumO = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const weeks = state.nodes.sklep1.history.length;
  for (let i = 0; i < weeks; i++) {
    for (const role of ROLES) {
      const x = state.nodes[role].history[i];
      if (!x) continue;
      rows.push([x.week, ROLE_LABELS[role], TIER[role], state.nodes.sklep1.history[i].incoming.klienci, x.received,
        sumO(x.incoming), sumO(x.due), sumO(x.shipped), x.inventory, x.backlog, x.inventory - x.backlog,
        x.order === null ? "" : x.order, x.auto ? "tak" : "", num(x.revenue), num(x.holding), num(x.shortage),
        `${s.Linfo}/${s.Ltransport}/${s.Lprod}`]);
    }
  }
  download(`gra-piwna-${room}-historia-rund.csv`, new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }));
}

export function exportPNG(chart, name) {
  const a = h("a", { href: chart.toBase64Image("image/png", 1), download: name });
  document.body.append(a);
  a.click();
  a.remove();
}
