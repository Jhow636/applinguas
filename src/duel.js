// Tela do duelo contra o relógio e um adversário simulado.
import { DATA, esc, state } from "./core.js";
import { chime } from "./chime.js";
import { earn, promotion } from "./league.js";
import { RIVALS, duelQuestions, limit, missed, recordDuel, remember, rivalIndex, rivalTurn, score } from "./duel-rules.js";
import { askButton, facts, gapSentence, icon, reading } from "./ui.js";
import { Voice, sayItem } from "./voice.js";
import { mistake } from "./why.js";
import { picker, scopeLabel } from "./scope.js";

const root = document.getElementById("session"), app = document.getElementById("app");
let d = null, onClose = () => {}, timers = [];
const later = (fn, sec) => timers.push(setTimeout(fn, sec * 1000));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const noun = (lang) => (DATA[lang].grammarOnly ? "frases" : "palavras");
const avatar = (r) => `<span class="avatar" aria-hidden="true">${r.mark}</span>`;

export function duelCard() {
  const lang = state.lang, i = rivalIndex(lang), r = RIVALS[lang][i], { level, wins, losses, units } = state[lang].duel;
  const total = RIVALS[lang].length, champion = level >= total;
  const record = wins + losses ? `${wins} ${wins === 1 ? "vitória" : "vitórias"} · ${losses} ${losses === 1 ? "derrota" : "derrotas"}` : "Nenhum duelo ainda";
  return `<section class="panel rival">${avatar(r)}<div><h2>${champion ? `Você venceu ${total} de ${total}` : `Adversário ${i + 1} de ${total}: ${r.name}`}</h2>
    <p class="sub">${champion ? `${r.name} aceita revanche. ${record}` : record}${units.length ? `<br>Perguntas: ${esc(scopeLabel(lang, units))}` : ""}</p></div>
    <button class="small" data-act="duel">${champion ? "Revanche" : "Desafiar"}</button></section>`;
}

export function startDuel(closed) {
  const lang = state.lang, index = rivalIndex(lang);
  onClose = closed;
  d = { lang, index, r: RIVALS[lang][index], step: "intro", i: 0, you: 0, rival: 0, right: 0 };
  root.hidden = false;
  app.inert = true;
  draw();
}

function close() {
  clearTimers(); Voice.stop();
  d = null; root.hidden = true; root.innerHTML = ""; app.inert = false;
  onClose();
}

function round() {
  clearTimers(); Voice.stop();
  d.step = "round"; d.res = null; d.pick = null; d.turn = rivalTurn(d.lang, d.index, d.q[d.i], d.rival - d.you, d.q.length - d.i); d.t0 = performance.now();
  draw();
  root.scrollTop = 0;
  later(() => { const el = root.querySelector("#rivalsay"); if (el) el.textContent = `${d.r.name} já respondeu`; }, d.turn.time);
  later(() => answer(null), limit(d.lang));
}

function answer(pick) {
  if (!d || d.step !== "round" || d.res) return;
  clearTimers();
  const q = d.q[d.i], ok = pick !== null && q.opts[pick].ok;
  const you = { ok, time: (performance.now() - d.t0) / 1000 }, pts = score(you, d.turn);
  remember(d.lang, d.index, q, d.turn, you);
  d.res = { ok, late: pick === null, pts }; d.pick = pick;
  d.you += pts.you; d.rival += pts.rival; d.right += ok;
  if (!ok) missed(d.lang, q.it.id);
  chime(ok ? "right" : "wrong");
  later(() => sayItem(q.it), state.sound ? 0.38 : 0);
  draw();
  root.querySelector("[data-act=dnext]")?.focus();
}

function next() {
  if (++d.i < d.q.length) return round();
  d.step = "over";
  d.end = recordDuel(d.lang, d.index, d.you, d.rival);
  d.xp = 5 + d.right + (d.end === "win" ? 10 : 0);
  d.up = earn(d.xp); // também salva o resultado do duelo
  if (d.end !== "loss") chime("done");
  draw();
}

const board = () => `<div class="board" aria-label="Placar"><div><span>Você</span><b>${d.you}</b></div><div><b>${d.rival}</b><span>${d.r.name}</span></div></div>`;

function draw() {
  const top = (extra = "") => `<header><button class="iconbtn" data-act="dquit" aria-label="Sair do duelo">${icon("close")}</button>${extra}</header>`;
  if (d.step === "intro") {
    root.innerHTML = `${top()}<main class="versus">${avatar(d.r)}<h2>Você contra ${d.r.name}</h2>
      <ul><li>Primeiro entram as ${noun(d.lang)} que você já estudou. Se forem poucas, entram outras.</li><li>Cada acerto vale 2 pontos. Quem acertar primeiro ganha mais 1.</li><li>Você tem ${limit(d.lang)} segundos por pergunta.</li></ul>
      ${picker(d.lang)}
      <p class="hint">${d.r.name} é simulado pelo app. Escolhe perguntas nos seus pontos fracos, aprende com os próprios erros e acompanha o seu ritmo.</p></main><footer><button class="cta" data-act="dstart">Começar</button></footer>`;
  } else if (d.step === "round") {
    const { it, field, opts } = d.q[d.i], r = d.res, toWord = field !== "ans";
    const rivalSays = r ? `${d.r.name} ${d.turn.ok ? "acertou" : "errou"}: +${r.pts.rival}` : `${d.r.name} está pensando…`;
    // Conta o que o adversário fez de fato: mirou num ponto fraco seu, ou lembrou de um erro antigo.
    const why = r && d.turn.ok && d.turn.known ? `${d.r.name} já errou esta antes e aprendeu.` : d.q[d.i].aimed ? `${d.r.name} escolheu esta porque você costuma errar.` : "";
    root.innerHTML = `${top(board())}<main><div class="clock ${r ? "off" : ""}"><i style="animation-duration:${limit(d.lang)}s"></i></div>
      <p class="sub turn"><span>Pergunta ${d.i + 1} de ${d.q.length}</span><span id="rivalsay">${rivalSays}</span></p>${why ? `<p class="why">${why}</p>` : ""}
      <div class="stage">${field === "gap" ? gapSentence(it, r) : toWord ? `<p class="mean lone">${esc(it.ans)}</p>` : `<p class="glyph word" lang="${d.lang}">${esc(it.w)}</p>${reading(it)}${askButton(it, true)}`}</div>
      <div class="opts">${opts.map((o, i) => `<button class="opt ${!r ? "" : o.ok ? "right" : d.pick === i ? "wrong" : "dim"}" data-act="dpick" data-v="${i}" ${r ? "disabled" : ""} ${toWord ? `lang="${d.lang}"` : ""}>${esc(o.label)}${r && d.turn.pick === i ? `<span class="rpick" lang="pt-BR">${d.r.name}</span>` : ""}</button>`).join("")}</div></main>
      <footer>${r ? `<div class="feedback ${r.ok ? "right" : "wrong"}" role="status"><b>${r.ok ? (r.pts.you === 3 ? "Certo, e antes do adversário: +3" : "Certo: +2") : r.late ? "O tempo acabou" : "Ainda não"}</b>
        ${r.ok ? `<p>${facts(it)}</p>` : mistake(it, { field, pick: opts[d.pick]?.label }, facts(it))}<button class="cta" data-act="dnext">${d.i + 1 < d.q.length ? "Próxima" : "Ver resultado"}</button></div>` : ""}</footer>`;
  } else {
    const up = RIVALS[d.lang][d.index + 1];
    const [title, text] = {
      win: [`Você venceu ${d.r.name}`, up ? `Seu próximo adversário é ${up.name}, que responde mais rápido e erra menos.` : `Você superou todos os adversários de ${DATA[d.lang].name.toLowerCase()}.`],
      loss: [`${d.r.name} venceu desta vez`, "O que você errou já está na revisão. Treine e tente de novo."],
      draw: ["Empate", `Falta só um acerto a mais para superar ${d.r.name}.`],
    }[d.end];
    root.innerHTML = `<div class="over">${avatar(d.r)}<h2>${title}</h2><p>${text}</p>${promotion(d.up)}${board()}
      <dl><div><dt>Acertos</dt><dd>${d.right} de ${d.q.length}</dd></div><div><dt>Pontos</dt><dd>+${d.xp}</dd></div></dl></div>
      <footer class="stack"><button class="cta" data-act="dagain">${d.end === "win" && up ? `Desafiar ${up.name}` : "Jogar de novo"}</button><button class="cta second" data-act="dquit">Voltar ao início</button></footer>`;
    root.querySelector(".cta").focus();
  }
}

const ACTS = {
  dquit: close, dnext: next,
  dstart() { d.q = duelQuestions(d.lang, d.index); round(); },
  dagain() { startDuel(onClose); },
  dpick: (v) => answer(+v),
};
root.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-act]");
  if (b && d) ACTS[b.dataset.act]?.(b.dataset.v);
});
