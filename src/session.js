// Tela cheia de exercícios: lição, revisão ou treino de letras.
import { DATA, esc, fillOk, grade, isDue, shuffle, state, typedOk } from "./core.js";
import { Voice, sayItem } from "./voice.js";
import { buildOk, freePlan } from "./exercises.js";
import { FREE, picker } from "./scope.js";
import { canRecognize, canRecord, recognize, startRecording, stopRecording } from "./speech.js";
import { checkTranslation, heardReason, mistake, rich } from "./why.js";
import { askButton, facts, gapSentence, grammarBody, icon, reading, sayQuestion } from "./ui.js";
import { chime } from "./chime.js";
import { earn, promotion } from "./league.js";

const root = document.getElementById("session");
const app = document.getElementById("app");
let s = null, onClose = () => {};

export function startSession({ plan, kind, doneKey, closed }) {
  s = { q: plan, i: 0, kind, doneKey, lang: state.lang, right: 0, asked: 0, missed: new Set(), seen: new Map(), done: 0, total: plan.length };
  onClose = closed;
  root.hidden = false;
  app.inert = true;
  enter();
}

// Tradução livre: antes de começar, a pessoa escolhe níveis e tópicos.
export function startFree(closed) {
  s = { setup: true, lang: state.lang };
  onClose = closed;
  root.hidden = false; app.inert = true;
  draw();
}

function resetMic() {
  stopRecording();
  if (s.mic?.url) URL.revokeObjectURL(s.mic.url);
  s.mic = {};
}

function close() {
  if (s.mic) resetMic();
  Voice.stop();
  root.hidden = true; root.innerHTML = ""; app.inert = false; s = null;
  onClose();
}

const cur = () => s.q[s.i];

function enter() {
  s.res = null; s.pick = null; s.built = []; s.typed = ""; s.bank = false; resetMic();
  const e = cur();
  if (e?.t === "match") {
    const side = (f) => shuffle(e.items.map((it) => ({ id: it.id, label: it[f] })));
    s.m = { left: side("w"), right: side("ans"), sel: null, ok: new Set(), bad: null, errors: 0 };
  }
  draw();
  root.scrollTop = 0;
  if (e && ["intro", "listen", "ear", "say"].includes(e.t)) sayItem(e.it);
  else if (e && (e.t === "gap" || e.t === "fill" || (e.t === "mc" && e.field === "ans" && e.it.type === "word"))) sayQuestion();
  root.querySelector("[name=a]")?.focus();
}

function next() {
  s.done++;
  s.i++;
  if (s.i >= s.q.length) finish(); else enter();
}

function answer(ok, pick, check) {
  const e = cur();
  if (s.res) return;
  chime(ok ? "right" : "wrong");
  s.res = { ok, check }; s.pick = pick;
  const id = e.it?.id;
  s.asked++;
  if (ok) s.right++;
  if (id) {
    if (!ok) s.missed.add(id);
    if (!s.seen.has(id)) {
      s.seen.set(id, ok);
      if (s.kind === "review") grade(s.lang, id, ok);
    }
  }
  // Errou: o mesmo exercício volta no fim, no máximo duas vezes.
  if (!ok && (e.retry || 0) < 2) { s.q.push({ ...e, retry: (e.retry || 0) + 1 }); s.total++; }
  draw();
  // A voz espera o som curto terminar, e desiste se a pessoa já tiver avançado.
  if (e.it && e.t !== "listen") setTimeout(() => { if (s && cur() === e) sayItem(e.it); }, state.sound ? 380 : 0);
  root.querySelector("[data-act=next]")?.focus();
}

function finish() {
  if (s.kind !== "review") for (const id of s.seen.keys())
    if (!state[s.lang].srs[id] || isDue(s.lang, id)) grade(s.lang, id, !s.missed.has(id));
  if (s.doneKey) state[s.lang].done[s.doneKey] = 1;
  s.xp = 5 + s.right;
  s.up = earn(s.xp);
  s.over = true;
  chime("done");
  draw();
}

/* ---------- Desenho ---------- */
const face = (it) => `<p class="glyph ${it.type}" lang="${it.lang}">${esc(it.w)}</p>${it.type === "char" ? "" : reading(it)}`;
const play = (big) => `<button class="play ${big ? "big" : ""}" data-act="say" aria-label="Ouvir">${icon("sound")}</button>`;

function optionList(e, lang) {
  return `<div class="opts">${e.opts.map((o, i) => {
    const cls = !s.res ? "" : o.ok ? "right" : s.pick === i ? "wrong" : "dim";
    return `<button class="opt ${cls}" data-act="opt" data-v="${i}" ${s.res ? "disabled" : ""} ${lang ? `lang="${lang}"` : ""}>${esc(o.label)}</button>`;
  }).join("")}</div>`;
}

const VIEWS = {
  intro: (e) => `<h2>${e.it.type === "char" ? "Letra nova" : "Palavra nova"}</h2>
    <div class="stage">${face(e.it)}<p class="mean">${esc(e.it.ans)}</p>
    ${e.it.ex ? `<p class="ex"><span lang="ru">${esc(e.it.ex)}</span> · ${esc(e.it.exPt)}</p>` : ""}
    ${Voice.can(e.it.lang) ? play() : ""}</div>`,
  grammar: (e) => `<h2>${esc(e.unit.grammar.title)}</h2>${grammarBody(e.unit, DATA[s.lang].grammarOnly ? 2 : 9)}`,
  mc: (e) => e.field === "ans"
    ? `<h2>${e.it.type === "char" ? "Que som é este?" : "O que significa?"}</h2><div class="stage">${face(e.it)}${e.it.type === "word" ? askButton(e.it, true) : ""}</div>${optionList(e)}`
    : `<h2>${e.it.type === "char" ? "Qual é a letra?" : `Como se diz em ${DATA[e.it.lang].name.toLowerCase()}?`}</h2><div class="stage"><p class="mean lone">${esc(e.it.ans)}</p></div>${optionList(e, e.it.lang)}`,
  free: (e) => `<h2>Traduza para o ${DATA[s.lang].name.toLowerCase()}</h2><p class="mean lone">${esc(e.it.ans)}</p>
    <form data-form="type"><textarea name="a" rows="3" lang="${s.lang}" ${s.res ? "readonly" : ""} aria-label="Sua tradução" autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="false">${esc(s.typed)}</textarea>
    ${s.lang === "it" ? "" : `<p class="hint">Vale usar letras latinas.</p>`}</form>
    ${s.res ? "" : s.bank ? `<div class="tiles bank" lang="${s.lang}">${e.bank.map((t) => `<span class="tile">${esc(t)}</span>`).join("")}</div>` : `<button class="link" data-act="bank">Mostrar as palavras fora de ordem</button>`}`,
  sound: (e) => `<h2>${esc(e.sound.title)}</h2><p class="body">${esc(e.sound.tip)}</p><ul class="examples">${e.sound.pair.map(([w, r, pt]) =>
    `<li><div><b lang="${s.lang}">${esc(w)}</b><span>${esc(r)} · ${esc(pt)}</span></div>${Voice.can(s.lang) ? `<button class="play mini" data-act="word" data-v="${esc(w)}" aria-label="Ouvir: ${esc(w)}">${icon("sound")}</button>` : ""}</li>`).join("")}</ul><p class="hint">As maiúsculas mostram a sílaba forte. A leitura é aproximada: siga o áudio.</p>`,
  read: (e) => `<h2>Como se lê?</h2><div class="stage"><p class="glyph word" lang="${s.lang}">${esc(e.it.w)}</p><p class="ex">${esc(e.it.ans)}</p></div>${optionList(e)}`,
  ear: (e) => `<h2>Qual você ouviu?</h2><div class="stage">${play(true)}<button class="link" data-act="slow">Mais devagar</button></div>${optionList(e)}`,
  say: (e) => {
    const m = s.mic, r = m.res, level = r && !r.error ? (r.score >= 0.85 ? ["right", "Deu para entender bem"] : r.score >= 0.55 ? ["mid", "Quase"] : ["wrong", "Soou diferente"]) : null;
    return `<h2>Fale em voz alta</h2><div class="stage"><p class="glyph word" lang="${s.lang}">${esc(e.it.w)}</p><p class="reading">${esc(e.it.r)}</p><p class="mean">${esc(e.it.ans)}</p></div>
      ${Voice.can(s.lang) ? `<div class="row"><button data-act="say">${icon("sound")}Ouvir</button><button data-act="slow">Devagar</button></div>` : ""}
      <div class="row">${canRecord ? `<button data-act="record" class="${m.rec ? "live" : ""}" ${m.busy ? "disabled" : ""}>${icon("mic")}${m.rec ? "Parar" : "Gravar"}</button>` : ""}${m.url ? `<button data-act="myvoice">${icon("play")}Minha voz</button>` : ""}
      ${canRecognize ? `<button data-act="judge" class="${m.busy ? "live" : ""}" ${m.busy || m.rec ? "disabled" : ""}>${m.busy ? "Fale agora…" : "Avaliar"}</button>` : ""}</div>
      ${!canRecord && !canRecognize ? `<p class="note">O microfone só funciona quando o app é aberto por um endereço https. Repita em voz alta e siga.</p>` : ""}
      <div role="status">${r?.error ? `<p class="note">${esc(r.error)}</p>` : level ? `<div class="feedback ${level[0]}"><b>${level[1]}</b><p>Entendi: <span lang="${s.lang}">${esc(r.text)}</span></p>${level[0] === "right" ? "" : `<p>${esc(heardReason(e.it.w, r.text) || e.tip)}</p>`}</div>` : ""}</div>
      ${canRecognize ? `<p class="hint">Avaliar envia o áudio ao serviço de voz do sistema. Ele mede se entendeu a palavra, não o sotaque.</p>` : ""}`;
  },
  listen: (e) => `<h2>${e.it.type === "char" ? "Que letra você ouviu?" : "O que você ouviu?"}</h2>
    <div class="stage">${play(true)}<button class="link" data-act="slow">Mais devagar</button>${s.res ? face(e.it) : ""}</div>${optionList(e, e.it.type === "char" ? e.it.lang : "")}`,
  gap: (e) => `<h2>Complete a frase</h2><div class="stage">${gapSentence(e.it, s.res)}</div>${optionList(e, e.it.lang)}`,
  fill: (e) => `<h2>Escreva o que falta</h2><div class="stage">${gapSentence(e.it, s.res)}</div>
    <form data-form="type"><input name="a" lang="${e.it.lang}" value="${esc(s.typed)}" ${s.res ? "readonly" : ""} aria-label="Sua resposta" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false">
    <p class="hint">Os acentos contam: è não é o mesmo que e.</p></form>`,
  build: (e) => `<h2>Monte a frase</h2><p class="mean lone">${esc(e.it.ans)}</p>
    <div class="line" lang="${e.it.lang}">${s.built.map((i, n) => `<button class="tile" data-act="unbuild" data-v="${n}" ${s.res ? "disabled" : ""}>${esc(e.tiles[i])}</button>`).join("")}</div>
    <div class="tiles" lang="${e.it.lang}">${e.tiles.map((t, i) => `<button class="tile" data-act="build" data-v="${i}" ${s.built.includes(i) || s.res ? "disabled" : ""}>${esc(t)}</button>`).join("")}</div>`,
  type: (e) => `<h2>${e.it.type === "char" ? "Escreva o som" : `Escreva em ${DATA[e.it.lang].name.toLowerCase()}`}</h2>
    <div class="stage">${e.it.type === "char" ? face(e.it) : `<p class="mean lone">${esc(e.it.ans)}</p>`}</div>
    <form data-form="type"><input name="a" value="${esc(s.typed)}" ${s.res ? "readonly" : ""} aria-label="Sua resposta" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false">
    <p class="hint">Vale usar letras latinas, por exemplo ${e.it.lang === "ja" ? "“mizu” para 水" : "“privet” para привет"}.</p></form>`,
  match: () => `<h2>Combine os pares</h2><div class="match">${["left", "right"].map((side) => `<div>${s.m[side].map((x) => {
    const key = `${side}:${x.id}`;
    const cls = s.m.ok.has(x.id) ? "right" : s.m.bad?.includes(key) ? "wrong" : s.m.sel === key ? "sel" : "";
    return `<button class="opt ${cls}" data-act="pair" data-v="${esc(key)}" ${s.m.ok.has(x.id) ? "disabled" : ""} ${side === "left" ? `lang="${s.lang}"` : ""}>${esc(x.label)}</button>`;
  }).join("")}</div>`).join("")}</div>`,
};

function footer(e) {
  if (s.res) {
    const show = e.it.type === "char" ? esc(`${e.it.w} · ${e.it.ans}`) : facts(e.it);
    const c = s.res.check, label = e.opts?.[s.pick]?.label, sent = ["free", "gap", "fill", "build"].includes(e.t);
    const wrong = () => mistake(e.it, { field: e.t === "mc" ? e.field : e.t === "gap" || e.t === "fill" ? "gap" : e.it.type === "char" ? "w" : "ans", pick: label, typed: s.typed.trim(), built: e.t === "build" && s.built.map((i) => e.tiles[i]), check: c, tip: ["read", "ear"].includes(e.t) && e.tip },
      sent ? `<span lang="${s.lang}">${esc(e.it.w)}</span><span class="tr">${e.it.r ? `${esc(e.it.r)} · ` : ""}${esc(e.it.ans)}</span>` : show);
    return `<div class="feedback ${s.res.ok ? "right" : "wrong"}" role="status"><b>${s.res.ok ? "Certo" : "Ainda não"}</b>${s.res.ok ? `<p>${show}</p>${c?.notes.length ? c.notes.map((n) => `<p>${rich(s.lang, n)}</p>`).join("") : ""}` : wrong()}
      ${c && !s.res.ok ? `<button class="link" data-act="accept">Minha tradução também está certa</button>` : ""}
      <button class="cta" data-act="next">Continuar</button></div>`;
  }
  if (["intro", "grammar", "sound", "say"].includes(e.t)) return `<button class="cta" data-act="next">Continuar</button>`;
  if (e.t === "build") return `<button class="cta" data-act="check" ${s.built.length === e.tiles.length ? "" : "disabled"}>Conferir</button>`;
  if (["type", "fill", "free"].includes(e.t)) return `<button class="cta" data-act="check">Conferir</button>`;
  if (e.t === "match" && s.m.ok.size === e.items.length) return `<button class="cta" data-act="next">Continuar</button>`;
  return "";
}

function draw() {
  if (s.setup) {
    root.innerHTML = `<header><button class="iconbtn" data-act="quit" aria-label="Sair">${icon("close")}</button></header><main class="versus"><h2>Tradução livre</h2>
      <p>Você recebe ${FREE} frases em português e escreve cada uma em ${DATA[s.lang].name.toLowerCase()}. Depois de conferir, vê o que mudou e por quê.</p>${picker(s.lang, false, "free")}
      <p class="hint">Com “Tudo”, entram os temas a que você já chegou nas lições. A correção compara com traduções conhecidas: se a sua for diferente e correta, você pode aceitá-la.</p></main>
      <footer><button class="cta" data-act="fstart">Começar</button></footer>`;
    return;
  }
  if (s.over) {
    root.innerHTML = `<div class="over"><p class="glyph word" lang="${s.lang}">${{ ja: "できた", ru: "Гото\u0301во", it: "Fatto!" }[s.lang]}</p><h2>Sessão concluída</h2>${promotion(s.up)}
      <dl><div><dt>Acertos</dt><dd>${s.right} de ${s.asked}</dd></div><div><dt>Pontos</dt><dd>+${s.xp}</dd></div></dl>
      <p class="hint">${s.missed.size ? `${s.missed.size === 1 ? "1 item errado volta" : `${s.missed.size} itens errados voltam`} mais cedo na revisão.` : "Tudo certo. A próxima revisão fica mais espaçada."}</p></div>
      <footer><button class="cta" data-act="quit">Voltar ao início</button></footer>`;
    root.querySelector(".cta").focus();
    return;
  }
  const e = cur();
  root.innerHTML = `<header><button class="iconbtn" data-act="quit" aria-label="Sair da sessão">${icon("close")}</button>
    <div class="bar" role="progressbar" aria-label="Progresso" aria-valuemin="0" aria-valuemax="${s.total}" aria-valuenow="${s.done}"><i style="width:${(100 * s.done) / s.total}%"></i></div></header>
    <main>${VIEWS[e.t](e)}</main><footer>${footer(e)}</footer>`;
}

// Microfone nos exercícios de fala. A resposta que chega depois de avançar é ignorada.
async function record() {
  const m = s.mic;
  if (m.rec) return stopRecording();
  Voice.stop();
  try {
    m.rec = true; m.res = null;
    await startRecording((url) => {
      if (s?.mic !== m) return URL.revokeObjectURL(url);
      if (m.url) URL.revokeObjectURL(m.url);
      m.url = url; m.rec = false; draw();
    });
    if (s?.mic !== m) stopRecording();
  } catch { m.rec = false; m.res = { error: "Não consegui usar o microfone. Verifique a permissão nos ajustes do aparelho." }; }
  if (s?.mic === m) draw();
}
async function judge() {
  const m = s.mic;
  Voice.stop();
  m.busy = true; m.res = null;
  const wait = recognize(cur().it); // chamado ainda dentro do toque, como o iOS exige
  draw();
  const res = await wait;
  if (s?.mic !== m) return;
  m.busy = false; m.res = res;
  if (!res.error && !m.counted) { s.asked++; m.counted = true; }
  if (res.score >= 0.85 && !m.good) { s.right++; m.good = true; chime("right"); }
  draw();
}

function pair(key) {
  const m = s.m;
  m.bad = null;
  const [side, id] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
  if (side === "left") sayItem(cur().items.find((x) => x.id === id));
  if (!m.sel || m.sel.startsWith(side + ":")) m.sel = m.sel === key ? null : key;
  else {
    const hit = m.sel.slice(m.sel.indexOf(":") + 1) === id;
    if (hit) m.ok.add(id); else m.bad = [m.sel, key];
    chime(hit ? "right" : "wrong");
    m.sel = null;
  }
  draw();
}

function check() {
  const e = cur();
  if (s.res) return;
  if (e.t === "build") answer(buildOk(e.it, s.built.map((i) => e.tiles[i])));
  else if (e.t === "free") {
    s.typed = root.querySelector("[name=a]").value;
    if (!s.typed.trim()) return;
    const c = checkTranslation(e.it, s.typed);
    answer(c.ok, undefined, c);
  } else if (e.t === "type" || e.t === "fill") {
    s.typed = root.querySelector("input").value;
    if (s.typed.trim()) answer((e.t === "fill" ? fillOk : typedOk)(e.it, s.typed));
  }
}

const ACTS = {
  quit: close, next, check, record, judge,
  fstart() { startSession({ plan: freePlan(s.lang, state[s.lang].free.units, FREE), kind: "free", closed: onClose }); },
  bank() { s.typed = root.querySelector("[name=a]").value; s.bank = true; draw(); root.querySelector("[name=a]").focus(); },
  // A pessoa garante que a tradução dela vale: conta como acerto, e a frase não volta no fim.
  accept() {
    const id = cur().it.id;
    s.res = { ok: true, check: { notes: [] } }; s.right++;
    if (s.q.at(-1).it === cur().it && s.q.length - 1 > s.i) { s.q.pop(); s.total--; }
    if (id && !(cur().retry > 0)) { s.missed.delete(id); s.seen.set(id, true); }
    draw();
  },
  word: (v) => Voice.say(s.lang, v),
  myvoice: () => new Audio(s.mic.url).play(),
  say: () => sayItem(cur().it),
  slow: () => sayItem(cur().it, true),
  opt: (v) => answer(cur().opts[v].ok, +v),
  build: (v) => { s.built.push(+v); draw(); },
  unbuild: (v) => { s.built.splice(+v, 1); draw(); },
  pair,
};
root.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-act]");
  if (b && s) ACTS[b.dataset.act]?.(b.dataset.v);
});
root.addEventListener("keydown", (ev) => { if (s && ev.target.matches("textarea") && ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); s.res ? next() : check(); } });
root.addEventListener("submit", (ev) => { if (!s) return; ev.preventDefault(); s.res ? next() : check(); });
