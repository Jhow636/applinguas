import { DATA, ITEMS, LANGS, addDays, addXP, dayKey, dueItems, esc, replaceState, save, shuffle, state, streak } from "./core.js";
import { freePlan, grammarPlan, reviewPlan, soundPlan, studyPlan } from "./exercises.js";
import { startSession } from "./session.js";
import { canRecognize, canRecord, recognize, startRecording, stopRecording } from "./speech.js";
import { grammarBody, icon, reading } from "./ui.js";
import { Voice, clipFiles, sayItem } from "./voice.js";
import { chime } from "./chime.js";
import { duelCard, startDuel } from "./duel.js";
import { leagueCard } from "./league.js";
import { FREE, picker } from "./scope.js";
import { friendCard, resumeOnline, startOnline } from "./online.js";

const app = document.getElementById("app");
const TABS = [["home", "Hoje", "home"], ["path", "Lições", "path"], ["script", "Escrita", "pen"], ["free", "Traduzir", "translate"], ["speak", "Pronúncia", "mic"], ["grammar", "Gramática", "book"]];
const lessons = () => (data().grammarOnly ? ["Aprender", "Praticar"] : ["Palavras 1", "Palavras 2", "Gramática e frases"]);
const tabs = () => TABS.filter(([id]) => !data().grammarOnly || id !== "script");
// Título de nível (A1, A2…) antes da primeira unidade de cada um.
const levelHead = (u, i, all) => u.level && u.level !== all[i - 1]?.level ? `<h2 class="level">${u.level} <span>${{ A1: "Do zero", A2: "Básico", B1: "Intermediário", B2: "Intermediário avançado", C1: "Avançado" }[u.level]}</span></h2>` : "";
let tab = "home", notice = "";
const freshSpeak = () => ({ unit: 0, i: 0, res: null, url: null, recording: false, busy: false });
let sp = freshSpeak();

const data = () => DATA[state.lang];
const hasVoice = () => Voice.can(state.lang);

function nextLesson() {
  for (let u = 0; u < data().units.length; u++)
    for (let n = 0; n < lessons().length; n++) if (!state[state.lang].done[`${u}-${n}`]) return [u, n];
  return null;
}

function lesson(u, n) {
  const { items } = data().units[u], half = Math.ceil(items.length / 2);
  const plan = data().grammarOnly ? grammarPlan(state.lang, u, hasVoice(), n) : n === 2 ? grammarPlan(state.lang, u, hasVoice())
    : studyPlan(n ? items.slice(half) : items.slice(0, half), hasVoice());
  startSession({ plan, kind: "lesson", doneKey: `${u}-${n}`, closed: draw });
}

/* ---------- Telas ---------- */
const VIEWS = {
  home() {
    // Em italiano a frase vem só dos temas já alcançados, para um iniciante não receber uma de C1.
    const words = data().grammarOnly ? data().units.slice(0, (nextLesson()?.[0] ?? data().units.length) + 1).flatMap((u) => u.sents) : data().units.flatMap((u) => u.items);
    const today = new Date(), word = words[(today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate()) % words.length];
    const due = dueItems(state.lang).length, nx = nextLesson(), xp = state.days[dayKey()] || 0;
    const review = due ? `<button class="cta" data-act="review">Revisar ${due > 20 ? "20 de " : ""}${due} ${due === 1 ? "item" : "itens"}</button>` : "";
    const go = nx ? `<button class="cta ${due ? "second" : ""}" data-act="lesson" data-v="${nx.join("-")}">${esc(data().units[nx[0]].title)}: ${lessons()[nx[1]].toLowerCase()}</button>` : "";
    const week = [...Array(7)].map((_, i) => addDays(i - 6)).map((d) => {
      const v = state.days[dayKey(d)] || 0;
      return `<li><i style="height:${Math.max(4, Math.min(100, (100 * v) / state.goal))}%" class="${v >= state.goal ? "full" : ""}"></i><span>${"DSTQQSS"[d.getDay()]}</span><span class="sr">${v} pontos</span></li>`;
    }).join("");
    const ios = /iPhone|iPad/.test(navigator.userAgent), installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
    return `<section class="hero"><p>${data().grammarOnly ? "Frase do dia" : "Palavra do dia"}</p><p class="glyph ${word.type}" lang="${state.lang}">${esc(word.w)}</p>${reading(word)}<p class="mean">${esc(word.ans)}</p>
      ${hasVoice() ? `<button class="play" data-act="say" data-v="${esc(word.id)}" aria-label="Ouvir">${icon("sound")}</button>` : ""}</section>
      <div class="actions">${review}${go}${!review && !go ? "<p>Você terminou todas as lições. As revisões aparecem aqui quando chegar a hora.</p>" : ""}</div>
      <section class="panel rival"><div><h2>Tradução livre</h2><p class="sub">Escreva as frases em ${data().name.toLowerCase()} e veja o motivo de cada erro.</p></div><button class="small" data-act="tab" data-v="free">Traduzir</button></section>
      <section class="panel rival"><div><h2>Pronúncia</h2><p class="sub">Sons difíceis: ouvir, distinguir e falar.</p></div><button class="small" data-act="tab" data-v="speak">Praticar</button></section>
      ${leagueCard()}${duelCard()}${friendCard()}
      <section class="panel stats"><div><b>${xp}</b><span>de ${state.goal} pontos hoje</span></div><div><b>${streak()}</b><span>${streak() === 1 ? "dia seguido" : "dias seguidos"}</span></div>
      <div><b>${Object.keys(state[state.lang].srs).length}</b><span>itens em estudo</span></div><ul class="week" aria-label="Últimos 7 dias">${week}</ul></section>
      ${ios && !installed ? `<p class="note">Para instalar: no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Faça isso antes de começar, porque o app instalado guarda o próprio progresso.</p>` : ""}
      ${hasVoice() ? "" : `<p class="note">Este aparelho não tem voz em ${data().name.toLowerCase()}, então ${data().grammarOnly ? "as frases ficam sem áudio" : "os exercícios de escuta ficam de fora"}. No iPhone, dá para baixar vozes em Ajustes → Acessibilidade.</p>`}`;
  },
  path() {
    const done = state[state.lang].done, nx = nextLesson();
    return `<h1>Lições</h1><ol class="path">${data().units.map((u, ui, all) => `${levelHead(u, ui, all) && `<li>${levelHead(u, ui, all)}</li>`}<li><h2>${esc(u.title)}</h2><p lang="${state.lang}" class="peek">${data().grammarOnly ? esc(u.sents[0].w) : u.items.slice(0, 4).map((x) => esc(x.w)).join("　")}</p>
      <div class="steps">${lessons().map((l, n) => {
        const k = `${ui}-${n}`, is = done[k], now = nx && nx.join("-") === k;
        return `<button class="step ${is ? "done" : now ? "now" : ""}" data-act="lesson" data-v="${k}">${is ? icon("check") : ""}<span>${l}</span>${is ? '<span class="sr">, concluída</span>' : ""}</button>`;
      }).join("")}</div></li>`).join("")}</ol>`;
  },
  script() {
    const srs = state[state.lang].srs;
    const legend = state.lang === "ja" ? "Nas letras latinas: sh soa como ch de chá, ch como tch, j como dj, h aspirado e r como em caro."
      : "Nas letras latinas: zh soa como j de já, sh como ch de chá, ch como tch e kh como rr de carro.";
    return `<h1>Escrita</h1><p class="note">${legend}</p>${data().scripts.map((s, si) => `<section><h2>${s.name}</h2><p class="sub">${s.note}</p>${s.groups.map((g, gi) => `
      <div class="group"><h3>${g.title}</h3><button class="small" data-act="drill" data-v="${si}-${gi}">Praticar</button></div>
      <div class="chars">${g.items.map((c) => `<button class="char ${srs[c.id] ? "known" : ""}" data-act="say" data-v="${esc(c.id)}"><b lang="${state.lang}">${c.w}</b><span>${esc(c.r)}</span>${c.ex ? `<small lang="ru">${esc(c.ex)}</small>` : ""}</button>`).join("")}</div>`).join("")}</section>`).join("")}`;
  },
  free() {
    return `<h1>Tradução livre</h1><p class="sub">Você recebe ${FREE} frases em português e escreve cada uma em ${data().name.toLowerCase()}. Quando errar, vê a forma correta e o motivo.</p>
      <button class="cta" data-act="free">Começar a traduzir</button>${picker(state.lang, false, "free")}
      <p class="hint">Com “Tudo”, entram os temas a que você já chegou nas lições. Para outros, escolha o nível ou os tópicos. A correção compara com traduções conhecidas: se a sua for diferente e correta, você pode aceitá-la.</p>`;
  },
  speak() {
    const u = data().units[sp.unit], list = [...u.items, ...u.sents], it = list[sp.i], r = sp.res;
    const verdict = r && !r.error ? r.score >= 0.85 ? ["right", "Deu para entender bem"] : r.score >= 0.55 ? ["mid", "Quase"] : ["wrong", "Soou diferente"] : null;
    const done = state[state.lang].done;
    return `<h1>Pronúncia</h1><p class="sub">Cada sessão explica um som, treina o ouvido e termina com você falando.</p>
      <div class="sounds">${data().sounds.map((s, si) => `<section class="panel sound"><div class="group"><h3>${done[`p-${si}`] ? `<span class="ok">${icon("check")}</span><span class="sr">Concluída: </span>` : ""}${esc(s.title)}</h3><button class="small" data-act="sounds" data-v="${si}">Praticar</button></div>
        <details><summary>Ver a dica</summary><p>${esc(s.tip)}</p><div class="pair">${s.pair.map(([w, rd, pt], pi) =>
        `<button data-act="saypair" data-v="${si}-${pi}"><b lang="${state.lang}">${esc(w)}</b><span>${esc(rd)}</span><span>${esc(pt)}</span></button>`).join("")}</div></details></section>`).join("")}</div>
      <h2>${data().grammarOnly ? "Frases" : "Palavras e frases"}</h2><label class="field">Tema<select data-change="unit">${data().units.map((x, i) => `<option value="${i}" ${i === sp.unit ? "selected" : ""}>${esc(x.title)}</option>`).join("")}</select></label>
      <section class="hero speak"><p>${sp.i + 1} de ${list.length}</p><p class="glyph ${it.type}" lang="${state.lang}">${esc(it.w)}</p>${reading(it)}<p class="mean">${esc(it.ans)}</p></section>
      ${hasVoice() ? `<div class="row"><button data-act="hear">${icon("sound")}Ouvir</button><button data-act="hearslow">Devagar</button></div>` : `<p class="note">Este aparelho não tem voz em ${data().name.toLowerCase()} para servir de modelo.</p>`}
      <div class="row">${canRecord ? `<button data-act="record" class="${sp.recording ? "live" : ""}" ${sp.busy ? "disabled" : ""}>${icon("mic")}${sp.recording ? "Parar" : "Gravar"}</button>` : ""}
      ${sp.url ? `<button data-act="mine">${icon("play")}Minha voz</button>` : ""}
      ${canRecognize ? `<button data-act="recognize" class="${sp.busy ? "live" : ""}" ${sp.busy || sp.recording ? "disabled" : ""}>${sp.busy ? "Fale agora…" : "Avaliar"}</button>` : ""}</div>
      ${!canRecord && !canRecognize ? `<p class="note">O microfone só funciona quando o app é aberto por um endereço https.</p>` : ""}
      <div role="status">${r ? r.error ? `<p class="note">${esc(r.error)}</p>` : `<div class="feedback ${verdict[0]}"><b>${verdict[1]}</b><p>Entendi: <span lang="${state.lang}">${esc(r.text)}</span></p></div>` : ""}</div>
      <div class="row nav"><button data-act="move" data-v="-1">Anterior</button><button data-act="move" data-v="1">Próxima</button></div>
      ${canRecognize ? `<p class="hint">Avaliar envia o áudio ao serviço de voz do sistema (no iPhone, o da Apple) e mede se ele entendeu a frase, não o sotaque. Gravar fica só no aparelho.</p>` : ""}`;
  },
  grammar() {
    return `<h1>Gramática</h1>${data().units.map((u, ui, all) => `${levelHead(u, ui, all)}<details class="panel"><summary>${esc(u.grammar.title)}</summary>${grammarBody(u)}
      <button class="small" data-act="lesson" data-v="${ui}-${lessons().length - 1}">Praticar</button></details>`).join("")}`;
  },
  settings() {
    const sel = (key, opts) => `<select data-change="${key}">${opts.map(([v, l]) => `<option value="${v}" ${state[key] === v ? "selected" : ""}>${l}</option>`).join("")}</select>`;
    return `<h1>Ajustes</h1><label class="field">Meta diária${sel("goal", [[20, "20 pontos, uma lição curta"], [40, "40 pontos"], [80, "80 pontos"]])}</label>
      <label class="field">Velocidade da voz${sel("rate", [[0.6, "Lenta"], [0.85, "Confortável"], [1, "Natural"]])}</label>
      <label class="field inline"><input type="checkbox" data-change="reading" ${state.reading ? "checked" : ""}>Mostrar leitura em letras latinas</label>
      <label class="field inline"><input type="checkbox" data-change="sound" ${state.sound ? "checked" : ""}>Sons de acerto e erro</label>
      <h2>Testar voz</h2><div class="row">${LANGS.map((l) => `<button data-act="testvoice" data-v="${l}">${icon("sound")}${DATA[l].name}</button>`).join("")}</div>
      <p class="sub">${LANGS.map((l) => `${DATA[l].name}: ${esc(Voice.label(l))}`).join("<br>")}</p>
      <p class="note" id="voicelog" role="status"></p>
      <h2>Backup</h2><p class="sub">O progresso fica só neste aparelho. Salve uma cópia antes de trocar de iPhone ou apagar o app.</p>
      <div class="row"><button data-act="export">Salvar cópia</button><label class="btn">Restaurar cópia<input type="file" accept="application/json,.json" data-change="import" class="sr"></label></div>
      <p class="note" role="status">${esc(notice)}</p>`;
  },
};

function draw() {
  document.documentElement.dataset.lang = state.lang;
  app.innerHTML = `<header class="top"><div class="seg" role="group" aria-label="Idioma">${LANGS.map((l) =>
    `<button data-act="lang" data-v="${l}" aria-pressed="${l === state.lang}" aria-label="${DATA[l].name}" lang="${l}">${DATA[l].native}</button>`).join("")}</div>
    <button class="iconbtn" data-act="tab" data-v="settings" aria-label="Ajustes">${icon("gear")}</button></header>
    <main>${VIEWS[tab]()}</main>
    <nav aria-label="Seções">${tabs().map(([id, l, ic]) => `<button data-act="tab" data-v="${id}" ${id === tab ? 'aria-current="page"' : ""}>${icon(ic)}<span>${l}</span></button>`).join("")}</nav>`;
}

/* ---------- Ações ---------- */
const speakItem = () => { const u = data().units[sp.unit]; return [...u.items, ...u.sents][sp.i]; };
function resetSpeak(patch) {
  stopRecording();
  if (sp.url) URL.revokeObjectURL(sp.url);
  sp = { ...freshSpeak(), ...patch };
}

const ACTS = {
  tab(v) { if (tab === "speak") resetSpeak({ unit: sp.unit, i: sp.i }); tab = v; notice = ""; draw(); scrollTo(0, 0); },
  lang(v) { state.lang = v; save(); resetSpeak(); if (tab !== "settings" && !tabs().some(([id]) => id === tab)) tab = "home"; draw(); },
  say(v) { sayItem(ITEMS[state.lang].get(v)); },
  saypair(v) { const [a, b] = v.split("-"); Voice.say(state.lang, data().sounds[a].pair[b][0]); },
  lesson(v) { lesson(...v.split("-").map(Number)); },
  duel() { startDuel(draw); },
  free() { startSession({ plan: freePlan(state.lang, state[state.lang].free.units, FREE), kind: "free", closed: draw }); },
  sounds(v) { resetSpeak({ unit: sp.unit, i: sp.i }); startSession({ plan: soundPlan(state.lang, +v, hasVoice()), kind: "sound", doneKey: `p-${v}`, closed: draw }); },
  friend() { startOnline(draw); },
  review() { startSession({ plan: reviewPlan(dueItems(state.lang), hasVoice()), kind: "review", closed: draw }); },
  drill(v) {
    const [a, b] = v.split("-"), srs = state[state.lang].srs;
    const items = shuffle(data().scripts[a].groups[b].items).sort((x, y) => !!srs[x.id] - !!srs[y.id]).slice(0, 6);
    startSession({ plan: studyPlan(items, hasVoice()), kind: "drill", closed: draw });
  },
  testvoice(v) {
    let timer;
    const log = (m) => { clearTimeout(timer); const el = document.getElementById("voicelog"); if (el) el.textContent = `${DATA[v].name}: ${m}`; };
    log("pedindo a fala…");
    timer = setTimeout(() => log("a fala não começou. Feche o app, abra de novo e toque outra vez."), 5000);
    sayItem(DATA[v].units[0].sents[0], false, {
      start: () => log("tocando agora. Se não ouvir, tire do modo silencioso e aumente o volume enquanto toca."),
      end: () => log("terminou de falar."),
      error: (e) => log(`erro “${e}”.`),
    });
  },
  hear: () => sayItem(speakItem()),
  hearslow: () => sayItem(speakItem(), true),
  move(v) { const u = data().units[sp.unit], n = u.items.length + u.sents.length; resetSpeak({ unit: sp.unit, i: (sp.i + +v + n) % n }); draw(); sayItem(speakItem()); },
  mine() { new Audio(sp.url).play(); },
  async record() {
    if (sp.recording) return stopRecording();
    const mine = sp;
    Voice.stop();
    try {
      mine.recording = true; mine.res = null;
      await startRecording((url) => {
        if (sp !== mine) return URL.revokeObjectURL(url);
        if (mine.url) URL.revokeObjectURL(mine.url);
        mine.url = url; mine.recording = false; draw();
      });
      if (sp !== mine) stopRecording();
    } catch { mine.recording = false; mine.res = { error: "Não consegui usar o microfone. Verifique a permissão nos Ajustes do iPhone." }; }
    if (sp === mine) draw();
  },
  async recognize() {
    const mine = sp;
    Voice.stop();
    mine.busy = true; mine.res = null;
    const wait = recognize(speakItem()); // chamado ainda dentro do toque, como o iOS exige
    draw();
    const res = await wait;
    if (sp !== mine) return;
    mine.busy = false; mine.res = res;
    if (res.score >= 0.85) addXP(2);
    draw();
  },
  async export() {
    const file = new File([JSON.stringify(state)], `duas-linguas-${dayKey()}.json`, { type: "application/json" });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* cancelado */ } return; }
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};
app.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-act]");
  if (b) ACTS[b.dataset.act](b.dataset.v);
});

app.addEventListener("change", async (ev) => {
  const el = ev.target, key = el.dataset.change;
  if (key === "unit") { resetSpeak({ unit: +el.value }); draw(); }
  else if (key === "goal" || key === "rate") { state[key] = +el.value; save(); }
  else if (key === "reading") { state.reading = el.checked; save(); }
  else if (key === "sound") { state.sound = el.checked; save(); chime("right"); }
  else if (key === "import" && el.files[0]) {
    try {
      const raw = JSON.parse(await el.files[0].text());
      if (!raw?.ja || !raw?.ru) throw 0;
      if (!confirm("Restaurar esta cópia substitui o progresso atual. Continuar?")) return;
      replaceState(raw); notice = "Cópia restaurada.";
    } catch { notice = "Este arquivo não é uma cópia do app. Escolha o arquivo .json salvo por aqui."; }
    draw();
  }
});

draw();
// Convite aberto pelo link (?sala=ABCD), ou volta para a sala em que a pessoa estava.
const invite = new URLSearchParams(location.search).get("sala");
if (invite) { history.replaceState(null, "", location.pathname); startOnline(draw, invite.toUpperCase().slice(0, 4)); } else resumeOnline(draw);
// As vozes chegam depois da página; redesenha uma vez quando aparecerem.
let voiced = hasVoice();
globalThis.speechSynthesis?.addEventListener?.("voiceschanged", () => {
  if (voiced !== hasVoice()) { voiced = hasVoice(); if (!sp.recording && !sp.busy && !app.inert) draw(); }
});
navigator.storage?.persist?.();
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js");
  // Depois de abrir, guarda todos os áudios para uso offline.
  navigator.serviceWorker.ready.then((r) => r.active.postMessage({ audio: clipFiles }));
}
