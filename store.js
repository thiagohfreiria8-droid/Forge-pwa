// Persistência local centralizada e utilidades compartilhadas. 
"use strict";
const DEFAULT_TOP_NOTICE = "Bem-vindo ao FORGE. Treine com intenção.";

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    const value = raw ? JSON.parse(raw) : null;
    if (value === null || Array.isArray(value) !== Array.isArray(fallback)) return fallback;
    return value;
  } catch { return fallback; }
}
function writeRaw(key, value) {
  try { localStorage.setItem(key, value); }
  catch { toast("Não foi possível salvar: armazenamento cheio ou bloqueado."); return false; }
  window.dispatchEvent(new Event("forge-local-update"));
  return true;
}
const writeLocal = (key, value) => writeRaw(key, JSON.stringify(value));

function topNotice() {
  try { return (localStorage.getItem("forge.topNotice") || "").trim() || DEFAULT_TOP_NOTICE; }
  catch { return DEFAULT_TOP_NOTICE; }
}

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (v) => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : 0; };

// Datas sempre no fuso do aparelho (AAAA-MM-DD).
const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function weekStart(offset = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - offset * 7);
  return d;
}
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

function stats() {
  const log = readLocal("forge.workoutLog", []);
  const days = new Set(readLocal("forge.completedWorkouts", []));
  const weeks = (n) => Array.from({ length: n }, (_, i) => {
    const s = weekStart(n - 1 - i);
    return Array.from({ length: 7 }, (_, j) => dayKey(addDays(s, j)));
  });
  let streak = 0, d = new Date();
  if (!days.has(dayKey(d))) d = addDays(d, -1); // hoje ainda não quebra a sequência
  while (days.has(dayKey(d))) { streak++; d = addDays(d, -1); }
  const last = log[log.length - 1] || null;
  const records = {};
  log.forEach((w) => (w.records || []).forEach((r) => {
    if (r.weight > (records[r.name] || 0)) records[r.name] = r.weight;
  }));
  return {
    log, days, last, streak, records,
    total: log.length,
    average: log.length ? Math.round(log.reduce((a, w) => a + w.duration, 0) / log.length / 60) : 0,
    volume: weeks(12).map((w) => log.filter((x) => w.includes(x.date)).reduce((a, x) => a + x.volume, 0)),
    frequency: weeks(8).map((w) => w.filter((k) => days.has(k)).length),
    consistency: Math.min(100, Math.round(weeks(4).flat().filter((k) => days.has(k)).length / 16 * 100)),
    // estimativa simples: 100% após 48 h do último treino
    recovery: last ? Math.min(100, Math.round((Date.now() - last.finishedAt) / (48 * 36e5) * 100)) : 0,
  };
}

function todayMacros() {
  const m = readLocal("forge.manualMacros", {});
  const blank = { kcal: "", protein: "", carbs: "", fat: "" };
  return m.date === dayKey() ? { ...blank, ...m } : blank;
}

let toastTimer;
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
const segment = (action, items, current) =>
  `<div class="segment">${items.map(([id, label]) =>
    `<button type="button" data-a="${action}" data-id="${id}" class="${id === current ? "on" : ""}">${label}</button>`).join("")}</div>`;
const heading = (eyebrow, title, extra = "") =>
  `<div class="row"><div><span class="eyebrow">${eyebrow}</span><h2>${title}</h2></div>${extra}</div>`;
