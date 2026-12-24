"use strict";
const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const TABS = [
  ["today", "Today", "M3 11l9-8 9 8M5 10v10h14V10"],
  ["training", "Training", "M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"],
  ["diet", "Diet", "M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-3 3-3 9 0 10v8"],
  ["progress", "Progress", "M4 20V10M10 20V4M16 20v-7M22 20H2"],
];
const FLAME = icon("M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 2-2 1-5 1-8z");

const currentTab = () => {
  const t = location.hash.replace("#/", "");
  if (t === "admin" && ops.unlocked) return "admin";
  return TABS.some(([id]) => id === t) ? t : "today";
};

function todayView() {
  const s = stats(), start = weekStart(), today = dayKey();
  const week = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((label, i) => {
    const d = addDays(start, i), k = dayKey(d);
    return { label, n: d.getDate(), done: s.days.has(k), today: k === today };
  });
  const count = week.filter((d) => d.done).length;
  const weekVolume = s.volume[s.volume.length - 1];
  return `<div class="notice" id="notice">${esc(topNotice())}</div>
    ${readLocal("forge.maintenance", {}).on ? `<div class="notice">Modo manutenção (somente visual).</div>` : ""}
    <div><span class="eyebrow">TRAIN. TRACK. EVOLVE.</span><h1>Sua evolução começa hoje.</h1></div>
    <div class="card">${heading("Semana", `${count} ${count === 1 ? "sessão" : "sessões"}`)}
      <div class="week">${week.map((d) => `<div class="day ${d.done ? "done" : ""} ${d.today ? "today" : ""}">${d.label}<b>${d.n}</b></div>`).join("")}</div></div>
    <div class="grid"><div class="card"><span class="small muted">Sessão média</span><span class="big">${String(s.average).padStart(2, "0")} min</span></div>
      <div class="card"><span class="small muted">Volume na semana</span><span class="big">${weekVolume.toLocaleString("pt-BR")} kg</span></div></div>
    <a class="btn" href="#/training" data-a="go-active">Iniciar treino</a>
    <div class="card">${heading("Último treino", s.last ? esc(s.last.name) : "Nenhum ainda")}
      ${s.last ? `<p class="small muted">${s.last.date.split("-").reverse().join("/")} · ${s.last.exercises} exercícios · ${s.last.volume.toLocaleString("pt-BR")} kg</p>` : ""}</div>
    <div class="card">${heading("Recuperação estimada", `${s.recovery}%`)}<div class="bar"><i style="width:${s.recovery}%"></i></div></div>
    <div class="card">${heading("Nutrição de hoje", "", `<a class="btn sec mini" href="#/diet" data-a="go-history">Ver histórico</a>`)}${macroSummary()}</div>
    <div class="grid"><a class="btn sec" href="#/training" data-a="go-library">Exercícios</a><a class="btn sec" href="#/diet" data-a="go-meal">Registrar refeição</a></div>
    <div class="foundation"><span aria-hidden="true">/</span><button type="button" data-a="foundation">FOUNDATION 01</button></div>`;
}

function chart(values, unit) {
  const max = Math.max(...values, 1);
  return `<div class="chart" role="img" aria-label="Por semana: ${values.join(", ")} ${unit}">${values.map((v) =>
    `<i style="height:${v / max * 100}%" title="${v} ${unit}"></i>`).join("")}</div>`;
}

function progressView() {
  const s = stats(), records = Object.entries(s.records);
  const metric = (l, v) => `<div class="card"><span class="small muted">${l}</span><span class="big">${v}</span></div>`;
  return `<h1>Progress</h1>
    <div class="card soft">${heading("Conta", "Autenticação em breve")}<p class="small muted">Seus dados ficam apenas neste aparelho.</p></div>
    <div class="grid">${metric("Sequência", `${s.streak} d`)}${metric("Sessões", s.total)}</div>
    ${metric("Consistência (4 semanas, meta 4x)", `${s.consistency}%`)}
    <div class="card">${heading("12 semanas", "Volume (kg)")}${chart(s.volume, "kg")}</div>
    <div class="card">${heading("8 semanas", "Frequência")}${chart(s.frequency, "dias")}</div>
    <div class="card">${heading("Recordes pessoais", "Maior carga")}${records.length
      ? records.map(([n, w]) => `<div class="row" style="margin-top:8px"><span>${esc(n)}</span><b>${w} kg</b></div>`).join("")
      : `<p class="muted">Conclua um treino para registrar recordes.</p>`}</div>
    <div class="card">${heading("Marco de evolução", s.total >= 10 ? "10 sessões alcançadas" : `${s.total}/10 sessões`)}
      <div class="bar"><i style="width:${Math.min(100, s.total * 10)}%"></i></div></div>`;
}

const VIEWS = { today: todayView, training: trainingView, diet: dietView, progress: progressView, admin: adminView };

let lastTab;
function render() {
  const tab = currentTab();
  const screen = tab + ({ training: train.sub, diet: diet.sub, admin: ops.sub }[tab] || "");
  document.getElementById("view").classList.toggle("enter", screen !== lastTab); // anima só ao trocar de tela
  lastTab = screen;
  if (tab !== "diet") stopCamera();
  document.getElementById("view").innerHTML = VIEWS[tab]();
  document.querySelectorAll(".nav a").forEach((a) =>
    a.getAttribute("href") === "#/" + tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  attachStream();
  tick();
}

function openModal(html) {
  document.getElementById("modal").innerHTML = `<div class="overlay" role="dialog" aria-modal="true"><div class="card stack">${html}</div></div>`;
}
function closeModal() { document.getElementById("modal").innerHTML = ""; }

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-a]");
  if (!el) return;
  const a = el.dataset.a;
  if (a === "foundation") return foundationClick();
  if (a === "close") return closeModal();
  if (a === "go-active") return void (train.sub = "active");
  if (a === "go-library") return void (train.sub = "library");
  if (a === "go-history") return void (diet.sub = "history");
  if (a === "go-meal") return void (diet.sub = "camera");
  const inModal = !!el.closest("#modal");
  const y = window.scrollY;
  const barBefore = document.querySelector("#view .soft .bar i")?.style.width;
  if (trainingClick(a, el) || dietClick(a, el) || adminClick(a, el)) {
    if (inModal) closeModal();
    render();
    window.scrollTo(0, y);
    animateChange(a, el.dataset, barBefore);
  }
});
// Anima somente o que acabou de mudar (a tela é redesenhada a cada toque).
function animateChange(action, data, barBefore) {
  if (!["set-done", "add", "fav"].includes(action)) return;
  const match = [...document.querySelectorAll(`#view [data-a="${action}"]`)]
    .find((b) => b.dataset.name === data.name && b.dataset.i === data.i && b.dataset.j === data.j);
  match?.classList.add("pop");
  const bar = document.querySelector("#view .soft .bar i");
  if (action === "set-done" && bar && barBefore && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    bar.animate([{ width: barBefore }, { width: bar.style.width }], { duration: 450, easing: "ease-out" });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
  if (e.key === "Enter" && e.target.matches('[role="button"]')) e.target.click();
});
document.addEventListener("input", (e) => {
  if (e.target.id === "notice-input" && ops.unlocked) {
    const v = e.target.value;
    writeRaw("forge.topNotice", v.trim() ? v : DEFAULT_TOP_NOTICE);
  } else trainingInput(e.target);
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.type === "file") dietFile(el);
  if (el.dataset.filter) { train[el.dataset.filter] = el.value; render(); }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target, kind = form.dataset.form;
  if (kind === "login") return login(form);
  if (kind === "macros") {
    if (writeLocal("forge.manualMacros", { ...Object.fromEntries(new FormData(form)), date: dayKey() })) toast("Macros salvos.");
    return render();
  }
  adminSubmit(kind, form);
});

window.addEventListener("hashchange", () => { closeModal(); render(); window.scrollTo(0, 0); });
// Sincroniza o aviso na mesma aba e entre abas.
window.addEventListener("forge-local-update", () => {
  const notice = document.getElementById("notice");
  if (notice) notice.textContent = topNotice();
});
window.addEventListener("storage", () => {
  if (!document.activeElement?.matches("input,select")) render();
});

document.querySelectorAll(".logo").forEach((el) => (el.innerHTML = `${FLAME}<span class="wordmark">FORGE</span>`));
document.querySelectorAll(".nav").forEach((el) => (el.innerHTML = TABS.map(([id, label, d]) =>
  `<a href="#/${id}">${icon(d)}<span>${label}</span></a>`).join("")));
render();
setInterval(tick, 500);
document.documentElement.classList.toggle("forge-css-healing",
  ["rgb(255, 255, 255)", "rgba(0, 0, 0, 0)"].includes(getComputedStyle(document.body).backgroundColor));
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
