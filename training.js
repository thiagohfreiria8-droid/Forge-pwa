"use strict"; 
const BASE_EXERCISES = [
  ["Supino reto", "Peito", "Barra", "Intermediário", "Força", "Peitoral, tríceps, deltoide anterior"],
  ["Supino inclinado com halteres", "Peito", "Halteres", "Intermediário", "Hipertrofia", "Peitoral superior, tríceps"],
  ["Flexão de braços", "Peito", "Peso corporal", "Iniciante", "Resistência", "Peitoral, tríceps, core"],
  ["Puxada frontal", "Costas", "Máquina", "Iniciante", "Hipertrofia", "Dorsais, bíceps"],
  ["Remada curvada", "Costas", "Barra", "Intermediário", "Força", "Dorsais, trapézio, bíceps"],
  ["Agachamento livre", "Pernas", "Barra", "Avançado", "Força", "Quadríceps, glúteos, core"],
  ["Leg press", "Pernas", "Máquina", "Iniciante", "Hipertrofia", "Quadríceps, glúteos"],
  ["Levantamento terra romeno", "Pernas", "Barra", "Avançado", "Força", "Posteriores, glúteos, lombar"],
  ["Desenvolvimento com halteres", "Ombros", "Halteres", "Intermediário", "Hipertrofia", "Deltoides, tríceps"],
  ["Elevação lateral", "Ombros", "Halteres", "Iniciante", "Isolamento", "Deltoide lateral"],
  ["Rosca direta", "Braços", "Barra", "Iniciante", "Isolamento", "Bíceps"],
  ["Tríceps na polia", "Braços", "Cabo", "Iniciante", "Isolamento", "Tríceps"],
].map(([name, group, equipment, level, type, muscles]) => ({ name, group, equipment, level, type, muscles }));

const train = { sub: "active", search: "", group: "", equipment: "", favorites: new Set() };

function catalog() {
  const extra = readLocal("forge.adminExercises", [])
    .filter((a) => !BASE_EXERCISES.some((b) => b.name.toLowerCase() === a.name.toLowerCase()))
    .map((a) => ({ level: "Iniciante", type: "Personalizado", muscles: a.group, ...a }));
  return [...BASE_EXERCISES, ...extra];
}
const selectedNames = () => readLocal("forge.selectedExercises", []).slice(0, 10);

// Sessão ativa: mantém pesos, reps e cronômetro mesmo se o app for fechado.
function session() {
  const s = readLocal("forge.activeSession", {});
  return { sets: s.sets || {}, startedAt: s.startedAt || 0, restEnd: s.restEnd || 0, restLeft: s.restLeft || 0 };
}
const saveSession = (s) => writeLocal("forge.activeSession", s);
const blankSets = () => [0, 1, 2].map(() => ({ weight: "", reps: "", complete: false }));
const restFor = (name) => ({ Força: 120, Hipertrofia: 90 }[catalog().find((e) => e.name === name)?.type] || 60);
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function progressOf(names, s) {
  const all = names.flatMap((n) => s.sets[n] || blankSets());
  const done = all.filter((x) => x.complete).length;
  return { done, total: all.length, pct: all.length ? Math.round(done / all.length * 100) : 0 };
}

function activeView() {
  const names = selectedNames(), s = session();
  const routine = readLocal("forge.adminRoutines", [])[0];
  if (!names.length) return `<div class="card stack"><h3>Nenhum exercício selecionado</h3>
    <p class="muted">Escolha de 1 a 10 exercícios na Biblioteca.</p>
    <button class="btn" data-a="train-sub" data-id="library">Abrir Biblioteca</button></div>`;
  const p = progressOf(names, s);
  return `<div class="card soft">
    ${heading("Sessão ativa", esc(routine?.name || "Treino livre"), `<span class="tag">${names.length}/10</span>`)}
    <div class="row"><span class="big" id="elapsed">00:00</span><span class="muted">${p.done}/${p.total} séries · ${p.pct}%</span></div>
    <div class="bar"><i style="width:${p.pct}%"></i></div>
  </div>
  <div class="card row" id="restbox" hidden><div><span class="eyebrow">Descanso</span><span class="big" id="rest"></span></div>
    <div class="row"><button class="btn sec mini" data-a="rest-toggle" id="restbtn">Pausar</button><button class="btn sec mini" data-a="rest-skip">Pular</button></div></div>
  ${names.map((name, i) => `<div class="card">
    <div class="row"><div><h3>${esc(name)}</h3><span class="small muted">Descanso recomendado: ${restFor(name)}s</span></div>
      <button class="btn sec mini" data-a="ex-remove" data-i="${i}" aria-label="Remover ${esc(name)}">✕</button></div>
    ${(s.sets[name] || blankSets()).map((set, j) => `<div class="set"><span class="muted">${j + 1}</span>
      <input inputmode="decimal" placeholder="kg" aria-label="Peso, série ${j + 1}" value="${esc(set.weight)}" data-f="weight" data-i="${i}" data-j="${j}">
      <input inputmode="numeric" placeholder="reps" aria-label="Repetições, série ${j + 1}" value="${esc(set.reps)}" data-f="reps" data-i="${i}" data-j="${j}">
      <button data-a="set-done" data-i="${i}" data-j="${j}" class="${set.complete ? "on" : ""}" aria-label="Concluir série ${j + 1}">✓</button></div>`).join("")}
    <button class="btn sec mini" data-a="set-add" data-i="${i}" style="margin-top:10px">+ série</button>
  </div>`).join("")}
  <button class="btn" data-a="finish">Concluir treino</button>`;
}

function libraryList() {
  const q = train.search.trim().toLowerCase(), chosen = selectedNames();
  const list = catalog()
    .filter((e) => [e.name, e.group, e.muscles, e.equipment].join(" ").toLowerCase().includes(q))
    .filter((e) => !train.group || e.group === train.group)
    .filter((e) => !train.equipment || e.equipment === train.equipment)
    .sort((a, b) => train.favorites.has(b.name) - train.favorites.has(a.name));
  return list.map((e) => `<div class="card row">
    <button class="btn sec mini" data-a="fav" data-name="${esc(e.name)}" aria-label="Favoritar">${train.favorites.has(e.name) ? "★" : "☆"}</button>
    <div style="flex:1;min-width:0" data-a="detail" data-name="${esc(e.name)}" role="button" tabindex="0"><h3>${esc(e.name)}</h3><span class="small muted">${esc(e.group)} · ${esc(e.equipment)}</span></div>
    <button class="btn mini" data-a="add" data-name="${esc(e.name)}" ${chosen.includes(e.name) ? "disabled" : ""}>${chosen.includes(e.name) ? "✓" : "+"}</button>
  </div>`).join("") || `<div class="card muted">Nenhum exercício encontrado.</div>`;
}

function libraryView() {
  const all = catalog();
  const select = (key, label) => `<select data-filter="${key}" aria-label="${label}"><option value="">${label}: todos</option>
    ${[...new Set(all.map((e) => e[key]))].map((v) => `<option ${train[key] === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>`;
  return `<input type="search" id="search" placeholder="Buscar nome, músculo ou equipamento" value="${esc(train.search)}">
    <div class="grid">${select("group", "Músculo")}${select("equipment", "Equipamento")}</div>
    <span class="small muted">${selectedNames().length}/10 no treino</span>
    <div class="stack" id="library">${libraryList()}</div>`;
}

const trainingView = () => `<h1>Training</h1>
  ${segment("train-sub", [["active", "Treino ativo"], ["library", "Biblioteca"]], train.sub)}
  ${train.sub === "active" ? activeView() : libraryView()}`;

function addExercise(name) {
  const names = selectedNames();
  if (names.includes(name)) return;
  if (names.length >= 10) return toast("Limite de 10 exercícios atingido.");
  writeLocal("forge.selectedExercises", [...names, name]);
  toast(`${name} adicionado ao treino.`);
}

function finishWorkout() {
  const names = selectedNames(), s = session();
  if (!progressOf(names, s).done) return toast("Marque ao menos uma série concluída.");
  let volume = 0;
  const records = names.map((name) => {
    let weight = 0;
    (s.sets[name] || []).filter((x) => x.complete).forEach((x) => {
      volume += num(x.weight) * num(x.reps);
      weight = Math.max(weight, num(x.weight));
    });
    return { name, weight };
  }).filter((r) => r.weight);
  const date = dayKey(), now = Date.now();
  const routine = readLocal("forge.adminRoutines", [])[0];
  const log = [...readLocal("forge.workoutLog", []), {
    date, finishedAt: now, volume: Math.round(volume), records,
    name: routine?.name || "Treino livre", exercises: names.length,
    duration: s.startedAt ? Math.round((now - s.startedAt) / 1000) : 0,
  }];
  if (!writeLocal("forge.workoutLog", log)) return;
  writeLocal("forge.completedWorkouts", [...new Set([...readLocal("forge.completedWorkouts", []), date])]);
  writeLocal("forge.selectedExercises", []);
  localStorage.removeItem("forge.activeSession");
  toast("Treino concluído e salvo.");
  location.hash = "#/today";
}

function trainingClick(a, el) {
  if (a === "train-sub") { train.sub = el.dataset.id; return true; }
  if (a === "add") { addExercise(el.dataset.name); return true; }
  if (a === "fav") { const n = el.dataset.name; train.favorites.delete(n) || train.favorites.add(n); return true; }
  if (a === "detail") {
    const e = catalog().find((x) => x.name === el.dataset.name);
    openModal(`<h2>${esc(e.name)}</h2><p class="muted">${esc(e.muscles)}</p>
      <p>${esc(e.group)} · ${esc(e.equipment)} · ${esc(e.level)} · ${esc(e.type)}</p>
      <button class="btn" data-a="add" data-name="${esc(e.name)}">Adicionar ao treino</button>
      <button class="btn sec" data-a="close">Fechar</button>`);
    return false;
  }
  if (a === "finish") { finishWorkout(); return true; }
  const names = selectedNames(), s = session(), name = names[el.dataset.i];
  if (a === "ex-remove") {
    delete s.sets[name];
    if (names.length === 1) Object.assign(s, { startedAt: 0, restEnd: 0, restLeft: 0 });
    saveSession(s);
    writeLocal("forge.selectedExercises", names.filter((n) => n !== name));
  } else if (a === "set-add" || a === "set-done") {
    const sets = (s.sets[name] ||= blankSets());
    if (a === "set-add") sets.push({ weight: "", reps: "", complete: false });
    else {
      const set = sets[el.dataset.j];
      set.complete = !set.complete;
      s.startedAt ||= Date.now();
      if (set.complete) Object.assign(s, { restEnd: Date.now() + restFor(name) * 1000, restLeft: 0 });
    }
    saveSession(s);
  } else if (a === "rest-toggle") {
    if (s.restLeft) Object.assign(s, { restEnd: Date.now() + s.restLeft, restLeft: 0 });
    else Object.assign(s, { restLeft: Math.max(0, s.restEnd - Date.now()), restEnd: 0 });
    saveSession(s);
  } else if (a === "rest-skip") {
    saveSession({ ...s, restEnd: 0, restLeft: 0 });
  } else return false;
  return true;
}

function trainingInput(el) {
  if (el.id === "search") {
    train.search = el.value;
    document.getElementById("library").innerHTML = libraryList();
  } else if (el.dataset.f) {
    const s = session(), name = selectedNames()[el.dataset.i];
    (s.sets[name] ||= blankSets())[el.dataset.j][el.dataset.f] = el.value;
    s.startedAt ||= Date.now();
    saveSession(s);
  }
}

function tick() {
  const elapsed = document.getElementById("elapsed");
  if (!elapsed) return;
  const s = session();
  elapsed.textContent = mmss(s.startedAt ? Math.floor((Date.now() - s.startedAt) / 1000) : 0);
  const left = Math.ceil((s.restLeft || Math.max(0, s.restEnd - Date.now())) / 1000);
  document.getElementById("restbox").hidden = !left;
  document.getElementById("rest").textContent = mmss(left);
  document.getElementById("restbtn").textContent = s.restLeft ? "Retomar" : "Pausar";
}
