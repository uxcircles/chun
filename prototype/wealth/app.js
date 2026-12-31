/* Governed rebalancing — concept prototype by Chun-Chuan Lin.
   All clients, firms and figures are fictional. Vanilla JS, no build step. */
(() => {
"use strict";

/* ================================================================ helpers */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const TOTAL = 180e6;
const fm = (v, dp) => {
  const a = Math.abs(v), s = v < 0 ? "-" : "";
  if (a >= 1e9) return `${s}£${(a / 1e9).toFixed(dp ?? 1)}b`;
  if (a >= 1e6) return `${s}£${(a / 1e6).toFixed(dp ?? 2).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "")}m`;
  if (a >= 1e3) return `${s}£${Math.round(a / 1e3)}k`;
  return `${s}£${Math.round(a)}`;
};
const fmF = (v) => (v < 0 ? "-" : "") + "£" + Math.round(Math.abs(v)).toLocaleString("en-GB");
const pc = (x, dp = 2) => `${x.toFixed(dp)}%`;
const sgn = (x, dp = 1) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(dp);
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const P = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.5 3.5 5.2"/>',
  pie: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4"/><path d="M12 12 3.6 9"/>',
  scale: '<path d="M12 4v16M7 20h10M5 8h14M5 8l-3 6a3 3 0 0 0 6 0zM19 8l-3 6a3 3 0 0 0 6 0z"/>',
  advice: '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path d="M15 5l4 4M19 5l-4 4M5 15l4 4M9 15l-4 4"/>',
  clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  listq: '<path d="M3 6h10M3 12h7M3 18h10"/><circle cx="17" cy="13" r="3"/><path d="M19.2 15.2 22 18"/>',
  team: '<circle cx="12" cy="8" r="3"/><path d="M6 20c.5-3 3-5 6-5s5.5 2 6 5"/><circle cx="5" cy="10" r="2"/><circle cx="19" cy="10" r="2"/>',
  useradd: '<circle cx="10" cy="8" r="3.5"/><path d="M3 20c.6-3.6 3.4-5.5 7-5.5 1.5 0 2.8.3 3.9.9M18 15v6M15 18h6"/>',
  logout: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  chevd: '<path d="M6 9l6 6 6-6"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9zM10 19a2 2 0 0 0 4 0"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  audit: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/><path d="M4 20l3-3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  dots: '<circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  save: '<path d="M5 3h11l4 4v14H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minusc: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  plusb: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M12 8v8M8 12h8"/>',
  swap: '<path d="M4 9h14l-4-4M20 15H6l4 4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  xbox: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M9 9l6 6M15 9l-6 6"/>',
  warn: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  okc: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.5 9.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
};
const I = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg>`;

/* ================================================================ data */
const COLORS = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)", "var(--c6)"];
const CLASSES = ["Equities", "Fixed Income", "Alternatives", "Cash", "Property"];
const TARGET = { Equities: 40, "Fixed Income": 30, Alternatives: 20, Cash: 5, Property: 5 };
const CCY = ["GBP", "USD", "EUR", "Other"];
const CCY_T = { GBP: 40, USD: 20, EUR: 20, Other: 20 };
// holdings outside the tradeable list (private markets, structured, illiquid) — locked in this proposal
const LOCKED = {
  value: 115.14e6,
  cls: { Equities: 51.22e6, "Fixed Income": 33.27e6, Alternatives: 27.89e6, Cash: 0, Property: 2.76e6 },
  ccy: { GBP: 33.33e6, USD: 22.43e6, EUR: 32.4e6, Other: 26.98e6 },
};
// rf = risk-score points per +1% of portfolio weight; gain = unrealised gain share for CGT
const HOLDINGS = [
  { id: "vuag", name: "Vanguard S&P 500 UCITS ETF (VUAG)", inst: "Vanguard", wrap: "GIA", cls: "Equities", ccy: "USD", v: 10.85e6, rf: 0.65, gain: 0.045, ytd: 18.4, drift: 2.0, isin: "IE00BFMXXD54" },
  { id: "nvda", name: "Nvidia Corp", inst: "AJ Bell", wrap: "GIA", cls: "Equities", ccy: "USD", v: 4.51e6, rf: 0.85, gain: 0.06, ytd: 32.5, drift: 1.8, isin: "US67066G1040" },
  { id: "lgt", name: "L&G Global Technology Index Trust", inst: "AJ Bell", wrap: "GIA", cls: "Equities", ccy: "USD", v: 3.61e6, rf: 0.55, gain: 0.02, ytd: 25.2, drift: 1.1, isin: "GB00B0CNH163" },
  { id: "iwda", name: "iShares Core MSCI World UCITS ETF", inst: "AJ Bell", wrap: "ISA", cls: "Equities", ccy: "Other", v: 9.02e6, rf: 0.45, gain: 0.08, ytd: 14.1, drift: 1.3, isin: "IE00B4L5Y983" },
  { id: "agbp", name: "iShares Core Global Aggregate Bond UCITS ETF GBP Hedged (AGBP)", inst: "AJ Bell", wrap: "GIA", cls: "Fixed Income", ccy: "GBP", v: 8.11e6, rf: -0.55, gain: -0.02, ytd: -1.1, drift: -1.5, isin: "IE00BDBRDM35" },
  { id: "iglt", name: "iShares Core UK Gilts UCITS ETF", inst: "AJ Bell", wrap: "GIA", cls: "Fixed Income", ccy: "GBP", v: 7.22e6, rf: -0.6, gain: -0.03, ytd: -2.3, drift: -1.2, isin: "IE00B1FZS244" },
  { id: "mai", name: "BlackRock Multi-Asset Income", inst: "AJ Bell", wrap: "ISA", cls: "Alternatives", ccy: "GBP", v: 6.31e6, rf: -0.2, gain: 0.03, ytd: 4.5, drift: -0.8, isin: "GB00B7FT1K75" },
  { id: "usdc", name: "USD Cash", inst: "Barclays Wealth", wrap: "Cash account", cls: "Cash", ccy: "USD", v: 5.4e6, rf: 0.1, gain: 0, ytd: 4.0, drift: 1.0, isin: "—", fx: true },
  { id: "iukp", name: "iShares UK Property UCITS ETF", inst: "AJ Bell", wrap: "GIA", cls: "Property", ccy: "GBP", v: 4.44e6, rf: -0.1, gain: 0.01, ytd: 3.2, drift: -0.6, isin: "IE00B1TXLS18" },
  { id: "vukg", name: "Vanguard FTSE 100 UCITS ETF", inst: "Vanguard", wrap: "SIPP", cls: "Equities", ccy: "GBP", v: 3.59e6, rf: 0.3, gain: 0.05, ytd: 8.2, drift: -0.4, isin: "IE00BKX55T58" },
  { id: "gbpc", name: "GBP Cash", inst: "Barclays Wealth", wrap: "Cash account", cls: "Cash", ccy: "GBP", v: 1.8e6, rf: -0.4, gain: 0, ytd: 4.6, drift: -1.0, isin: "—", cash: true },
];
const NEW_ASSETS = [
  { id: "eugv", name: "iShares Core EUR Govt Bond UCITS ETF", inst: "AJ Bell", wrap: "GIA", cls: "Fixed Income", ccy: "EUR", v: 0, rf: -0.5, gain: 0, ytd: 1.9, drift: 0, isin: "IE00B4WXJJ64" },
  { id: "xmeu", name: "Xtrackers MSCI Europe UCITS ETF", inst: "AJ Bell", wrap: "GIA", cls: "Equities", ccy: "EUR", v: 0, rf: 0.4, gain: 0, ytd: 9.6, drift: 0, isin: "LU0274209237" },
  { id: "hhp", name: "Heritage Holdings plc (ordinary shares)", inst: "AJ Bell", wrap: "GIA", cls: "Equities", ccy: "GBP", v: 0, rf: 0.7, gain: 0, ytd: 6.1, drift: 0, isin: "GB00HERIT001", restricted: "Firm's own listed equity — conflict of interest" },
];
const BASE_RISK = 68.9, TARGET_RISK = 60;
const PROPOSALS = {
  standard: { label: "All-Weather model · standard", trades: { vuag: -5e6, nvda: -3e6, lgt: -2.8e6, agbp: 3e6, iglt: 2.4e6, mai: 1.8e6, iukp: 1.8e6, gbpc: 1.8e6 } },
  tax: { label: "All-Weather model · tax-aware", trades: { iwda: -4e6, vuag: -3.5e6, nvda: -2.5e6, lgt: -0.8e6, agbp: 3e6, iglt: 2.4e6, mai: 1.8e6, iukp: 1.8e6, gbpc: 1.8e6 } },
};

// risk-rebalancing book: 298 clients
const BOOK = (() => {
  const top = [
    ["olivia", "Olivia Grant", "Discretionary", 63, 220, 9.4, 7, 6, "Low", 0.5, "breach"],
    ["henry", "Henry Clarke", "Advisory", 45, 180, 9.1, 6, 6, "Med", 3.2, "out"],
    ["sophia", "Sophia Patel", "Discretionary", 42, 95, 2.8, 5, 3, "Low", 0.4, "breach"],
    ["daniel", "Daniel Moore", "Discretionary", 34, 140, 1.6, 4, 2, "Med", 3.3, "breach"],
    ["amelia", "Amelia Wright", "Advisory", 29, 70, 3.2, 4, 3, "High", 8.1, "out"],
    ["george", "George Bennett", "Discretionary", 23, 60, 2.5, 3, 4, "Low", 0.5, "out"],
    ["lily", "Lily Adams", "Advisory", 19, 45, 2.2, 3, 2, "Med", 4.1, "out"],
    ["noah", "Noah Thompson", "Discretionary", 10, 35, 1.9, 2, 3, "Med", 3.3, "out"],
    ["ava", "Ava Robinson", "Advisory", 5, 28, 1.4, 2, 1, "High", 8.1, "out", "pending"],
    ["jack", "Jack Turner", "Discretionary", 2, 18, 1.1, 1, 2, "High", 8.3, "out"],
    ["isla", "Isla Fraser", "Discretionary", 27, 150, 2.7, 4, 2, "Low", 1.2, "out"],
    ["oscar", "Oscar Hughes", "Advisory", 25, 120, 2.4, 3, 3, "Med", 2.9, "out"],
    ["freya", "Freya Morgan", "Discretionary", 21, 110, 2.1, 3, 1, "Low", 0.9, "out"],
    ["arthur", "Arthur Walsh", "Advisory", 17, 90, 1.8, 2, 2, "High", 7.4, "out"],
    ["grace", "Grace Okafor", "Discretionary", 14, 80, 1.5, 2, 2, "Med", 3.6, "out"],
    ["leo", "Leo Kaminski", "Advisory", 12, 35, 1.3, 1, 2, "Low", 1.1, "out"],
    ["ruby", "Ruby Castellano", "Discretionary", 11, 24, 1.2, 1, 1, "Med", 2.7, "out"],
  ].map(([id, name, model, impact, size, drift, eq, usd, liq, liqp, band, wf]) => ({ id, name, model, impact, size, drift, eq, usd, liq, liqp, band, wf: wf || "" }));
  const F = ["Charlotte", "Thomas", "Emily", "James", "Harriet", "William", "Sienna", "Edward", "Matilda", "Rory", "Imogen", "Alfie", "Zara", "Hugo", "Poppy", "Felix", "Elsie", "Theo", "Rosa", "Ethan", "Ivy", "Kai", "Mia", "Samuel", "Nina", "Ravi", "Hana", "Luca", "Aisha", "Callum"];
  const L = ["Ashford", "Brennan", "Carter", "Dalton", "Ellis", "Fenwick", "Gordon", "Hale", "Ingram", "Jensen", "Khan", "Lowe", "Marsh", "Nash", "Osei", "Price", "Quinn", "Reid", "Shaw", "Tan", "Underwood", "Vaughan", "Webb", "Yates", "Zhou", "Leung", "Murphy", "Singh", "Novak", "Duarte"];
  const r = rnd(42);
  const rest = [];
  for (let i = 0; rest.length < 298 - top.length; i++) {
    const name = `${F[i % F.length]} ${L[(i + 3 + Math.floor(i / F.length) * 7) % L.length]}`;
    if (rest.some((c) => c.name === name) || top.some((c) => c.name === name)) continue;
    rest.push({ id: "c" + i, name, model: r() > 0.5 ? "Discretionary" : "Advisory", impact: Math.floor(r() * 5), size: Math.round(5 + r() * 55), drift: +(0.1 + r() * 0.8).toFixed(1), eq: Math.round(r() * 2), usd: Math.round(r() * 2), liq: ["Low", "Med", "High"][Math.floor(r() * 3)], liqp: +(0.3 + r() * 8).toFixed(1), band: "within", wf: "" });
  }
  return top.concat(rest);
})();

/* ================================================================ state */
const KEY = "wms-proto-v1";
const fresh = () => ({
  role: "advisor", view: "dash", far: 1,
  dash: { model: "All", tab: "All", q: "", impact: "", status: "", sort: ["impact", -1], page: 1, per: 10, kpi: "" },
  snoozed: [], extra: [], trades: null, proposal: "", aiTrades: null,
  counter: null, rationale: "", notes: "", letter: null, tone: "standard",
  signoff: null, sent: false, client: "", clientNote: "", ops: null, opsTab: "pend", opsQ: "", opsPage: 1, opsSel: [], done: false,
  scenario: "gfc", stressTab: "Market", chart: { perf: true, risk: false, value: true },
  assetsQ: "", assetsSort: ["w", -1], compTab: "", audit: [], clock: Date.UTC(2026, 1, 26, 11, 3), hints: {},
});
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { S = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

const ACTORS = { advisor: "John Turner · Head of Advice", ai: "Advice engine · All-Weather v3.2", comp: "Compliance engine", priya: "Priya Shah · Head of Compliance", client: "Henry Clarke · Client", ops: "Marcus Lee · Trading operations" };
const log = (actor, step, text, kind = "") => {
  S.clock += (2 + Math.floor(Math.random() * 6)) * 60e3;
  S.audit.unshift({ t: S.clock, actor, step, text, kind });
};
const clockStr = (t) => { const d = new Date(t); return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };

/* ================================================================ proposal engine */
const allHoldings = () => HOLDINGS.concat(NEW_ASSETS.filter((a) => S.extra.includes(a.id)));
function calc(trades = S.trades || {}) {
  const hs = allHoldings();
  let sells = 0, buys = 0, tax = 0, risk = BASE_RISK;
  for (const h of hs) {
    const t = trades[h.id] || 0;
    if (!t || h.cash) continue;
    if (t < 0) { sells += -t; if (h.wrap === "GIA" && h.gain > 0) tax += -t * h.gain * 0.24; }
    else buys += t;
    risk += h.rf * (t / TOTAL) * 100;
  }
  const cashT = trades.gbpc || 0;
  if (cashT > 0) buys += cashT; else if (cashT < 0) sells += -cashT;
  const net = sells - buys; // unallocated proceeds stay in GBP cash
  risk += HOLDINGS.find((h) => h.id === "gbpc").rf * ((cashT + net) / TOTAL) * 100;
  const after = {};
  for (const h of hs) after[h.id] = h.v + (trades[h.id] || 0) + (h.cash ? net : 0);
  const cls = {}, clsNow = {}, ccy = {}, ccyNow = {};
  CLASSES.forEach((c) => { cls[c] = LOCKED.cls[c]; clsNow[c] = LOCKED.cls[c]; });
  CCY.forEach((c) => { ccy[c] = LOCKED.ccy[c]; ccyNow[c] = LOCKED.ccy[c]; });
  for (const h of hs) { cls[h.cls] += after[h.id]; clsNow[h.cls] += h.v; ccy[h.ccy] += after[h.id]; ccyNow[h.ccy] += h.v; }
  const toPc = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, (v / TOTAL) * 100]));
  const fees = (sells + buys) * 0.0007;
  const maxPos = hs.reduce((m, h) => (after[h.id] > m.v ? { v: after[h.id], h } : m), { v: 0, h: null });
  const liquid = hs.reduce((s, h) => s + (h.cls === "Property" ? 0 : after[h.id]), 0);
  return { sells, buys, net, tax, fees, risk, riskR: Math.round(risk), after, cls: toPc(cls), clsNow: toPc(clsNow), ccy: toPc(ccy), ccyNow: toPc(ccyNow), maxPos, liquid, cashAfter: after.gbpc };
}
function checks(c = calc()) {
  const out = [];
  const offs = CLASSES.filter((k) => Math.abs(c.cls[k] - TARGET[k]) > 5);
  out.push(offs.length
    ? { id: "mandate", name: "Mandate alignment", st: "approve", msg: `${offs.map((k) => `${k} ${c.cls[k].toFixed(0)}% (IPS range ${TARGET[k] - 5}–${TARGET[k] + 5}%)`).join(", ")}` }
    : { id: "mandate", name: "Mandate alignment", st: "pass", msg: "All asset classes within IPS ranges (target ±5 pts)" });
  const restr = allHoldings().filter((h) => h.restricted && (S.trades?.[h.id] || 0) > 0);
  out.push(restr.length
    ? { id: "restricted", name: "Restricted securities", st: "block", msg: `${restr[0].name}: ${restr[0].restricted}`, fix: restr[0].id }
    : { id: "restricted", name: "Restricted securities", st: "pass", msg: "No restricted securities in proposed trades" });
  out.push(c.riskR > 69
    ? { id: "suit", name: "Suitability rule", st: "block", msg: `Risk score ${c.riskR} exceeds the client's capacity for loss (max 69)` }
    : c.riskR > TARGET_RISK + 3
      ? { id: "suit", name: "Suitability rule", st: "approve", msg: `Risk score ${c.riskR} remains above agreed tolerance (${TARGET_RISK} ± 3)` }
      : { id: "suit", name: "Suitability rule", st: "pass", msg: `Client risk profile: Moderate Growth (${TARGET_RISK}). After action ${c.riskR}. Aligned.` });
  out.push(c.maxPos.v / TOTAL > 0.1
    ? { id: "conc", name: "Concentration limit", st: "block", msg: `${c.maxPos.h.name} would be ${pc((c.maxPos.v / TOTAL) * 100, 1)} of the portfolio (limit 10%)` }
    : { id: "conc", name: "Concentration limit", st: "pass", msg: `No single position exceeds 10% (largest ${pc((c.maxPos.v / TOTAL) * 100, 1)})` });
  out.push(c.cashAfter < 0
    ? { id: "liq", name: "Liquidity & cash", st: "block", msg: `Buys exceed sale proceeds plus available cash by ${fm(-c.cashAfter)}` }
    : { id: "liq", name: "Liquidity & cash", st: "pass", msg: `Cash + daily-liquid assets ${pc((c.liquid / TOTAL) * 100, 0)} (minimum 10%) · cash after ${fm(c.cashAfter)}` });
  out.push(c.tax > 100e3
    ? { id: "tax", name: "Tax impact review", st: "approve", msg: `Estimated CGT ${fm(c.tax)} exceeds £100k — senior sign-off required` }
    : { id: "tax", name: "Tax impact review", st: "pass", msg: `Estimated CGT ${fm(c.tax)} (threshold £100k)` });
  return out;
}
const sigOf = (cs) => cs.filter((x) => x.st === "approve").map((x) => x.id + ":" + x.msg).join("|");

/* ================================================================ rendering shell */
const root = $("#root");
const STEPS = ["Risk detection", "Diagnosis", "Path to target", "Compliance", "Advisor review", "Simulation", "Approval", "Fulfilment"];
function curStep() {
  if (S.role === "client") return 7;
  if (S.role === "ops") return 8;
  return { dash: 1, portfolio: 2, gen: 3, advice: S._focus || 3 }[S.view] || 1;
}
function reach(n) { if (n > S.far) S.far = n; }
function renderChrome() {
  const cur = curStep();
  $("#steps").innerHTML = STEPS.map((s, i) => `<button data-step="${i + 1}" class="${i + 1 === cur ? "on" : i + 1 < S.far || (i + 1 === 8 && S.done) ? "done" : ""}"><i>${i + 1 < S.far || (S.done && i === 7) ? "✓" : i + 1}</i>${s}</button>`).join("");
  $$("#roles button").forEach((b) => b.classList.toggle("on", b.dataset.role === S.role));
}
function render(keepScroll) {
  const y = window.scrollY;
  renderChrome();
  if (S.role === "client") root.innerHTML = clientView();
  else root.innerHTML = shell(S.role === "ops" ? opsView() : { dash: dashView, portfolio: portfolioView, gen: genView, advice: adviceView }[S.view]());
  if (S.view === "portfolio" && S.role === "advisor") mountPerfChart();
  if (keepScroll) window.scrollTo(0, y);
  save();
}
function shell(inner) {
  const nav = S.role === "ops"
    ? [["grid", "Overview"], ["users", "Clients"], ["clip", "Trading operations", "ops", true], ["listq", "Reconciliation"]]
    : [["grid", "Overview"], ["users", "Clients"], ["pie", "Portfolios"], ["scale", "Risk rebalancing", "dash", S.view === "dash" || S.view === "portfolio"], ["advice", "Advice tool", "advice", S.view === "advice" || S.view === "gen"], ["clip", "Trading operations", "ops"], ["listq", "Research"]];
  const who = S.role === "ops" ? ["Marcus Lee", "Trading operations", "ML"] : ["John Turner", "Head of Advice", "JT"];
  const unread = S.audit.length;
  return `<div class="app">
  <aside class="side">
    <div class="exp">${I("chev")}</div>
    ${nav.map(([ic, tip, go, on]) => `<button class="nav ${on ? "on" : ""}" data-tip="${tip}" ${go ? `data-go="${go}"` : 'data-act="soon"'} aria-label="${tip}">${I(ic)}</button>`).join("")}
    <hr>${`<button class="nav" data-tip="Team" data-act="soon">${I("team")}</button><button class="nav" data-tip="Onboarding" data-act="soon">${I("useradd")}</button>`}<hr>
    <button class="nav bottom" data-tip="Sign out" data-act="soon">${I("logout")}</button>
  </aside>
  <main class="main">
    <div class="top">
      <button class="ib" data-act="audit" title="Audit trail" aria-label="Audit trail">${I("audit")}${unread ? '<span class="dot"></span>' : ""}</button>
      <button class="ib" data-act="soon" aria-label="Notifications">${I("bell")}</button>
      <button class="ib" data-act="soon" aria-label="Messages">${I("msg")}</button>
      <button class="ib" data-act="soon" aria-label="Settings">${I("gear")}</button>
      <div class="who"><b>${who[0]}</b>${who[1]} · Heritage Holdings</div><div class="avatar">${who[2]}</div>
    </div>
    <div class="narrow-note">This is a desktop professional tool. It works here, but it's best viewed on a wider screen.</div>
    ${inner}
  </main></div>`;
}
const hint = (id, k, html) => (S.hints[id] ? "" : `<div class="hint"><span class="k">${k}</span><span>${html}</span><button class="x" data-act="hint" data-id="${id}" aria-label="Dismiss">${I("x", "sm")}</button></div>`);
const info = (t) => `<i class="info" data-tip="${esc(t)}">i</i>`;

/* ================================================================ 1 · dashboard */
function henryStatus() {
  if (S.done) return ["Rebalanced", "green"];
  if (S.client === "approved") return ["Approved · trading", "green"];
  if (S.client === "declined") return ["Client declined", "red"];
  if (S.client === "discuss") return ["Client wants to discuss", "amber"];
  if (S.sent) return ["Pending approval", ""];
  if (S.trades) return ["Draft proposal", "blue"];
  return null;
}
function bookRows() {
  return BOOK.map((c) => {
    const o = { ...c, snoozed: S.snoozed.includes(c.id) };
    if (c.id === "henry" && S.done) { o.band = "within"; o.impact = 1; o.drift = 0.4; }
    return o;
  });
}
function dashView() {
  const D = S.dash, rows = bookRows();
  const inModel = rows.filter((c) => D.model === "All" || c.model === D.model);
  const breach = inModel.filter((c) => c.band === "breach").length, out = inModel.filter((c) => c.band === "out").length;
  const atRisk = inModel.filter((c) => c.band !== "within").reduce((s, c) => s + c.size, 0) * 1e6;
  let list = inModel.filter((c) => (D.tab === "Snoozed" ? c.snoozed : D.tab === "Action required" ? c.band !== "within" && !c.snoozed : !c.snoozed));
  if (D.kpi) list = list.filter((c) => c.band === D.kpi);
  if (D.q) list = list.filter((c) => c.name.toLowerCase().includes(D.q.toLowerCase()));
  const lvl = (c) => (c.impact >= 50 ? "Critical" : c.impact >= 35 ? "High" : c.impact >= 20 ? "Medium" : "Low");
  if (D.impact) list = list.filter((c) => lvl(c) === D.impact);
  if (D.status) list = list.filter((c) => (D.status === "pending" ? (c.wf === "pending" || (c.id === "henry" && S.sent && !S.done)) : c.band === D.status));
  const [sk, sd] = D.sort;
  list.sort((a, b) => (sk === "name" ? a.name.localeCompare(b.name) : a[sk] - b[sk]) * sd);
  const pages = Math.max(1, Math.ceil(list.length / D.per));
  if (D.page > pages) D.page = pages;
  const pageRows = list.slice((D.page - 1) * D.per, D.page * D.per);
  const th = (k, l, cls = "") => `<th class="s ${cls} ${sk === k ? "act" : ""}" data-sort="${k}">${l}<span class="ar">${sk === k ? (sd < 0 ? "↓" : "↑") : "⇅"}</span></th>`;
  const kpi = (k, l, v, cls, tip) => `<button class="card kpi ${D.kpi === k ? "sel" : ""}" data-kpi="${k}"><div class="l">${l} ${info(tip)}</div><div class="v ${cls}">${v}</div></button>`;
  return `
  ${hint("dash", "Step 1 · Risk detection", "Mandate breaches need action now; out-of-range drift needs monitoring. <b>Henry Clarke</b> is +9.1 pts out of range — click his row to diagnose why.")}
  <div class="ph"><h1>Risk rebalancing</h1></div>
  <div class="toolbar" style="margin-top:0"><div class="seg">${["All", "Discretionary", "Advisory"].map((m) => `<button class="${D.model === m ? "on" : ""}" data-model="${m}">${m}</button>`).join("")}</div><span class="sp"></span><span class="asof">Market data as of 15 mins ago</span></div>
  <div class="grid g5 mb">
    ${kpi("breach", "Breached mandate", breach, "t-red", "Outside the client's mandated limits. Requires immediate action and a documented response.")}
    ${kpi("out", "Out of range", out, "t-amber", "Drifted beyond the tolerance band but still within mandate. Monitor and propose a rebalance.")}
    ${kpi("within", "Within band", inModel.length - breach - out, "", "Within the agreed drift tolerance. No action needed.")}
    <div class="card kpi"><div class="l">Total AUM at risk ${info("Sum of portfolio value for clients in breach or out of range.")}</div><div class="v num">${fm(atRisk, 1)}</div></div>
    <div class="card kpi"><div class="l">Est. revenue exposure</div><div class="v num">${fm(atRisk * 0.00086, 2)}</div></div>
  </div>
  <div class="toolbar">
    <div class="seg">${["All", "Action required", "Snoozed"].map((m) => `<button class="${D.tab === m ? "on" : ""}" data-dtab="${m}">${m}${m === "Snoozed" && S.snoozed.length ? ` (${S.snoozed.length})` : ""}</button>`).join("")}</div>
    <span class="sp"></span>
    <label class="search">${I("search", "sm")}<input id="dq" placeholder="Search by client name…" value="${esc(D.q)}"></label>
    <select class="dd" data-f="impact"><option value="">All impact levels</option>${["Critical", "High", "Medium", "Low"].map((x) => `<option ${D.impact === x ? "selected" : ""}>${x}</option>`).join("")}</select>
    <select class="dd" data-f="status"><option value="">All statuses</option>${[["breach", "Mandate breach"], ["out", "Out of range"], ["within", "Within band"], ["pending", "Pending approval"]].map(([v, l]) => `<option value="${v}" ${D.status === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <span class="count">${list.length} clients</span>
  </div>
  <div class="card"><div class="tbl-wrap"><table class="t">
    <thead><tr><th style="width:44px"><span class="cb"></span></th>${th("name", "Client")}<th>Model</th>${th("impact", "Impact")}${th("size", "Portfolio size")}${th("drift", "Drift")}${th("eq", "Exposure breach")}${th("liqp", "Liquidity")}<th>Status</th><th class="r">Action</th></tr></thead>
    <tbody>${pageRows.length ? pageRows.map((c) => {
      const l = lvl(c), hs = c.id === "henry" ? henryStatus() : null;
      const st = hs ? `<span class="pill ${hs[1]}">${hs[0]}</span>` : c.wf === "pending" ? "Pending approval" : c.band === "breach" ? '<span class="dot d-red"></span>Mandate breach' : c.band === "out" ? (c.impact >= 40 ? '<span class="dot d-amber"></span>Out of range' : "Out of range") : '<span class="t-muted">Within band</span>';
      const ic = c.wf === "pending" || (c.id === "henry" && S.sent) ? "mail" : c.model === "Advisory" ? "pen" : "refresh";
      return `<tr class="click ${c.id === "henry" && !S.hints.dash ? "hl" : ""}" data-client="${c.id}">
        <td><span class="cb"></span></td><td><b style="font-weight:500">${c.name}</b></td><td>${c.model}</td>
        <td><span class="dot d-${{ Critical: "crit", High: "high", Medium: "med", Low: "low" }[l]}"></span>${l} <span class="t-muted">(${c.impact})</span></td>
        <td class="num">£${c.size}m</td><td class="num">+${c.drift.toFixed(1)} pts</td>
        <td class="two num">${c.eq ? `+${c.eq}% <span>(Equity)</span><br>` : ""}${c.usd ? `+${c.usd}% <span>(USD)</span>` : ""}${!c.eq && !c.usd ? '<span>—</span>' : ""}</td>
        <td>${c.liq} <span class="t-muted">(${c.liqp}%)</span></td><td>${st}</td>
        <td class="r" style="white-space:nowrap"><button class="iconbtn" data-client="${c.id}" title="${ic === "mail" ? "Proposal sent" : "Open"}">${I(ic)}</button><button class="iconbtn" data-menu="${c.id}" aria-label="More">${I("dots")}</button></td></tr>`;
    }).join("") : `<tr><td colspan="10" class="empty">${D.tab === "Snoozed" ? "No snoozed clients. Snooze a client from the ⋮ menu to hide it for 7 days." : "No clients match these filters."}</td></tr>`}</tbody>
  </table></div>${pager(D.page, pages, "dpage", D.per)}</div>`;
}
function pager(page, pages, key, per) {
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i <= 3 || i > pages - 2 || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== "…") nums.push("…");
  return `<div class="pager" style="padding:14px 16px"><div class="pp">Show <select class="dd" data-per="${key}">${[10, 25, 50].map((n) => `<option ${per === n ? "selected" : ""}>${n}</option>`).join("")}</select> items per page</div>
  <div class="pages"><button data-${key}="${page - 1}" ${page <= 1 ? "disabled" : ""} aria-label="Previous">${I("chev", "sm").replace("<svg", '<svg style="transform:scaleX(-1)"')}</button>${nums.map((n) => (n === "…" ? "<span>…</span>" : `<button class="${n === page ? "on" : ""}" data-${key}="${n}">${n}</button>`)).join("")}<button data-${key}="${page + 1}" ${page >= pages ? "disabled" : ""} aria-label="Next">${I("chev", "sm")}</button></div></div>`;
}

/* ================================================================ 2 · portfolio (diagnosis) */
function allocBars(sets, groups, targets) {
  return `<div class="bars">${sets.map(([lbl, d]) => `<div class="lbl">${lbl}</div><div class="bar">${groups.map((g, i) => `<i style="width:${d[g]}%;background:${COLORS[i]}"></i>`).join("")}</div>`).join("")}</div>`;
}
function portfolioView() {
  const c = calc({});
  const contrib = HOLDINGS.filter((h) => h.rf > 0 && h.drift > 0).map((h) => ({ h, imp: +((h.drift * h.rf * 2.2).toFixed(1)) })).sort((a, b) => b.imp - a.imp).slice(0, 5);
  const q = S.assetsQ.toLowerCase();
  const [ak, ad] = S.assetsSort;
  const assets = HOLDINGS.filter((h) => h.name.toLowerCase().includes(q)).sort((a, b) => (ak === "w" ? a.v - b.v : ak === "ytd" ? a.ytd - b.ytd : a.drift - b.drift) * ad);
  const ath = (k, l) => `<th class="s r ${ak === k ? "act" : ""}" data-asort="${k}">${l}<span class="ar">${ak === k ? (ad < 0 ? "↓" : "↑") : "⇅"}</span></th>`;
  const legend = (groups, now, tgt) => `<div class="legend">${groups.map((g, i) => { const off = Math.abs(now[g] - tgt[g]) >= 3; return `<div><span><i class="sw" style="background:${COLORS[i]}"></i>${g}</span><span class="num">${off ? '<i class="warnd"></i>' : ""}${now[g].toFixed(0)}% | ${tgt[g]}%</span></div>`; }).join("")}</div>`;
  const hasDraft = !!S.trades;
  return `
  ${hint("pf", "Step 2 · Diagnosis", "The risk score is broken into its structural drivers, with the AI suggestion on the same screen so you can go from <b>why</b> to <b>what next</b> without switching tools. Generate the rebalance proposal when ready.")}
  <div class="crumb"><a href="#" data-go="dash">Risk rebalancing</a> / Henry Clarke's portfolio</div>
  <div class="ph"><h1>Henry Clarke's portfolio | Advisory</h1><span class="asof">Market data as of 5 hours ago</span></div>
  <div class="grid g3 mb">
    <div class="card pad riskcard"><h3 style="margin-bottom:8px">Risk score ${info("Composite 0–100 score from volatility, beta, concentration and currency exposure. Target is set in the Investment Policy Statement.")}</h3>
      <div class="nums"><div><b class="t-amber">69</b><span>Current</span></div><div><b>60</b><span>Target</span></div></div>
      <div style="font-size:13.5px">Action required (+9 pts above target)</div></div>
    <div class="card pad"><h3>Risk breakdown ${info("How many points each structural driver adds above target.")}</h3>
      <div class="kv"><span>Equity beta</span><span>+5 pts</span></div><div class="kv"><span>Growth concentration</span><span>+5 pts</span></div><div class="kv"><span>USD exposure</span><span>+2 pts</span></div></div>
    <div class="card pad"><h3>Primary risk contributors ${info("Asset classes or currencies furthest from target.")}</h3>
      <div class="kv"><span>Equities</span><span><b>46%</b> current | <b>40%</b> target</span></div><div class="kv"><span>USD</span><span><b>26%</b> current | <b>20%</b> target</span></div></div>
  </div>
  <div class="card pad mb"><h3>Top 5 contributors to risk increase</h3><div class="tbl-wrap"><table class="t">
    <thead><tr><th>Asset name</th><th class="r">Risk impact ↓</th><th class="r">Drift</th><th>Driver</th></tr></thead>
    <tbody>${contrib.map(({ h, imp }) => `<tr><td>${h.name}</td><td class="r num">+${imp.toFixed(1)} pts</td><td class="r num">+${h.drift.toFixed(1)}%</td><td>${{ nvda: "High beta growth", vuag: "US rally", lgt: "Growth concentration", iwda: "Global equity", vukg: "UK large-cap", usdc: "FX strength" }[h.id] || "—"}</td></tr>`).join("")}</tbody></table></div></div>
  <div class="grid g3 mb">
    <div class="card pad"><h3>Strategic trigger</h3><p class="lead">Allocation drift beyond defined risk band</p>
      <p class="t2">Extended outperformance in US growth equities has shifted portfolio risk profile beyond long-term allocation targets.</p>
      <ul class="ul"><li>US large-cap <b>+12%</b> vs global +6%</li><li>USD <b>+6%</b> vs GBP</li></ul></div>
    <div class="card pad"><h3>Strategic impact</h3><p class="lead">Deviation from long-term allocation framework:</p>
      <ul class="ul"><li>Risk <b>+9 pts</b> vs target</li><li>Equity allocation <b>+6 pts</b> vs target</li><li>Higher growth concentration</li><li>USD exposure amplified</li></ul></div>
    <div class="card pad ai"><h3>AI rebalance suggestion <span class="badge">Recommendation</span></h3><p class="lead">Reinforce strategic allocation discipline:</p>
      <ul class="ul"><li>Reduce equities <b>5–6%</b></li><li>Trim US large-cap</li><li>Add fixed income / non-USD</li></ul>
      <p class="why">Based on the IPS dated 12 Jan 2026 and the All-Weather model. You review and decide — nothing is executed without your sign-off and the client's approval.</p>
      <button class="btn white" data-act="${hasDraft ? "open-advice" : "generate"}">${I("advice", "sm")} ${hasDraft ? "Open draft proposal" : "Generate rebalance proposal"}</button></div>
  </div>
  <div class="card pad mb"><h3>Exposures</h3><div class="grid g3" style="gap:40px">
    <div><h4>Asset allocation</h4>${allocBars([["Current", c.clsNow], ["Target", TARGET]], CLASSES)}${legend(CLASSES, c.clsNow, TARGET)}</div>
    <div><h4>Currency</h4>${allocBars([["Current", c.ccyNow], ["Target", CCY_T]], CCY)}${legend(CCY, c.ccyNow, CCY_T)}</div>
    <div><h4>Liquidity</h4>${(() => { const L = ["Illiquid", "Annually", "Quarterly", "Monthly", "Weekly", "Daily"], n = { Illiquid: 58, Annually: 18, Quarterly: 10, Monthly: 5, Weekly: 4, Daily: 5 }, t = { Illiquid: 55, Annually: 20, Quarterly: 10, Monthly: 5, Weekly: 5, Daily: 5 }; return allocBars([["Current", n], ["Target", t]], L) + legend(L, n, t); })()}</div>
  </div></div>
  <div class="card mb"><div class="chart-wrap"><div class="chart" id="perf"><svg id="perfsvg"></svg><div class="tip" id="ptip"></div></div>
    <div class="chart-side">
      <div class="grp"><div class="h" data-chart="perf"><span class="cb ${S.chart.perf ? "on" : ""}"></span>Performance</div>
        <div class="kv"><span>Return</span><span>20.3%</span></div><div class="kv"><span>Benchmark</span><span>22.2%</span></div><div class="kv"><span>Difference</span><span>-1.9%</span></div></div>
      <div class="grp"><div class="h" data-chart="risk"><span class="cb ${S.chart.risk ? "on" : ""}"></span>Risk score</div>${S.chart.risk ? '<div class="kv"><span>Start</span><span>58</span></div><div class="kv"><span>Now</span><span>69</span></div>' : ""}</div>
      <div class="grp"><div class="h" data-chart="value"><span class="cb ${S.chart.value ? "on" : ""}"></span>Value</div>
        <div class="kv"><span>Start value</span><span>£151.2m</span></div><div class="kv"><span>Total inflows</span><span>£4.0m</span></div><div class="kv"><span>Total outflows</span><span>£6.4m</span></div><div class="kv"><span>Total gain/loss</span><span>£31.2m</span></div><div class="kv"><span>End value</span><span>£180.0m</span></div></div>
    </div></div></div>
  <div class="card pad mb"><div class="toolbar" style="margin:0 0 6px"><h3 style="margin:0">Investable assets <small>${HOLDINGS.length} tradeable · 54 locked holdings (private markets, structured)</small></h3><span class="sp"></span><label class="search">${I("search", "sm")}<input id="aq" placeholder="Search by asset name…" value="${esc(S.assetsQ)}"></label></div>
    <div class="tbl-wrap" id="assets"><table class="t"><thead><tr><th>Asset name</th><th class="r">Value</th>${ath("w", "Weight")}${ath("ytd", "Performance (YTD)")}${ath("drift", "Drift")}</tr></thead>
    <tbody>${assets.map((h) => { const w = (h.v / TOTAL) * 100; return `<tr><td>${h.name}</td><td class="r num">${fmF(h.v)}</td><td class="r num"><span class="wbar"><i style="width:${Math.min(100, w * 14)}%"></i></span>${w.toFixed(1)}%</td><td class="r num">${sgn(h.ytd)}%${h.fx ? " (FX)" : ""}</td><td class="r num">${sgn(h.drift)}%</td></tr>`; }).join("") || '<tr><td colspan="5" class="empty">No assets match.</td></tr>'}</tbody></table></div></div>
  <div class="card pad"><h3>Transactions <small>last 8</small></h3><div class="tbl-wrap"><table class="t"><thead><tr><th>Date</th><th class="r">Amount</th><th>Inflow/outflow</th><th>Type</th><th>Notes</th></tr></thead><tbody>
    ${[["24/02/2026", 20000, "Inflow", "Deposit", "ISA contribution"], ["20/02/2026", 1500000, "Inflow", "Deposit", "Business sale proceeds (tranche 2)"], ["14/02/2026", 42100, "Management fees", "Withdrawal", "Q4 advisory fee"], ["01/02/2026", 250000, "Withdrawal", "Withdrawal", "Family trust distribution"], ["31/01/2026", 18450, "Interest income", "Deposit", "USD cash interest"], ["15/01/2026", 1500000, "Inflow", "Deposit", "Business sale proceeds (tranche 1)"], ["12/01/2026", 0, "—", "Review", "IPS annual review — risk target 60 confirmed"], ["05/01/2026", 60000, "Inflow", "Deposit", "SIPP contribution"]].map((r) => `<tr><td>${r[0]}</td><td class="r num">${r[1] ? fmF(r[1]) : "—"}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`).join("")}
  </tbody></table></div></div>`;
}
function mountPerfChart() {
  const svg = $("#perfsvg"); if (!svg) return;
  const W = svg.clientWidth || 800, H = 360, pl = 40, pr = 44, pt = 16, pb = 30;
  const r = rnd(7), n = 52, ret = [], ben = [], val = [], risk = [];
  let a = 0, b = 0, v = 151.2, rk = 58;
  for (let i = 0; i < n; i++) {
    a += (r() - 0.43) * 1.6; b += (r() - 0.42) * 1.6; if (i === 36) { a -= 5; b -= 5.5; }
    v = 151.2 + (i / (n - 1)) * 28.8 + (r() - 0.5) * 3; rk += (r() - 0.35) * 0.5;
    ret.push(a); ben.push(b); val.push(v); risk.push(rk);
  }
  const k1 = 20.3 / ret[n - 1], k2 = 22.2 / ben[n - 1];
  for (let i = 0; i < n; i++) { ret[i] *= k1; ben[i] *= k2; risk[i] = 58 + ((risk[i] - 58) / (risk[n - 1] - 58)) * 11; }
  val[n - 1] = 180;
  const x = (i) => pl + (i / (n - 1)) * (W - pl - pr);
  const yl = (p) => pt + (1 - (p + 10) / 40) * (H - pt - pb);
  const yv = (m) => pt + (1 - m / 200) * (H - pt - pb);
  const months = ["MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC", "JAN '26", "FEB"];
  let s = "";
  for (let g = 0; g <= 4; g++) { const yy = pt + (g / 4) * (H - pt - pb); s += `<line x1="${pl}" x2="${W - pr}" y1="${yy}" y2="${yy}" stroke="#e0e3e6"/>`; s += `<text x="${pl - 8}" y="${yy + 4}" font-size="11" fill="#6b7780" text-anchor="end">£${200 - g * 50}m</text><text x="${W - pr + 8}" y="${yy + 4}" font-size="11" fill="#6b7780">${30 - g * 10}%</text>`; }
  months.forEach((m, i) => { s += `<text x="${pl + ((i + 0.5) / 12) * (W - pl - pr)}" y="${H - 8}" font-size="11" fill="#6b7780" text-anchor="middle">${m}</text>`; });
  if (S.chart.value) { const bw = ((W - pl - pr) / n) * 0.7; val.forEach((m, i) => { s += `<rect x="${x(i) - bw / 2}" y="${yv(m)}" width="${bw}" height="${H - pb - yv(m)}" fill="#36c3d8" opacity=".55"/>`; }); }
  const path = (arr, f) => arr.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${f(p).toFixed(1)}`).join("");
  if (S.chart.perf) { s += `<path d="${path(ben, yl)}" fill="none" stroke="#1f2a33" stroke-width="2"/><path d="${path(ret, yl)}" fill="none" stroke="#1f6f87" stroke-width="2.2"/>`; }
  if (S.chart.risk) { s += `<path d="${path(risk, (p) => pt + (1 - (p - 40) / 40) * (H - pt - pb))}" fill="none" stroke="#c9861a" stroke-width="2" stroke-dasharray="5 4"/>`; }
  s += `<line id="cur" x1="0" x2="0" y1="${pt}" y2="${H - pb}" stroke="#1f2a33" stroke-width="1" opacity="0"/>`;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = s;
  const tip = $("#ptip"), cur = $("#cur", svg), box = $("#perf");
  svg.onmousemove = (e) => {
    const rect = svg.getBoundingClientRect(); const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.max(0, Math.min(n - 1, Math.round(((px - pl) / (W - pl - pr)) * (n - 1))));
    cur.setAttribute("x1", x(i)); cur.setAttribute("x2", x(i)); cur.setAttribute("opacity", ".6");
    const d = new Date(Date.UTC(2025, 2, 3) + i * 7 * 864e5);
    tip.innerHTML = `<div class="d">${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]} ${d.getUTCFullYear()}</div><div class="row"><span>Return</span><b>${ret[i].toFixed(1)}%</b></div><div class="row"><span>Benchmark</span><b>${ben[i].toFixed(1)}%</b></div><div class="row"><span>Value</span><b>£${val[i].toFixed(1)}m</b></div>${S.chart.risk ? `<div class="row"><span>Risk score</span><b>${risk[i].toFixed(0)}</b></div>` : ""}`;
    const bx = (x(i) / W) * rect.width; tip.style.left = Math.min(bx + 26, box.clientWidth - 250) + "px"; tip.style.top = "30px"; tip.style.opacity = 1;
  };
  svg.onmouseleave = () => { tip.style.opacity = 0; cur.setAttribute("opacity", "0"); };
}

/* ================================================================ 3 · generation + advice tool */
function genView() {
  return `<div class="crumb"><a href="#" data-go="portfolio">Henry Clarke's portfolio</a> / Advice tool</div>
  <div class="card gen"><div class="spin dk" style="width:28px;height:28px;border-width:3px"></div><h2>Generating a rebalance proposal</h2><div class="ln" id="genln">Reading Investment Policy Statement (12 Jan 2026)…</div><div class="prog"><i id="genp"></i></div>
  <p class="t-muted" style="font-size:12.5px;max-width:420px;margin:6px 0 0">The proposal is a starting point. Every line is editable and every change is logged.</p></div>`;
}
function startGen(kind = "standard") {
  S.view = "gen"; render();
  const lines = ["Reading Investment Policy Statement (12 Jan 2026)…", "Applying All-Weather model v3.2 to target weights…", kind === "tax" ? "Prioritising ISA and SIPP disposals to reduce CGT…" : "Selecting most liquid instruments for each sleeve…", "Screening against restricted list and concentration limits…", "Estimating fees and tax lots…"];
  let i = 0;
  const tick = () => {
    const ln = $("#genln"), p = $("#genp"); if (!ln) return;
    if (i < lines.length) { ln.textContent = lines[i]; p.style.width = ((i + 1) / lines.length) * 100 + "%"; i++; setTimeout(tick, 480); return; }
    S.trades = { ...PROPOSALS[kind].trades }; S.aiTrades = { ...PROPOSALS[kind].trades }; S.proposal = kind; S.signoff = null; S.letter = null;
    const c = calc();
    log(ACTORS.ai, 3, `Generated proposal (${PROPOSALS[kind].label}): sell ${fm(c.sells)}, buy ${fm(c.buys)}, risk 69 → ${c.riskR}`, "ai");
    checks(c).filter((x) => x.st !== "pass").forEach((x) => log(ACTORS.comp, 4, `${x.name}: ${x.st === "block" ? "Blocked" : "Requires approval"} — ${x.msg}`, "comp"));
    S.view = "advice"; S._focus = 3; reach(3); render(); window.scrollTo(0, 0);
  };
  setTimeout(tick, 250);
}
function adviceView() {
  if (!S.trades) return `<div class="ph"><h1>Advice tool</h1></div><div class="card empty">No draft proposal yet.<br><br><button class="btn pri" data-go="portfolio">Open Henry Clarke's portfolio</button></div>`;
  const c = calc(), cs = checks(c), hs = allHoldings();
  const nb = cs.filter((x) => x.st === "block").length, na = cs.filter((x) => x.st === "approve").length, np = cs.length - nb - na;
  const locked = S.sent;
  const status = henryStatus();
  const shown = S.compTab ? cs.filter((x) => x.st === S.compTab) : cs;
  const ico = { pass: `<span class="ic t-green">${I("okc")}</span>`, approve: `<span class="ic t-amber">${I("warn")}</span>`, block: `<span class="ic t-red">${I("xbox")}</span>` };
  const tradeCell = (h) => {
    const t = S.trades[h.id] || 0;
    if (h.cash) { const nt = t + c.net; return nt ? `<div class="tradecell"><div class="two r"><span class="${nt < 0 ? "act-sell" : "act-buy"}">${nt < 0 ? "Use" : "Add"}</span> ${fm(Math.abs(nt))}<br><span>${nt < 0 ? "to fund buys" : "from sale proceeds"}</span></div></div>` : '<div class="tradecell t-muted">—</div>'; }
    if (!t) return `<div class="acts">${locked ? "—" : `<button class="a s" data-trade="${h.id}" data-dir="sell" title="Sell" aria-label="Sell ${esc(h.name)}">${I("minusc")}</button><button class="a b" data-trade="${h.id}" data-dir="buy" title="Buy" aria-label="Buy ${esc(h.name)}">${I("plusb")}</button><button class="a w" data-trade="${h.id}" data-dir="switch" title="Switch into another asset" ${h.v ? "" : "disabled"} aria-label="Switch">${I("swap")}</button>`}</div>`;
    const ai = S.aiTrades && S.aiTrades[h.id] === t, ed = S.aiTrades && S.aiTrades[h.id] !== t;
    return `<div class="tradecell"><div class="two r"><span class="${t < 0 ? "act-sell" : "act-buy"}">${t < 0 ? "Sell" : "Buy"}</span> <b style="font-weight:500">${pc((Math.abs(t) / TOTAL) * 100)}</b>${ai ? '<span class="ai-tag">AI</span>' : ed ? '<span class="edited">EDITED</span>' : ""}<br><span>${fmF(Math.abs(t))}</span></div>${locked ? "" : `<button class="x" data-trade="${h.id}" data-dir="${t < 0 ? "sell" : "buy"}" title="Amend">${I("pen", "sm")}</button><button class="x" data-clear="${h.id}" title="Remove">${I("x", "sm")}</button>`}</div>`;
  };
  const gauge = (v, lbl, col) => { const f = Math.max(0, Math.min(1, v / 100)), a = Math.PI * (1 - f), cx = 55, cy = 55, R = 44; return `<div class="gauge"><svg viewBox="0 0 110 62"><path d="M11 55a44 44 0 0 1 88 0" fill="none" stroke="#e2e5e8" stroke-width="7" stroke-linecap="round"/><path d="M11 55A44 44 0 0 1 ${(cx + R * Math.cos(a)).toFixed(1)} ${(cy - R * Math.sin(a)).toFixed(1)}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round"/></svg><b style="color:${col}">${v}</b><span>${lbl}</span></div>`; };
  const legend3 = (groups, now, aft, tgt) => `<div class="legend">${groups.map((g, i) => `<div><span><i class="sw" style="background:${COLORS[i]}"></i>${g}</span><span class="num">${now[g].toFixed(0)}%→${aft[g].toFixed(0)}% | ${tgt[g]}%</span></div>`).join("")}</div>`;
  const rc = c.riskR <= 63 ? "var(--green)" : c.riskR <= 69 ? "var(--amber)" : "var(--red)";
  const hintTxt = locked
    ? (S.client === "approved" ? "Henry approved the proposal. Trades are now in the operations queue — switch to <b>Operations</b> to fulfil them." : "Proposal sent. Switch to the <b>Client</b> view to see the mobile suitability report Henry receives.")
    : nb ? "A compliance check is <b>blocked</b>. Fix the trade it names before you can finalise." : na ? "Try amending a trade: the compliance checks below update as you type. Selling the ISA-wrapped MSCI World holding instead of GIA positions reduces tax — or use <b>Regenerate advice → Tax-aware</b>." : "All checks pass. Record your rationale, then <b>Review & finalise</b>.";
  return `
  ${hint("adv-" + (locked ? "l" : nb ? "b" : na ? "a" : "p"), locked ? "Proposal locked" : "Step 3–4 · Path to target · Compliance", hintTxt)}
  <div class="crumb"><a href="#" data-go="portfolio">Advice tool</a> / ${locked ? "Sent" : "Draft"} / Henry Clarke's advice</div>
  <div class="ph"><h1>Proposed Risk Rebalance – Henry Clarke (+9 pts above target) <span class="pill ${locked ? status[1] : ""}">${locked ? status[0] : "Draft"}</span>${S.counter ? `<span class="pill amber">${I("flag", "sm")} Counter view: ${esc(S.counter.stance)}</span>` : ""}</h1><span class="asof">Data as of 26/02/2026 (11:03 AM)</span></div>
  <div class="toolbar" style="margin-top:0">
    <button class="btn ${S.counter ? "on" : ""}" data-act="counter" ${locked ? "disabled" : ""}>${I("flag", "sm")} Counter view</button>
    <button class="btn ${S.rationale ? "on" : ""}" data-act="rationale">${I("info", "sm")} Rationale${S.rationale ? " ✓" : ""}</button>
    <div style="position:relative"><button class="btn" data-act="regen" ${locked ? "disabled" : ""}>${I("refresh", "sm")} Regenerate advice ${I("chevd", "sm")}</button></div>
    <span class="sp"></span>
    <button class="btn" data-act="savedraft" ${locked ? "disabled" : ""}>${I("save", "sm")} Save draft</button>
    ${locked ? (S.client === "declined" || S.client === "discuss" ? `<button class="btn pri" data-act="revise">${I("pen", "sm")} Revise proposal</button>` : `<button class="btn pri" data-role-go="${S.client === "approved" ? "ops" : "client"}">${I(S.client === "approved" ? "clip" : "phone", "sm")} ${S.client === "approved" ? "View in operations" : "View as client"}</button>`) : `<button class="btn pri" data-act="review" ${nb ? 'aria-disabled="true" style="opacity:.5"' : ""}>${I("eye", "sm")} Review & finalise</button>`}
  </div>
  <div class="card ai-strip"><h3>AI recommended action</h3><ul><li>Reduce equities <b>5–6%</b></li><li>Trim US large-cap</li><li>Add fixed income / non-USD</li></ul><span class="pill">${PROPOSALS[S.proposal]?.label || ""}</span></div>
  <div class="card pad mb">
    <div class="toolbar" style="margin:0 0 4px">${locked ? "" : `<div style="position:relative"><button class="btn" data-act="newasset">${I("plus", "sm")} New asset</button></div>`}<span class="sp"></span><span class="count">${hs.length} tradeable assets · 54 locked</span></div>
    <div class="tbl-wrap"><table class="t" id="advtbl"><thead><tr><th>Asset name</th><th>Institution</th><th>Tax wrapper</th><th class="r">Current</th><th class="r">Action</th><th class="r">After action</th><th class="r">Risk impact</th></tr></thead>
    <tbody>${hs.map((h) => { const t = S.trades[h.id] || 0, aft = c.after[h.id]; const ri = h.cash ? h.rf * ((t + c.net) / TOTAL) * 100 : h.rf * (t / TOTAL) * 100; return `<tr data-row="${h.id}"><td>${h.name}${h.restricted ? ' <span class="pill red" style="font-size:11px">Restricted</span>' : ""}${!h.v ? ' <span class="pill blue" style="font-size:11px">New</span>' : ""}</td><td>${h.inst}</td><td>${h.wrap}</td>
      <td class="r two num">${pc((h.v / TOTAL) * 100)}<br><span>${fmF(h.v)}</span></td><td class="r">${tradeCell(h)}</td><td class="r two num">${pc((aft / TOTAL) * 100)}<br><span>${fmF(aft)}</span></td><td class="r num">${Math.abs(ri) >= 0.05 ? `${sgn(ri)} pts` : "–"}</td></tr>`; }).join("")}</tbody></table></div>
    <div class="totals num" id="totals"><div><span class="k">Sell</span><b class="act-sell">${pc((c.sells / TOTAL) * 100)}</b> (${fm(c.sells)})</div><div><span class="k">Buy</span><b class="act-buy">${pc((c.buys / TOTAL) * 100)}</b> (${fm(c.buys)})</div><div><span class="k">Net cash impact</span><b>${fm(c.net)}</b></div><div><span class="k">Est. fees ${info("Dealing and FX costs at 0.07% of traded value.")}</span><b>${fm(c.fees)}</b> (0.07% of traded)</div><div><span class="k">Est. tax ${info("CGT at 24% on realised gains in GIA. ISA, SIPP and cash wrappers are tax-free.")}</span><b>${fm(c.tax)}</b></div><div><span class="k">Risk</span><b>69 → ${c.riskR}</b> (${sgn(c.risk - BASE_RISK)} pts)</div></div>
  </div>
  <div class="card pad mb" id="compliance"><h3>Compliance checks <span class="live">Live</span><small>re-run on every change</small></h3>
    <div class="ctabs">${[["block", "Blocked", nb, "t-red", "xbox", "Proposal cannot be sent until this is resolved."], ["approve", "Requires approval", na, "t-amber", "warn", "Can proceed with senior sign-off, recorded in the audit trail."], ["pass", "Check passed", np, "t-green", "okc", "Rule satisfied."]].map(([k, l, v, cl, ic, tp]) => `<button class="${S.compTab === k ? "on" : ""}" data-ctab="${k}"><div><div class="l">${l} ${info(tp)}</div><div class="v">${v}</div></div><span class="${cl}">${I(ic)}</span></button>`).join("")}</div>
    <div class="checks">${shown.map((x) => `<div class="check" data-check="${x.id}">${ico[x.st]}<div><b>${x.name}</b><span>${esc(x.msg)}</span></div>${x.fix && !locked ? `<button class="btn sm act" data-clear="${x.fix}">Remove trade</button>` : ""}</div>`).join("") || '<div class="empty">Nothing in this group.</div>'}</div>
  </div>
  <div class="card pad mb"><h3>Exposure impacts</h3><div class="exp-grid">
    <div><h4>Risk score</h4><div class="gauges">${gauge(69, "Current", "var(--amber)")}${gauge(c.riskR, "After action", rc)}${gauge(60, "Target", "var(--pri)")}</div></div>
    <div><h4>Asset allocation</h4>${allocBars([["Current", c.clsNow], ["After action", c.cls], ["Target", TARGET]], CLASSES)}${legend3(CLASSES, c.clsNow, c.cls, TARGET)}</div>
    <div><h4>Currency</h4>${allocBars([["Current", c.ccyNow], ["After action", c.ccy], ["Target", CCY_T]], CCY)}${legend3(CCY, c.ccyNow, c.ccy, CCY_T)}</div>
    <div><h4>Top positions after action</h4><div class="legend">${hs.slice().sort((a, b) => c.after[b.id] - c.after[a.id]).slice(0, 6).map((h) => `<div><span style="max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${h.name.replace(/ UCITS ETF.*| \(.*/, "")}</span><span class="num">${pc((c.after[h.id] / TOTAL) * 100, 1)}</span></div>`).join("")}</div></div>
  </div></div>
  ${stressCard(c)}
  <div class="card pad"><h3>Internal notes <small>not shared with the client</small></h3><textarea class="notes" id="notes" placeholder="Add notes…">${esc(S.notes)}</textarea></div>`;
}

/* stress test model: lifetime wealth from age 64 */
const SCEN = {
  Market: [["base", "Base", "Long-run capital market assumptions", 0, 0], ["gfc", "Global Financial Crisis (2008)", "Global equities -50% at age 68", -0.5, -0.05], ["rate", "2022 Rate Shock", "Rates +200bps", -0.18, -0.16], ["rec", "Recession Case", "Global equities -25% for 1Y", -0.25, 0.02], ["usd", "USD Shock", "USD -15% depreciation", -0.04, 0, -0.15], ["mega", "Mega-cap Selloff", "Top 5 US equities -35%", -0.12, 0]],
  Inflation: [["inf5", "Persistent inflation", "CPI 5% for 5 years", -0.08, -0.12], ["stag", "Stagflation", "CPI 7%, equities -20%", -0.2, -0.1]],
  Tax: [["cgt", "CGT rate rise", "CGT 24% → 32% from 2027", -0.01, 0], ["iht", "IHT on pensions", "Pensions in estate from 2027", -0.03, 0]],
};
function project(c, s) {
  const eq = c.cls.Equities / 100, usd = c.ccy.USD / 100;
  const sig = 0.04 + 0.3 * eq + 0.3 * Math.max(0, usd - 0.2), mu = 0.02 + 0.07 * eq - 0.5 * sig * sig, spend0 = 3e6;
  const shock = s ? s[3] * eq * 1.25 + (s[4] || 0) * (1 - eq) * 0.6 + (s[5] || 0) * usd : 0;
  const out = []; let w = TOTAL;
  for (let age = 64; age <= 100; age++) {
    if (age === 68) w *= 1 + shock;
    w = Math.max(0, w); out.push(w);
    w = w * (1 + mu) - spend0 * Math.pow(1.025, age - 64);
  }
  // peak drawdown: the scenario shock, or a 2-sigma bad year when there is no shock
  return { out, dd: shock ? shock : -2 * sig, term: out[out.length - 1] };
}
function stressCard(c) {
  const list = SCEN[S.stressTab];
  const s = Object.values(SCEN).flat().find((x) => x[0] === S.scenario) || SCEN.Market[1];
  const cur = project(calc({}), s), aft = project(c, s);
  const W = 760, H = 380, pl = 56, pr = 16, pt = 16, pb = 44, max = 400e6;
  const x = (i) => pl + (i / 36) * (W - pl - pr), y = (v) => pt + (1 - Math.max(0, v) / max) * (H - pt - pb);
  const path = (a) => a.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  let g = "";
  for (let k = 0; k <= 4; k++) g += `<line x1="${pl}" x2="${W - pr}" y1="${y(k * 1e8)}" y2="${y(k * 1e8)}" stroke="#dfe2e5"/><text x="${pl - 8}" y="${y(k * 1e8) + 4}" font-size="11" text-anchor="end" fill="#6b7780">£${k * 100}M</text>`;
  for (let a = 64; a <= 100; a += 4) g += `<line x1="${x(a - 64)}" x2="${x(a - 64)}" y1="${pt}" y2="${H - pb}" stroke="#e8eaec"/><text x="${x(a - 64)}" y="${H - pb + 18}" font-size="11" text-anchor="middle" fill="#6b7780">${a}</text>`;
  if (s[3] || s[4]) g += `<text x="${x(4)}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#6b7780">${s[1].split(" (")[0]}</text>`;
  const fail = (p) => Math.max(1, Math.min(60, Math.round(40 - p.term / 8e6)));
  return `<div class="card pad mb" id="stress"><div class="stress-top"><div><h3>Stress test</h3><div class="seg boxed"><button class="on">Lifetime wealth</button><button data-act="soon">Cashflows</button></div></div>
    <div class="metrics num"><div>Start wealth<b>£180m</b></div><div>Terminal wealth<b>${fm(cur.term, 0)} → ${fm(aft.term, 0)}</b></div><div>Peak drawdown<b>${(cur.dd * 100).toFixed(0)}% → ${(aft.dd * 100).toFixed(0)}%</b></div><div>Failure probability ${info("Share of simulated paths where wealth falls below the client's essential spending floor before age 100.")}<b>${fail(cur)}% → ${fail(aft)}%</b></div></div></div>
    <div class="stress"><div><svg viewBox="0 0 ${W} ${H}">${g}<path d="${path(cur.out)}" fill="none" stroke="#b9bfc4" stroke-width="2.5" stroke-dasharray="7 6"/><path d="${path(aft.out)}" fill="none" stroke="#1f6f87" stroke-width="3"/>
      <circle cx="${W - 230}" cy="22" r="5" fill="#b9bfc4"/><text x="${W - 220}" y="26" font-size="12" fill="#3b4750">Current</text><circle cx="${W - 150}" cy="22" r="5" fill="#1f6f87"/><text x="${W - 140}" y="26" font-size="12" fill="#3b4750">After action</text>
      <text x="${(W + pl) / 2}" y="${H - 6}" font-size="11" fill="#3b4750" text-anchor="middle" font-weight="600">AGE</text></svg></div>
    <div class="scen"><h4>Scenarios</h4><div class="seg boxed" style="background:#fff;margin-bottom:10px;width:100%;display:flex">${Object.keys(SCEN).map((k) => `<button style="flex:1" class="${S.stressTab === k ? "on" : ""}" data-stab="${k}">${k}</button>`).join("")}</div>
      ${list.map((o) => `<button class="opt" data-scen="${o[0]}"><div><b style="font-weight:500">${o[1]}</b><small>${o[2]}</small></div><span class="radio ${S.scenario === o[0] ? "on" : ""}"></span></button>`).join("")}</div></div></div>`;
}

/* ================================================================ popovers, drawers, modals */
let pop = null;
function closePop() { if (pop) { pop.remove(); pop = null; } }
function popAt(el, html, w) {
  closePop();
  pop = document.createElement("div"); pop.className = "popover"; if (w) pop.style.width = w + "px"; pop.innerHTML = html; document.body.appendChild(pop);
  const r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
  let left = r.right - pw + window.scrollX; if (left < 10) left = r.left + window.scrollX;
  let top = r.bottom + 6 + window.scrollY; if (r.bottom + ph + 10 > innerHeight) top = r.top - ph - 6 + window.scrollY;
  pop.style.left = Math.max(10, left) + "px"; pop.style.top = top + "px";
  return pop;
}
function tradePop(el, id, dir) {
  const h = allHoldings().find((x) => x.id === id), cur = S.trades[id] || 0;
  if (dir === "switch") {
    const targets = allHoldings().filter((x) => x.id !== id && !x.cash && x.cls !== h.cls || (x.id !== id && x.cls === h.cls && x.ccy !== h.ccy && !x.cash));
    popAt(el, `<h4>Switch from ${esc(h.name.replace(/ \(.*/, ""))}</h4><p class="sub">Sell and reinvest the proceeds in one step.</p>
      <label class="lbl2" style="margin-top:0">Amount</label><div class="row"><div class="field"><span>£</span><input id="pamt" inputmode="decimal" value="${(Math.min(h.v, 2e6) / 1e6).toFixed(2)}"><span>m</span></div></div>
      <label class="lbl2">Into</label><select class="dd" id="pinto" style="width:100%;margin-bottom:14px">${targets.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>
      <div class="err" id="perr"></div><div class="foot"><button class="btn" data-pop="cancel">Cancel</button><button class="btn pri" data-pop="switch" data-id="${id}">Apply switch</button></div>`);
    $("#pamt", pop).select(); return;
  }
  const max = dir === "sell" ? h.v : 20e6;
  popAt(el, `<h4>${dir === "sell" ? "Sell" : "Buy"} · ${esc(h.name.replace(/ \(.*/, ""))}</h4><p class="sub">${h.wrap} · ${h.inst} · holding ${fmF(h.v)}${S.aiTrades?.[id] ? ` · AI proposed ${S.aiTrades[id] < 0 ? "sell" : "buy"} ${fm(Math.abs(S.aiTrades[id]))}` : ""}</p>
    <div class="row"><div class="field"><span>£</span><input id="pamt" inputmode="decimal" value="${cur ? (Math.abs(cur) / 1e6).toFixed(2) : ""}" placeholder="0.00"><span>m</span></div></div>
    <div class="chips">${dir === "sell" ? [["25%", 0.25], ["50%", 0.5], ["All", 1]].map(([l, f]) => `<button data-chip="${((h.v * f) / 1e6).toFixed(2)}">${l}</button>`).join("") : ["1", "2", "5"].map((m) => `<button data-chip="${m}">£${m}m</button>`).join("")}${S.aiTrades?.[id] ? `<button data-chip="${(Math.abs(S.aiTrades[id]) / 1e6).toFixed(2)}">AI amount</button>` : ""}</div>
    <div class="preview" id="pprev"></div><div class="err" id="perr"></div>
    <div class="foot"><button class="btn" data-pop="cancel">Cancel</button><button class="btn pri" data-pop="apply" data-id="${id}" data-dir="${dir}">Apply</button></div>`);
  const inp = $("#pamt", pop);
  const upd = () => {
    const v = parseFloat(inp.value) * 1e6 || 0, prev = $("#pprev", pop), err = $("#perr", pop);
    err.textContent = v > max ? `Exceeds ${dir === "sell" ? "current holding" : "single-order limit"} (${fm(max)})` : "";
    const trial = { ...S.trades, [id]: dir === "sell" ? -v : v }; const c0 = calc(), c1 = calc(trial);
    const cs0 = checks(c0), cs1 = checks(c1), changed = cs1.filter((x, i) => x.st !== cs0[i].st);
    prev.innerHTML = `Risk after action <b>${c0.riskR} → ${c1.riskR}</b> · Est. tax <b>${fm(c1.tax)}</b>${h.wrap !== "GIA" && dir === "sell" ? " (tax-free wrapper)" : ""}<br>${changed.length ? changed.map((x) => `${x.name}: <b class="${x.st === "pass" ? "t-green" : x.st === "block" ? "t-red" : "t-amber"}">${x.st === "pass" ? "passes" : x.st === "block" ? "blocked" : "needs approval"}</b>`).join("<br>") : "No change to compliance status"}`;
  };
  inp.addEventListener("input", upd); upd(); inp.focus(); inp.select();
}
function applyTrade(id, amt, label) {
  const before = S.trades[id] || 0, h = allHoldings().find((x) => x.id === id);
  const cs0 = checks();
  if (amt) S.trades[id] = amt; else delete S.trades[id];
  const cs1 = checks();
  log(ACTORS.advisor, 3, label || `Amended ${h.name.replace(/ \(.*/, "")}: ${before ? `${before < 0 ? "sell" : "buy"} ${fm(Math.abs(before))}` : "no action"} → ${amt ? `${amt < 0 ? "sell" : "buy"} ${fm(Math.abs(amt))}` : "no action"}`);
  cs1.forEach((x, i) => { if (x.st !== cs0[i].st) log(ACTORS.comp, 4, `${x.name}: ${{ pass: "Passed", approve: "Requires approval", block: "Blocked" }[x.st]} — ${x.msg}`, "comp"); });
  if (S.signoff && S.signoff.sig !== sigOf(cs1)) { S.signoff = null; log(ACTORS.comp, 4, "Senior sign-off invalidated — proposal changed after approval", "comp"); }
  S.letter = null;
  render(true);
  const changed = cs1.map((x, i) => (x.st !== cs0[i].st ? x.id : null)).filter(Boolean);
  changed.forEach((cid) => $(`[data-check="${cid}"]`)?.classList.add("changed"));
  $(`[data-row="${id}"]`)?.classList.add("flash"); $("#totals")?.classList.add("flash");
  if (changed.length) toast(`Compliance updated: ${cs1.filter((x) => changed.includes(x.id)).map((x) => `${x.name} ${{ pass: "passes", approve: "needs approval", block: "is blocked" }[x.st]}`).join(", ")}`);
}

function drawer(title, body, foot) {
  closeDrawer();
  const d = document.createElement("div"); d.id = "drawer"; d.innerHTML = `<div class="overlay" data-act="close-drawer" style="background:rgba(30,40,48,.2)"></div><aside class="drawer" role="dialog" aria-label="${esc(title)}"><div class="dh"><h2>${title}</h2><button class="iconbtn" data-act="close-drawer" aria-label="Close">${I("x")}</button></div><div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ""}</aside>`;
  document.body.appendChild(d);
}
function closeDrawer() { $("#drawer")?.remove(); }
function auditDrawer() {
  const steps = (n) => `<span class="stepchip">${n}. ${STEPS[n - 1]}</span>`;
  drawer("Audit trail", S.audit.length ? `<p class="t-muted" style="margin:0 0 16px;font-size:13px">Every recommendation, edit, check and approval — who did it, when, and at which step. Exportable for MiFID II record-keeping.</p><ul class="tl">${S.audit.map((e) => `<li class="k-${e.kind}"><div class="meta"><b>${esc(e.actor)}</b><span>${clockStr(e.t)}</span>${steps(e.step)}</div><div class="what">${esc(e.text)}</div></li>`).join("")}</ul>` : `<div class="empty">Nothing logged yet. Generate a proposal to start the trail.</div>`, `<button class="btn" data-act="export">${I("doc", "sm")} Export (PDF)</button>`);
}
function counterDrawer() {
  const cv = S.counter || { stance: "", text: "" };
  const opts = [["Phase the rebalance", "Agree with the direction, but execute in two tranches to reduce market-timing risk."], ["Keep US exposure", "Disagree with trimming US large-cap; client has USD liabilities."], ["Hold — no action", "Disagree: drift is temporary; revisit at next quarterly review."]];
  drawer("Counter view", `<p class="t-muted" style="margin:0 0 14px;font-size:13px">Overriding the AI is a normal part of advice. Your counter view is recorded alongside the AI proposal, so compliance can see both.</p>
    ${opts.map(([s, d]) => `<button class="cv-opt ${cv.stance === s ? "on" : ""}" data-cv="${s}"><b>${s}</b><span>${d}</span></button>`).join("")}
    <label class="lbl2">Your reasoning</label><textarea class="notes" id="cvtext" placeholder="Explain why you see it differently…">${esc(cv.text)}</textarea>`,
  `${S.counter ? '<button class="btn" data-act="cv-clear">Remove counter view</button>' : ""}<button class="btn pri" data-act="cv-save">Save counter view</button>`);
}
function rationaleDrawer() {
  const c = calc();
  drawer("Rationale", `<div class="mbox" style="background:#f6f8f9"><div class="hd"><b>Why the AI proposed this</b><span class="pill">${PROPOSALS[S.proposal]?.label || "—"}</span></div>
    <ul class="ul" style="margin:0"><li>Risk score 69 vs IPS target 60 (+9 pts) for 3 consecutive weeks</li><li>Equities 46% vs 40% target; USD 26% vs 20%</li><li>Largest contributors: VUAG, Nvidia, L&G Global Tech (+5.8 pts combined)</li><li>Fixed income and GBP sleeves under target, so buys go there</li><li>Restricted list, concentration and liquidity rules applied before proposing</li></ul>
    <p class="t-muted" style="font-size:12px;margin:10px 0 0">Inputs: IPS 12 Jan 2026 · holdings feed 26 Feb 11:03 · Bloomberg prices · tax lots from AJ Bell, Vanguard</p></div>
    <label class="lbl2"><b>Advisor rationale</b> — required before finalising (MiFID II suitability)</label>
    <textarea class="notes" id="ratext" style="min-height:150px" placeholder="In your own words: why is this rebalance suitable for Henry?">${esc(S.rationale)}</textarea>
    <div class="chips" style="margin-top:10px"><button data-act="ra-draft">${I("spark", "sm").replace('class="i sm"', 'class="i sm" style="width:13px;height:13px;vertical-align:-2px"')} Draft from proposal</button></div>
    <p class="t-muted" style="font-size:12.5px">Current proposal: sell ${fm(c.sells)}, buy ${fm(c.buys)}, risk 69 → ${c.riskR}, est. tax ${fm(c.tax)}.</p>`,
  `<button class="btn pri" data-act="ra-save">Save rationale</button>`);
}

function letterText(tone) {
  const c = calc(), cut = S.counter && S.counter.stance === "Phase the rebalance";
  const base = {
    standard: `Dear Henry,\n\nFollowing the recent strength in US growth equities, your portfolio risk score has increased to 69, above your agreed target level of 60.\n\nTo bring the portfolio back in line with your long-term strategy and reduce concentration risk, we recommend a disciplined rebalance as outlined below. After these changes we expect your risk score to be around ${c.riskR}.${cut ? "\n\nWe propose to carry this out in two tranches, a week apart, to reduce the effect of short-term market moves." : ""}\n\nThis recommendation reflects your agreed risk profile (60), long-term growth objective, and assessed capacity for loss, as set out in your Investment Policy Statement dated 12 January 2026.\n\nPlease review the proposed actions below. Upon your confirmation, we will proceed with implementation.\n\nBest regards,\nJohn Turner\nHead of Advice\nHeritage Holdings`,
    short: `Dear Henry,\n\nUS growth stocks have done well, which has pushed your portfolio's risk score to 69 — above your target of 60. We recommend selling ${fm(c.sells)} of equities and reinvesting in bonds and sterling assets, bringing risk back to about ${c.riskR}.\n\nPlease review and let us know if you're happy to proceed.\n\nBest regards,\nJohn Turner`,
    plain: `Dear Henry,\n\nIn short: your portfolio has become riskier than you asked for, because US technology shares have grown faster than everything else. Nothing is wrong — but it now carries more risk than the level we agreed (60).\n\nWe suggest selling part of those shares (${fm(c.sells)}) and putting the money into bonds and other assets in pounds. This should bring your risk back to about ${c.riskR}.\n\nEstimated costs: fees of about ${fm(c.fees)} and capital gains tax of about ${fm(c.tax)}.\n\nYou can approve, ask to talk it through, or decline below.\n\nBest regards,\nJohn Turner\nHead of Advice, Heritage Holdings`,
  };
  return base[tone] || base.standard;
}
function reviewModal() {
  const c = calc(), cs = checks(c), need = cs.filter((x) => x.st === "approve"), blocked = cs.filter((x) => x.st === "block");
  const sig = sigOf(cs), signed = S.signoff && S.signoff.sig === sig && S.signoff.state === "granted", pending = S.signoff && S.signoff.state === "pending";
  if (S.letter == null) S.letter = letterText(S.tone);
  const trades = allHoldings().filter((h) => S.trades[h.id] && !h.cash);
  const ready = !blocked.length && (!need.length || signed) && S.rationale.trim();
  const m = document.createElement("div"); m.id = "modal"; m.className = "overlay";
  m.innerHTML = `<div class="modal" role="dialog" aria-label="Review the advice"><button class="close" data-act="close-modal" aria-label="Close">${I("x")}</button><h2>Review the advice</h2>
    ${blocked.length ? `<div class="signoff block"><span class="t-red">${I("xbox")}</span><div><b>Blocked by compliance</b><p>${blocked.map((x) => esc(x.name + ": " + x.msg)).join("<br>")}</p></div></div>` : ""}
    ${need.length ? `<div class="signoff ${signed ? "ok" : "need"}"><span class="${signed ? "t-green" : "t-amber"}">${I(signed ? "okc" : "warn")}</span><div style="flex:1"><b>${signed ? "Senior sign-off granted" : `${need.length} check${need.length > 1 ? "s" : ""} require${need.length > 1 ? "" : "s"} senior sign-off`}</b><p>${need.map((x) => esc(x.name + ": " + x.msg)).join("<br>")}${signed ? `<br>Approved by Priya Shah, Head of Compliance · ${clockStr(S.signoff.t)}` : ""}</p>
      ${signed ? "" : `<button class="btn sm" style="margin-top:10px" data-act="signoff" ${pending ? "disabled" : ""}>${pending ? '<span class="spin dk"></span> Waiting for Priya Shah…' : "Request sign-off from Priya Shah (Compliance)"}</button>`}</div></div>` : ""}
    <div class="signoff ${S.rationale.trim() ? "ok" : "need"}"><span class="${S.rationale.trim() ? "t-green" : "t-amber"}">${I(S.rationale.trim() ? "okc" : "warn")}</span><div style="flex:1"><b>${S.rationale.trim() ? "Advisor rationale recorded" : "Advisor rationale missing"}</b><p>${S.rationale.trim() ? esc(S.rationale.slice(0, 140)) + (S.rationale.length > 140 ? "…" : "") : "Required for the suitability record before the report can be sent."}</p>${S.rationale.trim() ? "" : '<button class="btn sm" style="margin-top:10px" data-act="rationale">Add rationale</button>'}</div></div>
    <div class="mbox"><div class="hd"><b>Message to client</b><div style="position:relative"><button class="btn sm" data-act="enhance">${I("spark", "sm")} AI enhancement ${I("chevd", "sm")}</button></div></div><textarea class="letter" id="letter">${esc(S.letter)}</textarea>
      <p class="t-muted" style="font-size:12px;margin:8px 0 0">AI-drafted from the proposal. Edit freely — the sent version is stored in the audit trail.</p></div>
    <div class="mbox"><div class="hd"><b>Proposed actions</b><span class="count">${trades.length} trades</span></div><table class="t"><tbody>${trades.map((h) => `<tr><td style="padding:9px 6px">${h.name}</td><td style="padding:9px 6px">${h.inst}</td><td style="padding:9px 6px">${h.wrap}</td><td class="r num" style="padding:9px 6px;white-space:nowrap"><span class="${S.trades[h.id] < 0 ? "act-sell" : "act-buy"}">${S.trades[h.id] < 0 ? "Sell" : "Buy"}</span> ${fmF(Math.abs(S.trades[h.id]))}</td></tr>`).join("")}</tbody></table></div>
    <div class="mfoot"><span class="t-muted" style="font-size:12.5px">Client receives a mobile suitability report with stress tests and Approve / Discuss / Decline.</span><div style="display:flex;gap:8px"><button class="btn" data-act="close-modal">Back to edit</button><button class="btn pri" data-act="send" ${ready ? "" : "disabled"}>${I("mail", "sm")} Send to client</button></div></div></div>`;
  closeModal(); document.body.appendChild(m);
}
function closeModal() { $("#modal")?.remove(); }

/* ================================================================ 7 · client view */
function clientView() {
  const phone = (inner) => `<div class="device"><div class="island"></div><div class="screen"><div class="sbar"><span>9:41</span><span style="font-size:12px">●●● ▮</span></div><div class="capp" id="capp">${inner}</div></div></div>`;
  const note = `<div class="cnote"><div class="eyebrow">Step 7 · Client approval</div><h2>What Henry sees on his phone</h2><p>The suitability report is generated from the same data as the advisor's tool, so nothing is re-keyed. Henry can approve, ask to discuss, or decline — each choice is logged.</p>
    <p class="t-muted" style="font-size:13px">${S.sent ? (S.client === "approved" ? "Approved. Switch to Operations to follow the trades." : "Scroll the report, then decide.") : "Nothing has been sent yet."}</p>
    <button class="btn" data-role-go="advisor">← Back to advisor view</button></div>`;
  if (!S.sent) return `<div class="client-stage">${note}${phone(`<div class="chead"><div class="brand"><i></i>HERITAGE HOLDINGS</div><h1>Good morning, Henry</h1></div><div class="cempty">${I("mail").replace('class="i "', 'class="i" style="width:40px;height:40px;color:#98a2aa"')}<h3>No proposals to review</h3><p>When your advisor sends a recommendation, it will appear here.</p><button class="btn pri" style="margin-top:14px" data-role-go="advisor">Create one as the advisor</button></div>`)}</div>`;
  const c = calc(), trades = allHoldings().filter((h) => S.trades[h.id] && !h.cash);
  const s = SCEN.Market.find((x) => x[0] === "gfc"), cur = project(calc({}), s), aft = project(c, s);
  const gauge = (v, lbl, col) => { const f = v / 100, a = Math.PI * (1 - f), R = 44; return `<div class="gauge"><svg viewBox="0 0 110 62"><path d="M11 55a44 44 0 0 1 88 0" fill="none" stroke="#e2e5e8" stroke-width="7" stroke-linecap="round"/><path d="M11 55A44 44 0 0 1 ${(55 + R * Math.cos(a)).toFixed(1)} ${(55 - R * Math.sin(a)).toFixed(1)}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round"/></svg><b style="color:${col}">${v}</b><span>${lbl}</span></div>`; };
  let decide = "";
  if (S.client === "approved") decide = `<div class="cdone"><div class="ok">${I("check")}</div><h3>Thank you, Henry</h3><p>You approved this rebalance. Heritage Holdings will place the trades in the next execution window.</p><p class="t-muted" style="font-size:13px">Reference HC-2026-0226 · ${clockStr(S.audit.find((e) => e.kind === "client")?.t || S.clock)}</p></div>`;
  else if (S.client === "declined") decide = `<div class="cdone"><h3>Proposal declined</h3><p>John has been notified and will be in touch.</p></div>`;
  else if (S.client === "discuss") decide = `<div class="cdone"><h3>Request sent</h3><p>John will call you to talk it through.</p><button class="btn pri" style="margin-top:12px" data-act="c-approve">Approve now instead</button></div>`;
  else decide = `<div class="decide"><button class="btn pri" data-act="c-approve">Approve</button><div class="row"><button class="btn" data-act="c-discuss">Discuss</button><button class="btn" data-act="c-decline">Decline</button></div></div>`;
  const body = `<div class="chead"><div class="brand"><i></i>HERITAGE HOLDINGS</div><h1>Suitability Report – Portfolio Rebalance (+9 pts above target)</h1><div class="d">26 Feb 2026 · from John Turner</div></div>
    <div class="ccard"><h3>Portfolio rebalance proposal</h3><p>${esc(S.letter || letterText(S.tone))}</p></div>
    <div class="ccard"><h3>Proposed actions</h3>${trades.map((h) => `<div class="crow"><span>${h.name}</span><span class="r"><span class="${S.trades[h.id] < 0 ? "act-sell" : "act-buy"}">${S.trades[h.id] < 0 ? "Sell" : "Buy"}</span> ${fmF(Math.abs(S.trades[h.id]))}<small>${h.inst} ${h.wrap}</small></span></div>`).join("")}</div>
    <div class="ccard"><h3>Execution summary</h3><div class="crow"><span>Portfolio turnover</span><span>${pc((c.sells / TOTAL) * 100, 1)}</span></div><div class="crow"><span>Rebalance size</span><span class="r">${fm(c.sells + c.buys)}<small>Net rotation</small></span></div><div class="crow"><span>Net cash impact</span><span>${fm(c.net)}</span></div><div class="crow"><span>Estimated fees</span><span class="r">${fm(c.fees)}<small>(0.07% of traded value)</small></span></div><div class="crow"><span>Estimated tax</span><span>${fm(c.tax)}</span></div></div>
    <div class="ccard"><h3>Expected impact</h3><p style="font-size:13px;color:var(--ink-2)">Following implementation, portfolio risk is expected to reduce from 69 to ${c.riskR}, with equity concentration lowered and USD exposure closer to target.</p>
      <div class="cg">${gauge(69, "Current", "var(--amber)")}${gauge(c.riskR, "After action", "var(--green)")}${gauge(60, "Target", "var(--pri)")}</div>
      <h4 style="margin:14px 0 8px">Asset allocation</h4>${allocBars([["Current", c.clsNow], ["After action", c.cls], ["Target", TARGET]], CLASSES)}
      <div class="legend">${CLASSES.map((g, i) => `<div><span><i class="sw" style="background:${COLORS[i]}"></i>${g}</span><span class="num">${c.clsNow[g].toFixed(0)}%→${c.cls[g].toFixed(0)}% | ${TARGET[g]}%</span></div>`).join("")}</div></div>
    <div class="ccard"><h3>If markets fall sharply</h3><p style="font-size:13px;color:var(--ink-2)">A 2008-style crash (global equities −50% at age 68):</p><div class="scen-mini"><div><span>Wealth at 100 — today</span><b>${fm(cur.term, 0)}</b></div><div><span>Wealth at 100 — after rebalance</span><b class="t-green">${fm(aft.term, 0)}</b></div><div><span>Worst fall</span><b>${(cur.dd * 100).toFixed(0)}% → ${(aft.dd * 100).toFixed(0)}%</b></div></div></div>
    <p style="font-size:11.5px;color:var(--muted);padding:14px 18px 0;margin:0">Capital at risk. Projections are illustrative and not guaranteed. Fictional client data.</p>
    ${decide}`;
  return `<div class="client-stage">${note}${phone(body)}</div>`;
}
function clientSheet(kind) {
  const m = document.createElement("div"); m.id = "modal"; m.className = "overlay";
  const t = { approve: ["Approve this rebalance?", "By approving, you authorise Heritage Holdings to place the trades listed in this report.", "I have read the suitability report and understand that the value of investments can fall as well as rise.", "Approve"], discuss: ["Talk it through with John", "Tell John what you'd like to discuss. He'll call you back.", "", "Send request"], decline: ["Decline this proposal?", "No trades will be placed. You can tell John why (optional).", "", "Decline"] }[kind];
  m.innerHTML = `<div class="modal" style="width:400px"><button class="close" data-act="close-modal" aria-label="Close">${I("x")}</button><h2>${t[0]}</h2><p class="t-muted" style="margin:-6px 0 14px">${t[1]}</p>
    ${t[2] ? `<label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer;margin-bottom:16px"><span class="cb" id="ack" data-act="ack"></span><span style="font-size:13.5px">${t[2]}</span></label>` : `<textarea class="notes" id="cnote" placeholder="${kind === "discuss" ? "e.g. I'd like to keep more in US shares because…" : "Reason (optional)"}"></textarea>`}
    <div class="mfoot" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="close-modal">Cancel</button><button class="btn pri" data-act="c-confirm" data-kind="${kind}" ${kind === "approve" ? "disabled" : ""}>${t[3]}</button></div></div>`;
  closeModal(); document.body.appendChild(m);
}

/* ================================================================ 8 · operations */
const STAGES = [["pend", "Pending approval", "Awaiting the client's approval of the suitability report."], ["await", "Awaiting scheduling", "Client approved; trade needs an execution window."], ["sched", "Scheduled", "Execution window set."], ["due", "Due for execution", "Window has opened; ready to submit to broker."], ["sub", "Order submitted", "Sent to broker; awaiting fills."]];
function seedOps() {
  const r = rnd(99), counts = { pend: 63, await: 121, sched: 154, due: 68, sub: 47 }, out = [];
  const inst = [["Vanguard FTSE 100 UCITS ETF", "VUKG | IE00BKX55T58"], ["iShares Core MSCI World UCITS ETF", "IWDA | IE00B4L5Y983"], ["L&G Global Technology Index Trust", "GB00B0CNH163"], ["iShares UK Property UCITS ETF", "IUKP | IE00B1TXLS18"], ["Nvidia Corp", "NVDA | US67066G1040"], ["iShares Core UK Gilts UCITS ETF", "IGLT | IE00B1FZS244"], ["BlackRock Multi-Asset Income", "GB00B7FT1K75"], ["Vanguard S&P 500 UCITS ETF", "VUAG | IE00BFMXXD54"]];
  const cl = BOOK.slice(18, 80);
  let n = 1;
  for (const [st, k] of Object.entries(counts)) for (let i = 0; i < k; i++) {
    const c = cl[Math.floor(r() * cl.length)], it = inst[Math.floor(r() * inst.length)], d = 20 + Math.floor(r() * 8);
    out.push({ id: `${c.name.split(" ").map((w) => w[0]).join("")}-${String(n++).padStart(4, "0")}`, client: c.name, inst: it[0], isin: it[1], act: r() > 0.5 ? "Buy" : "Sell", units: 500 + Math.floor(r() * 30000), amt: Math.round(50 + r() * 3000) * 1e3, wrap: ["GIA", "ISA", "SIPP"][Math.floor(r() * 3)], appr: `${d}/02/2026`, exec: `0${1 + Math.floor(r() * 6)}/03/2026`, st });
  }
  return out;
}
function henryTrades(st) {
  return allHoldings().filter((h) => S.trades[h.id] && !h.cash).map((h, i) => ({ id: `HC-${String(i + 1).padStart(4, "0")}`, client: "Henry Clarke", inst: h.name, isin: h.isin, act: S.trades[h.id] < 0 ? "Sell" : "Buy", units: Math.round(Math.abs(S.trades[h.id]) / (40 + i * 13)), amt: Math.abs(S.trades[h.id]), wrap: h.wrap, appr: "26/02/2026", exec: S.counter?.stance === "Phase the rebalance" ? (i % 2 ? "09/03/2026" : "02/03/2026") : "02/03/2026", st, henry: true }));
}
function opsView() {
  if (!S.ops) S.ops = seedOps();
  const all = S.ops, tab = S.opsTab, q = S.opsQ.toLowerCase();
  const inProg = all.filter((t) => STAGES.some((s) => s[0] === t.st));
  let list = all.filter((t) => t.st === tab).filter((t) => !q || (t.client + t.inst + t.isin + t.id).toLowerCase().includes(q));
  list.sort((a, b) => (b.henry ? 1 : 0) - (a.henry ? 1 : 0));
  const per = 10, pages = Math.max(1, Math.ceil(list.length / per)); if (S.opsPage > pages) S.opsPage = pages;
  const rows = list.slice((S.opsPage - 1) * per, S.opsPage * per);
  const sel = S.opsSel.filter((id) => list.some((t) => t.id === id));
  const next = { await: ["Schedule", "sched"], sched: ["Release for execution", "due"], due: ["Submit order to broker", "sub"], sub: ["Confirm fills", "filled"] }[tab];
  const henryHere = list.filter((t) => t.henry).length;
  const hintTxt = !S.sent ? "No trades from Henry yet — they arrive here when his proposal is sent and approved." : S.client !== "approved" ? "Henry's trades are <b>pending client approval</b>. They can't be scheduled until he approves." : S.done ? "All of Henry's trades are filled. The governance loop is closed: detection → decision → approval → execution, all on one audit trail." : henryHere ? `Select Henry's ${henryHere} trades (highlighted) and <b>${next ? next[0].toLowerCase() : "advance"}</b> them. Operators work by queue, not by client.` : "Henry's trades have moved on — follow them to the next stage in the pipeline above.";
  return `${hint("ops-" + (S.done ? "d" : tab), "Step 8 · Fulfilment", hintTxt)}
  <div class="ph"><h1>Trading operations</h1><span class="asof">Data as of 5 hours ago</span></div>
  <div class="toolbar" style="margin-top:0"><div class="seg boxed"><button class="${tab !== "filled" ? "on" : ""}" data-ostage="${tab === "filled" ? "await" : tab}">In progress</button><button class="${tab === "filled" ? "on" : ""}" data-ostab="post">Post-trade (${all.filter((t) => t.st === "filled").length})</button><button data-act="soon">Settled</button><button data-act="soon">Archived</button></div></div>
  <div class="card pipe mb">${STAGES.map(([k, l, tip]) => { const n = inProg.filter((t) => t.st === k).length, hn = inProg.filter((t) => t.st === k && t.henry).length; return `<button class="${tab === k ? "on" : ""}" data-ostage="${k}"><div class="l">${l} ${info(tip)}</div><div class="v num">${n}${hn ? `<span class="new">+${hn} Henry</span>` : ""}</div></button>`; }).join("")}</div>
  <div class="card pad"><div class="toolbar" style="margin:0 0 8px"><h3 style="margin:0">${tab === "filled" ? "Post-trade" : "Trades"} <small>${list.length} trades</small></h3><span class="sp"></span><label class="search" style="min-width:360px">${I("search", "sm")}<input id="oq" placeholder="Search by client name, instrument name and ISIN…" value="${esc(S.opsQ)}"></label><button class="btn" data-act="soon">${I("filter", "sm")} Filters</button></div>
    ${sel.length && next ? `<div class="bulk"><b style="font-weight:500">${sel.length} selected</b><span class="sp" style="flex:1"></span><button class="btn sm" data-act="ops-clear">Clear</button><button class="btn sm pri" data-act="ops-next">${next[0]}</button></div>` : ""}
    ${tab === "pend" && henryHere ? `<div class="bulk" style="background:var(--amber-soft);border-color:#ecd2a3">${I("lock", "sm")} Henry Clarke's ${henryHere} trades are locked until the client approves the suitability report.</div>` : ""}
    <div class="tbl-wrap"><table class="t"><thead><tr><th style="width:40px">${next ? `<span class="cb ${sel.length && sel.length === rows.length ? "on" : sel.length ? "mid" : ""}" data-act="ops-all"></span>` : ""}</th><th>Trade ID</th><th>Client</th><th>Instrument</th><th>Action</th><th class="r">No of units</th><th class="r">Amount</th><th>Tax wrapper</th><th>Approval date</th><th>Requested execution</th></tr></thead>
    <tbody>${rows.map((t) => `<tr class="${t.henry ? "hl" : ""} ${next ? "click" : ""}" data-otr="${t.id}"><td>${next ? `<span class="cb ${sel.includes(t.id) ? "on" : ""}"></span>` : ""}</td><td><span class="trunc" style="max-width:80px">${t.id}</span></td><td><span class="trunc">${t.client}</span></td><td class="two">${t.inst}<br><span>${t.isin}</span></td><td class="${t.act === "Sell" ? "act-sell" : "act-buy"}">${t.act}</td><td class="r num">${t.units.toLocaleString("en-GB")}</td><td class="r num">${fmF(t.amt)}</td><td>${t.wrap}</td><td class="two">${t.appr}<br><span>${t.henry ? "today" : "2d ago"}</span></td><td class="two">${t.exec}<br><span>In ${t.henry ? 4 : 2}d</span></td></tr>`).join("") || '<tr><td colspan="10" class="empty">No trades in this stage.</td></tr>'}</tbody></table></div>
    ${pager(S.opsPage, pages, "opage", 10)}</div>`;
}

/* ================================================================ toast */
let tt;
function toast(html, ms = 3600) { const t = $("#toast"); t.innerHTML = html; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), ms); }

/* ================================================================ navigation */
function go(view) { closePop(); closeModal(); closeDrawer(); S.role = "advisor"; S.view = view; S._focus = view === "advice" ? 3 : 0; if (view === "portfolio") reach(2); render(); window.scrollTo(0, 0); }
function setRole(r) { closePop(); closeModal(); closeDrawer(); S.role = r; if (r === "client" && S.sent) reach(7); if (r === "ops" && S.client === "approved") reach(8); render(); window.scrollTo(0, 0); }
function jumpStep(n) {
  if (n === 1) return go("dash");
  if (n === 2) return go("portfolio");
  if (n >= 3 && n <= 6) {
    if (!S.trades) { go("portfolio"); toast("Generate the rebalance proposal first — it's the AI suggestion card."); return; }
    S.role = "advisor"; S.view = "advice"; S._focus = n; reach(n); render();
    const tgt = { 3: null, 4: "#compliance", 5: null, 6: "#stress" }[n];
    if (tgt) $(tgt)?.scrollIntoView({ behavior: "smooth", block: "start" }); else window.scrollTo(0, 0);
    if (n === 5 && !S.sent) openReview();
    return;
  }
  if (n === 7) return setRole("client");
  if (n === 8) return setRole("ops");
}
function openReview() {
  const cs = checks();
  if (cs.some((x) => x.st === "block")) { toast("Resolve the blocked compliance check before finalising."); $("#compliance")?.scrollIntoView({ behavior: "smooth" }); return; }
  S._focus = 5; reach(5); renderChrome(); reviewModal();
}

/* ================================================================ events */
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-act],[data-go],[data-step],[data-role],[data-role-go],[data-client],[data-menu],[data-sort],[data-model],[data-dtab],[data-kpi],[data-dpage],[data-opage],[data-trade],[data-clear],[data-pop],[data-chip],[data-ctab],[data-scen],[data-stab],[data-chart],[data-asort],[data-cv],[data-ostage],[data-ostab],[data-otr],[data-menu-act],[data-regen],[data-enh],[data-add]");
  if (pop && !e.target.closest(".popover") && !(t && (t.dataset.trade || t.dataset.menu || ["regen", "newasset", "enhance"].includes(t.dataset.act)))) closePop();
  if (!t) return;
  const d = t.dataset;
  if (t.tagName === "A" || d.go) e.preventDefault();
  if (d.step) return jumpStep(+d.step);
  if (d.role) return setRole(d.role);
  if (d.roleGo) return setRole(d.roleGo);
  if (d.go) { if (d.go === "ops") return setRole("ops"); return go(d.go); }
  if (d.menu) {
    e.stopPropagation(); const c = BOOK.find((x) => x.id === d.menu), sn = S.snoozed.includes(c.id);
    const p = popAt(t, `<div style="margin:-12px"><div class="menu" style="position:static;box-shadow:none;border:0"><button data-menu-act="open" data-id="${c.id}">${I("eye", "sm")} Open portfolio</button><button data-menu-act="snooze" data-id="${c.id}">${I("audit", "sm")} ${sn ? "Unsnooze" : "Snooze for 7 days"}</button><button data-menu-act="soon">${I("mail", "sm")} Message client</button></div></div>`, 220);
    return;
  }
  if (d.menuAct) {
    closePop();
    if (d.menuAct === "open") return openClient(d.id);
    if (d.menuAct === "snooze") { const c = BOOK.find((x) => x.id === d.id); if (S.snoozed.includes(d.id)) S.snoozed = S.snoozed.filter((x) => x !== d.id); else { S.snoozed.push(d.id); log(ACTORS.advisor, 1, `Snoozed ${c.name} for 7 days`); } render(true); toast(S.snoozed.includes(d.id) ? `${c.name} snoozed for 7 days. Find it under Snoozed.` : `${c.name} is back in the list.`); return; }
    return toast("Not part of this prototype.");
  }
  if (d.client) { e.stopPropagation(); return openClient(d.client); }
  if (d.sort) { const [k, dir] = S.dash.sort; S.dash.sort = [d.sort, k === d.sort ? -dir : -1]; return render(true); }
  if (d.model) { S.dash.model = d.model; S.dash.page = 1; return render(true); }
  if (d.dtab) { S.dash.tab = d.dtab; S.dash.page = 1; return render(true); }
  if (d.kpi) { S.dash.kpi = S.dash.kpi === d.kpi ? "" : d.kpi; S.dash.page = 1; if (S.dash.kpi === "within" && S.dash.tab === "Action required") S.dash.tab = "All"; return render(true); }
  if (d.dpage) { S.dash.page = +d.dpage; return render(true); }
  if (d.opage) { S.opsPage = +d.opage; return render(true); }
  if (d.asort) { const [k, dir] = S.assetsSort; S.assetsSort = [d.asort, k === d.asort ? -dir : -1]; return render(true); }
  if (d.chart) { S.chart[d.chart] = !S.chart[d.chart]; return render(true); }
  if (d.ctab) { S.compTab = S.compTab === d.ctab ? "" : d.ctab; return render(true); }
  if (d.stab) { S.stressTab = d.stab; if (!SCEN[d.stab].some((x) => x[0] === S.scenario)) S.scenario = SCEN[d.stab][0][0]; S._focus = 6; reach(6); return render(true); }
  if (d.scen) { S.scenario = d.scen; S._focus = 6; reach(6); return render(true); }
  if (d.trade) { e.stopPropagation(); return tradePop(t, d.trade, d.dir); }
  if (d.clear) { const h = allHoldings().find((x) => x.id === d.clear); return applyTrade(d.clear, 0, `Removed trade on ${h.name.replace(/ \(.*/, "")}`); }
  if (d.chip) { const i = $("#pamt"); i.value = d.chip; i.dispatchEvent(new Event("input")); return; }
  if (d.pop) {
    if (d.pop === "cancel") return closePop();
    const v = parseFloat($("#pamt").value) * 1e6 || 0, h = allHoldings().find((x) => x.id === d.id);
    if (d.pop === "apply") { const max = d.dir === "sell" ? h.v : 20e6; if (v > max) { $("#perr").textContent = `Exceeds ${d.dir === "sell" ? "current holding" : "single-order limit"} (${fm(max)})`; return; } closePop(); return applyTrade(d.id, d.dir === "sell" ? -v : v); }
    if (d.pop === "switch") {
      if (!v || v > h.v) { $("#perr").textContent = v ? `Exceeds current holding (${fm(h.v)})` : "Enter an amount"; return; }
      const into = $("#pinto").value, ih = allHoldings().find((x) => x.id === into); closePop();
      S.trades[into] = (S.trades[into] || 0) + v;
      return applyTrade(d.id, (S.trades[d.id] || 0) - v, `Switched ${fm(v)} from ${h.name.replace(/ \(.*/, "")} into ${ih.name.replace(/ \(.*/, "")}`);
    }
  }
  if (d.regen) {
    closePop(); log(ACTORS.advisor, 3, `Requested regenerated advice: ${PROPOSALS[d.regen].label}`); S.extra = []; S.counter = null; return startGen(d.regen);
  }
  if (d.add) { closePop(); S.extra.push(d.add); const h = NEW_ASSETS.find((x) => x.id === d.add); log(ACTORS.advisor, 3, `Added new asset to proposal: ${h.name}`); render(true); const btn = $(`[data-trade="${d.add}"][data-dir="buy"]`); if (btn) { btn.scrollIntoView({ block: "center" }); setTimeout(() => tradePop(btn, d.add, "buy"), 250); } return; }
  if (d.enh) { closePop(); S.tone = d.enh; S.letter = letterText(d.enh); log(ACTORS.ai, 5, `Rewrote client message: ${{ standard: "standard", short: "shorter", plain: "plain English" }[d.enh]}`, "ai"); $("#letter").value = S.letter; toast("Message rewritten. Review before sending."); save(); return; }
  if (d.cv) { $$(".cv-opt").forEach((b) => b.classList.toggle("on", b === t)); t.closest(".db").dataset.stance = d.cv; return; }
  if (d.ostage) { S.opsTab = d.ostage; S.opsPage = 1; S.opsSel = []; return render(true); }
  if (d.ostab) { S.opsTab = "filled"; S.opsPage = 1; S.opsSel = []; return render(true); }
  if (d.otr) { if (!["await", "sched", "due", "sub"].includes(S.opsTab)) return; S.opsSel = S.opsSel.includes(d.otr) ? S.opsSel.filter((x) => x !== d.otr) : S.opsSel.concat(d.otr); return render(true); }

  switch (d.act) {
    case "soon": return toast("Not part of this prototype — the walkthrough covers the rebalancing workflow.");
    case "hint": S.hints[d.id] = 1; return render(true);
    case "audit": return auditDrawer();
    case "export": return toast("Exported audit trail (simulated).");
    case "close-drawer": return closeDrawer();
    case "close-modal": closeModal(); if (S.role === "advisor") { S._focus = 3; renderChrome(); } return;
    case "generate": return startGen("standard");
    case "open-advice": return go("advice");
    case "regen": e.stopPropagation(); popAt(t, `<h4>Regenerate advice</h4><p class="sub">Replaces the current proposal. Your edits are kept in the audit trail.</p>${Object.entries(PROPOSALS).map(([k, p]) => `<button class="cv-opt ${S.proposal === k ? "on" : ""}" data-regen="${k}"><b>${p.label.split(" · ")[1].replace(/^./, (m) => m.toUpperCase())}</b><span>${k === "tax" ? "Prefers ISA disposals to keep CGT below the sign-off threshold" : "Trims the largest contributors to drift first"}</span></button>`).join("")}`); return;
    case "newasset": e.stopPropagation(); popAt(t, `<h4>Add an asset</h4><p class="sub">Search the approved universe.</p>${NEW_ASSETS.filter((a) => !S.extra.includes(a.id)).map((a) => `<button class="cv-opt" data-add="${a.id}"><b>${a.name}</b><span>${a.cls} · ${a.ccy} · ${a.isin}</span></button>`).join("") || '<p class="t-muted">All sample assets added.</p>'}`); return;
    case "enhance": e.stopPropagation(); S.letter = $("#letter").value; popAt(t, `<div style="margin:-12px"><div class="menu" style="position:static;box-shadow:none;border:0"><button data-enh="standard">${I("spark", "sm")} Standard</button><button data-enh="short">${I("spark", "sm")} Make it shorter</button><button data-enh="plain">${I("spark", "sm")} Plain English</button></div></div>`, 220); return;
    case "savedraft": log(ACTORS.advisor, 3, "Saved draft"); render(true); return toast("Draft saved.");
    case "counter": return counterDrawer();
    case "cv-save": { const st = $(".db").dataset.stance || S.counter?.stance, tx = $("#cvtext").value.trim(); if (!st) return toast("Choose a stance first."); S.counter = { stance: st, text: tx }; log(ACTORS.advisor, 5, `Counter view recorded — ${st}${tx ? `: “${tx}”` : ""}`); closeDrawer(); S.letter = null; render(true); return toast("Counter view saved alongside the AI proposal."); }
    case "cv-clear": S.counter = null; log(ACTORS.advisor, 5, "Counter view removed"); closeDrawer(); return render(true);
    case "rationale": closeModal(); return rationaleDrawer();
    case "ra-draft": { const c = calc(); $("#ratext").value = `Henry's risk score has been ${Math.round(BASE_RISK)} vs his IPS target of 60 for three weeks, driven by US growth equities. ${PROPOSALS[S.proposal].label.includes("tax") ? "I chose the tax-aware version to keep CGT below £100k by selling within his ISA first. " : ""}Selling ${fm(c.sells)} of equities and buying fixed income and sterling assets brings risk to ${c.riskR}, within tolerance, at an estimated cost of ${fm(c.fees + c.tax)} (fees + tax). This is consistent with his Moderate Growth profile and capacity for loss.${S.counter ? ` Counter view: ${S.counter.stance}.` : ""}`; return; }
    case "ra-save": { const v = $("#ratext").value.trim(); if (!v) return toast("Write a rationale, or draft one from the proposal."); S.rationale = v; log(ACTORS.advisor, 5, "Recorded advisor rationale for suitability"); closeDrawer(); render(true); toast("Rationale saved."); if (S.view === "advice") setTimeout(openReview, 300); return; }
    case "review": return openReview();
    case "signoff": {
      const sig = sigOf(checks()); S.signoff = { state: "pending", sig }; log(ACTORS.advisor, 5, "Requested senior sign-off from Priya Shah"); S.letter = $("#letter").value; reviewModal();
      setTimeout(() => { if (!S.signoff || S.signoff.sig !== sig) return; S.signoff = { state: "granted", sig, t: S.clock + 4 * 60e3 }; log(ACTORS.priya, 5, `Sign-off granted: ${checks().filter((x) => x.st === "approve").map((x) => x.name).join(", ")}`, "comp"); save(); if ($("#modal")) { S.letter = $("#letter").value; reviewModal(); } toast("Priya Shah approved the sign-off."); }, 1800);
      return;
    }
    case "send": {
      S.letter = $("#letter").value; S.sent = true; S.client = ""; closeModal();
      log(ACTORS.advisor, 5, "Finalised proposal and sent suitability report to client");
      if (!S.ops) S.ops = seedOps(); S.ops = S.ops.filter((x) => !x.henry).concat(henryTrades("pend"));
      log(ACTORS.ops.replace("Marcus Lee · ", "System · "), 8, `${henryTrades("pend").length} trade orders created — pending client approval`, "ops");
      S._focus = 6; reach(7); render(); window.scrollTo(0, 0);
      return toast(`Sent to Henry. <button data-role-go="client">View as client →</button>`, 6000);
    }
    case "revise": S.sent = false; S.client = ""; S.signoff = null; S.ops = (S.ops || []).filter((x) => !x.henry); log(ACTORS.advisor, 3, "Reopened proposal for revision"); return render(true);
    case "c-approve": return clientSheet("approve");
    case "c-discuss": return clientSheet("discuss");
    case "c-decline": return clientSheet("decline");
    case "ack": t.classList.toggle("on"); $('[data-act="c-confirm"]').disabled = !t.classList.contains("on"); return;
    case "c-confirm": {
      const k = d.kind, note = $("#cnote")?.value.trim() || "";
      closeModal();
      if (k === "approve") { S.client = "approved"; log(ACTORS.client, 7, "Approved the rebalance in the mobile suitability report", "client"); S.ops.forEach((x) => { if (x.henry) x.st = "await"; }); log("System", 8, "Henry Clarke's trades released to Awaiting scheduling", "ops"); reach(8); S.opsTab = "await"; S.opsSel = []; render(); return toast(`Approved. <button data-role-go="ops">Open trading operations →</button>`, 6000); }
      S.client = k === "discuss" ? "discuss" : "declined"; log(ACTORS.client, 7, `${k === "discuss" ? "Asked to discuss" : "Declined"}${note ? `: “${note}”` : ""}`, "client");
      if (k === "decline") S.ops = S.ops.filter((x) => !x.henry);
      render(); return toast(k === "discuss" ? "John has been notified." : "Declined. The advisor can revise the proposal.");
    }
    case "ops-all": { const list = S.ops.filter((x) => x.st === S.opsTab); const rows = list.sort((a, b) => (b.henry ? 1 : 0) - (a.henry ? 1 : 0)).slice((S.opsPage - 1) * 10, S.opsPage * 10).map((x) => x.id); S.opsSel = S.opsSel.length ? [] : rows; return render(true); }
    case "ops-clear": S.opsSel = []; return render(true);
    case "ops-next": {
      const nx = { await: ["sched", "Scheduled"], sched: ["due", "Released for execution"], due: ["sub", "Submitted to broker"], sub: ["filled", "Fills confirmed"] }[S.opsTab];
      const moved = S.ops.filter((x) => S.opsSel.includes(x.id) && x.st === S.opsTab);
      moved.forEach((x) => (x.st = nx[0]));
      const hn = moved.filter((x) => x.henry).length;
      log(ACTORS.ops, 8, `${nx[1]}: ${moved.length} trade${moved.length > 1 ? "s" : ""}${hn ? ` (incl. ${hn} for Henry Clarke)` : ""}`, "ops");
      S.opsSel = [];
      const henryAll = S.ops.filter((x) => x.henry);
      if (henryAll.length && henryAll.every((x) => x.st === "filled") && !S.done) { S.done = true; S.opsTab = "filled"; S.opsPage = 1; log("System", 8, `Henry Clarke rebalance complete — risk score ${calc().riskR}, back within band`, "ops"); render(); window.scrollTo(0, 0); return toast(`Rebalance complete. Henry is back within band. <button data-go="dash">See dashboard →</button>`, 7000); }
      if (hn && henryAll.every((x) => x.st === nx[0])) { S.opsTab = nx[0]; S.opsPage = 1; render(); window.scrollTo(0, 0); } else render(true); return toast(`${nx[1]}: ${moved.length} trade${moved.length > 1 ? "s" : ""}.`);
    }
  }
});
function openClient(id) {
  if (id === "henry") { S.hints.dash = 1; return S.sent || S.trades ? go(S.view === "advice" ? "advice" : "portfolio") : go("portfolio"); }
  const c = bookRows().find((x) => x.id === id);
  drawer(c.name, `<div class="kv m"><span>Model</span><span>${c.model}</span></div><div class="kv m"><span>Portfolio size</span><span>£${c.size}m</span></div><div class="kv m"><span>Drift</span><span>+${c.drift} pts</span></div><div class="kv m"><span>Status</span><span>${{ breach: "Mandate breach", out: "Out of range", within: "Within band" }[c.band]}</span></div><div class="kv m"><span>Liquidity</span><span>${c.liq} (${c.liqp}%)</span></div>
    <div class="mbox" style="margin-top:18px"><b style="font-weight:500">Only Henry Clarke's portfolio is fully modelled in this prototype.</b><p class="t-muted" style="font-size:13px;margin:6px 0 0">The walkthrough follows one advisory rebalance end to end, from detection to executed trades.</p></div>`,
  `<button class="btn pri" data-client="henry">Open Henry Clarke →</button>`);
}
document.addEventListener("input", (e) => {
  const id = e.target.id;
  if (id === "dq") { S.dash.q = e.target.value; S.dash.page = 1; const pos = e.target.selectionStart; render(true); const i = $("#dq"); i.focus(); i.setSelectionRange(pos, pos); }
  if (id === "aq") { S.assetsQ = e.target.value; const pos = e.target.selectionStart; render(true); const i = $("#aq"); i.focus(); i.setSelectionRange(pos, pos); }
  if (id === "oq") { S.opsQ = e.target.value; S.opsPage = 1; const pos = e.target.selectionStart; render(true); const i = $("#oq"); i.focus(); i.setSelectionRange(pos, pos); }
  if (id === "notes") { S.notes = e.target.value; save(); }
  if (id === "letter") { S.letter = e.target.value; save(); }
});
document.addEventListener("change", (e) => {
  const d = e.target.dataset;
  if (d.f) { S.dash[d.f] = e.target.value; S.dash.page = 1; render(true); }
  if (d.per === "dpage") { S.dash.per = +e.target.value; S.dash.page = 1; render(true); }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closePop(); closeDrawer(); if ($("#modal")) closeModal(); }
  if (e.key === "Enter" && pop && e.target.id === "pamt") $('[data-pop="apply"],[data-pop="switch"]', pop)?.click();
});
$("#reset").addEventListener("click", () => { localStorage.removeItem(KEY); S = fresh(); closePop(); closeModal(); closeDrawer(); render(); window.scrollTo(0, 0); toast("Walkthrough reset."); });
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (S.view === "portfolio" && S.role === "advisor") mountPerfChart(); }, 150); });

if (S.view === "gen") S.view = S.trades ? "advice" : "portfolio";
render();
})();
