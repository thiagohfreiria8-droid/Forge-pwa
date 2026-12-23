"use strict";
const diet = { sub: "camera", photo: "", stream: null };
const TARGET_KCAL = 2000;

function stopCamera() {
  diet.stream?.getTracks().forEach((t) => t.stop());
  diet.stream = null;
}

function cameraView() {
  const preview = diet.photo
    ? `<img class="preview" src="${diet.photo}" alt="Prévia da refeição">
       <p class="notice">Pendente de análise. A IA nutricional não está conectada: nenhum alimento ou caloria é estimado.</p>
       <label>Nome da refeição<input id="meal-title" maxlength="60" placeholder="Ex.: Almoço"></label>
       <div class="grid"><button class="btn" data-a="meal-save">Salvar</button><button class="btn sec" data-a="photo-clear">Descartar</button></div>`
    : `<video id="video" autoplay playsinline muted ${diet.stream ? "" : "hidden"}></video>
       ${diet.stream ? `<button class="btn" data-a="shoot">Capturar foto</button><button class="btn sec" data-a="cam-off">Fechar câmera</button>`
                     : `<button class="btn" data-a="cam-on">Abrir câmera</button>`}
       <div class="grid"><button class="btn sec" data-a="pick" data-id="gallery">Galeria</button><button class="btn sec" data-a="pick" data-id="upload">Upload</button></div>
       <input type="file" id="gallery" accept="image/*" hidden><input type="file" id="upload" accept="image/*" hidden>`;
  return `<div class="card stack">${preview}</div>`;
}

function historyView() {
  const list = readLocal("forge.mealHistory", []);
  return list.map((m) => `<div class="card row">
    ${/^data:image\//.test(m.image || "") ? `<img class="thumb" src="${esc(m.image)}" alt="">` : ""}
    <div style="flex:1;min-width:0"><h3>${esc(m.title)}</h3><span class="small muted">${esc(m.time)} · ${esc(m.status)}</span></div>
    <button class="btn sec mini" data-a="meal-del" data-id="${Number(m.id)}" aria-label="Excluir">✕</button></div>`).join("")
    || `<div class="card muted">Nenhuma refeição registrada.</div>`;
}

function macroSummary() {
  const m = todayMacros(), pct = Math.min(100, Math.round(num(m.kcal) / TARGET_KCAL * 100));
  return `<div class="row"><span class="big">${num(m.kcal)} kcal</span><span class="tag">META DEMO ${TARGET_KCAL}</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <p class="small muted" style="margin-top:8px">Proteína ${num(m.protein)} g · Carbo ${num(m.carbs)} g · Gordura ${num(m.fat)} g</p>`;
}

function macrosView() {
  const m = todayMacros();
  const field = (k, label) => `<label>${label}<input name="${k}" type="number" min="0" step="any" inputmode="decimal" value="${esc(m[k])}"></label>`;
  return `<div class="card">${macroSummary()}</div>
    <form class="card stack" data-form="macros"><h3>Macros de hoje</h3>
    <div class="grid">${field("kcal", "Calorias (kcal)")}${field("protein", "Proteína (g)")}${field("carbs", "Carbo (g)")}${field("fat", "Gordura (g)")}</div>
    <button class="btn">Salvar</button></form>`;
}

const dietView = () => `<h1>Diet</h1>
  ${segment("diet-sub", [["camera", "Câmera"], ["history", "Histórico"], ["macros", "Macros"]], diet.sub)}
  ${{ camera: cameraView, history: historyView, macros: macrosView }[diet.sub]()}`;

// Reduz a imagem para caber no localStorage.
function shrink(source, width, height) {
  const scale = Math.min(1, 480 / Math.max(width, height));
  const c = document.createElement("canvas");
  c.width = Math.round(width * scale);
  c.height = Math.round(height * scale);
  c.getContext("2d").drawImage(source, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.7);
}

function attachStream() {
  const video = document.getElementById("video");
  if (video && diet.stream) video.srcObject = diet.stream;
}

function dietFile(input) {
  const file = input.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) return toast("Envie apenas arquivos de imagem.");
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => { diet.photo = shrink(img, img.width, img.height); URL.revokeObjectURL(url); stopCamera(); render(); };
  img.onerror = () => { URL.revokeObjectURL(url); toast("Não foi possível ler essa imagem."); };
  img.src = url;
}

function dietClick(a, el) {
  if (a === "diet-sub") { stopCamera(); diet.sub = el.dataset.id; return true; }
  if (a === "cam-on") {
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "environment" } })
      .then((stream) => {
        if (currentTab() !== "diet" || diet.sub !== "camera") return stream.getTracks().forEach((t) => t.stop());
        diet.stream = stream;
        render();
      })
      .catch(() => toast("Câmera indisponível ou sem permissão. Use a Galeria."))
      ?? toast("Este navegador não oferece acesso à câmera.");
    return false;
  }
  if (a === "cam-off") { stopCamera(); return true; }
  if (a === "shoot") {
    const v = document.getElementById("video");
    if (!v.videoWidth) { toast("Aguarde a câmera iniciar."); return false; }
    diet.photo = shrink(v, v.videoWidth, v.videoHeight);
    stopCamera();
    return true;
  }
  if (a === "pick") { document.getElementById(el.dataset.id).click(); return false; }
  if (a === "photo-clear") { diet.photo = ""; return true; }
  if (a === "meal-save") {
    const ok = writeLocal("forge.mealHistory", [{
      id: Date.now(),
      title: document.getElementById("meal-title").value.trim() || "Refeição",
      time: new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
      kcal: "", image: diet.photo, status: "Pendente de análise",
    }, ...readLocal("forge.mealHistory", [])]);
    if (ok) { diet.photo = ""; diet.sub = "history"; }
    return ok;
  }
  if (a === "meal-del") {
    writeLocal("forge.mealHistory", readLocal("forge.mealHistory", []).filter((m) => m.id !== Number(el.dataset.id)));
    return true;
  }
  return false;
}
