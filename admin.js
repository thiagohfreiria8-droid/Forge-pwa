// FORGE OPS. Nenhuma senha existe aqui: a validação acontece no servidor.
"use strict";
const ops = { unlocked: false, sub: "overview", editing: -1, level: "Iniciante" };
const RESET_KEYS = ["completedWorkouts", "selectedExercises", "mealHistory", "manualMacros", "adminExercises",
  "adminRoutines", "topNotice", "cleanStart.v2", "workoutLog", "activeSession", "maintenance"];

let clicks = 0, clickTimer;
function foundationClick() {
  clearTimeout(clickTimer);
  if (++clicks < 3) { clickTimer = setTimeout(() => (clicks = 0), 1400); return; }
  clicks = 0;
  openModal(`<form class="stack" data-form="login"><span class="eyebrow">Acesso restrito</span><h2>FORGE OPS</h2>
    <label>Senha<input type="password" name="password" autocomplete="current-password" required></label>
    <p class="small" id="login-error" role="alert"></p>
    <button class="btn">Entrar</button><button type="button" class="btn sec" data-a="close">Cancelar</button></form>`);
  document.querySelector('#modal input').focus();
}

async function login(form) {
  const button = form.querySelector(".btn"), error = form.querySelector("#login-error");
  button.disabled = true;
  error.textContent = "Verificando…";
  try {
 const res = await fetch('/api/login.js', {
  try {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.warn('Erro do servidor:', data, res.status);
    return;
  }
} catch (e) {
  console.error('Falha ao ler o erro:', e);
}
    const data = await res.json().catch(() => ({}));
    if (!form.isConnected) return; // modal foi cancelado
    if (res.status === 200 && data.ok === true) {
      ops.unlocked = true; // só em memória: recarregar a página bloqueia de novo
      closeModal();
      if (location.hash === "#/admin") render(); // sem hashchange
      else location.hash = "#/admin";
      return;
    }
    error.textContent = res.status === 401 ? "Senha incorreta." : "Serviço de login indisponível.";
  } catch {
    error.textContent = "Sem conexão. O ADM precisa de internet.";
  }
  form.password.value = "";
  button.disabled = false;
}

function opsOverview() {
  return `<div class="grid">${[["Usuários", "128"], ["Buscas de exercícios", "342"], ["Volume da semana", "18,4 t"], ["Base", "Local"]]
    .map(([l, v]) => `<div class="card"><span class="small muted">${l}</span><span class="big">${v}</span></div>`).join("")}</div>
    <span class="tag">MÉTRICAS SIMULADAS</span>
    <span class="small muted">Perfil de demonstração</span>
    ${segment("ops-level", ["Iniciante", "Intermediário", "Avançado"].map((l) => [l, l]), ops.level)}
    <div class="notice">${esc(topNotice())}</div>
    <button class="btn sec" data-a="ops-sub" data-id="settings">Editar configurações</button>`;
}

function opsExercises() {
  const list = readLocal("forge.adminExercises", []), e = list[ops.editing] || {};
  const field = (n, l) => `<label>${l}<input name="${n}" required maxlength="60" value="${esc(e[n])}"></label>`;
  return `<form class="card stack" data-form="exercise"><h3>${list[ops.editing] ? "Editar" : "Novo"} exercício</h3>
    ${field("name", "Nome")}${field("group", "Grupo")}${field("equipment", "Equipamento")}<button class="btn">Salvar</button></form>
    ${list.map((x, i) => `<div class="card row"><div><h3>${esc(x.name)}</h3><span class="small muted">${esc(x.group)} · ${esc(x.equipment)}</span></div>
      <div class="row"><button class="btn sec mini" data-a="ops-edit" data-i="${i}">Editar</button><button class="btn sec mini" data-a="ops-del-ex" data-i="${i}">Remover</button></div></div>`).join("")}`;
}

function opsRoutines() {
  return `<form class="card stack" data-form="routine"><h3>Nova rotina</h3>
    <label>Nome<input name="name" required maxlength="60"></label><label>Foco<input name="focus" required maxlength="60"></label>
    <label>Nível<select name="level"><option>Iniciante</option><option>Intermediário</option><option>Avançado</option></select></label>
    <label>Qtd. de exercícios<input name="exercises" type="number" min="1" max="10" value="5" required></label><button class="btn">Criar</button></form>
    ${readLocal("forge.adminRoutines", []).map((r, i) => `<div class="card row"><div><h3>${esc(r.name)}</h3>
      <span class="small muted">${esc(r.focus)} · ${esc(r.level)} · ${Number(r.exercises)} exercícios</span></div>
      <button class="btn sec mini" data-a="ops-del-rt" data-i="${i}">Remover</button></div>`).join("")}`;
}

function opsSettings() {
  let saved = "";
  try { saved = localStorage.getItem("forge.topNotice") || ""; } catch {}
  return `<div class="card stack"><label>Aviso da tela Today<input id="notice-input" maxlength="160" value="${esc(saved)}" placeholder="${esc(DEFAULT_TOP_NOTICE)}"></label>
    <button class="btn sec" data-a="ops-maint">Modo manutenção visual: ${readLocal("forge.maintenance", {}).on ? "ligado" : "desligado"}</button></div>
    <div class="card stack"><h3>Dados locais</h3><p class="muted small">Apaga treinos, dieta, progresso e itens do ADM deste aparelho.</p>
    <button class="btn sec" data-a="ops-reset">Resetar dados</button></div>`;
}

const adminView = () => `<div class="row"><h1>FORGE OPS</h1><button class="btn sec mini" data-a="ops-exit">Sair</button></div>
  ${segment("ops-sub", [["overview", "Visão geral"], ["exercises", "Exercícios"], ["routines", "Rotinas"], ["settings", "Configurações"]], ops.sub)}
  ${{ overview: opsOverview, exercises: opsExercises, routines: opsRoutines, settings: opsSettings }[ops.sub]()}`;

function adminClick(a, el) {
  if (!ops.unlocked) return false;
  const i = Number(el.dataset.i);
  const remove = (key) => writeLocal(key, readLocal(key, []).filter((_, n) => n !== i));
  if (a === "ops-sub") { ops.sub = el.dataset.id; ops.editing = -1; }
  else if (a === "ops-level") ops.level = el.dataset.id;
  else if (a === "ops-edit") ops.editing = i;
  else if (a === "ops-del-ex") { remove("forge.adminExercises"); ops.editing = -1; }
  else if (a === "ops-del-rt") remove("forge.adminRoutines");
  else if (a === "ops-maint") writeLocal("forge.maintenance", { on: !readLocal("forge.maintenance", {}).on });
  else if (a === "ops-reset") {
    if (!confirm("Apagar todos os dados do FORGE neste aparelho?")) return false;
    RESET_KEYS.forEach((k) => localStorage.removeItem("forge." + k));
    window.dispatchEvent(new Event("forge-local-update"));
    toast("Dados apagados.");
  } else if (a === "ops-exit") { ops.unlocked = false; location.hash = "#/today"; }
  else return false;
  return true;
}

function adminSubmit(kind, form) {
  if (!ops.unlocked) return;
  const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
  if (Object.values(data).some((v) => !v)) return toast("Preencha todos os campos.");
  if (kind === "exercise") {
    const list = readLocal("forge.adminExercises", []);
    const taken = [...BASE_EXERCISES, ...list.filter((_, n) => n !== ops.editing)]
      .some((x) => x.name.toLowerCase() === data.name.toLowerCase());
    if (taken) return toast("Já existe um exercício com esse nome.");
    if (list[ops.editing]) list[ops.editing] = data; else list.push(data);
    ops.editing = -1;
    writeLocal("forge.adminExercises", list);
  } else {
    writeLocal("forge.adminRoutines", [...readLocal("forge.adminRoutines", []),
      { ...data, id: Date.now(), exercises: Number(data.exercises) }]);
  }
  toast("Salvo.");
  render();
}
