// Duelo contra um amigo, por WebSocket. As regras e o relógio ficam em server/rooms.mjs.
import { DATA, ITEMS, LANGS, esc, save, state } from "./core.js";
import { chime } from "./chime.js";
import { earn, promotion } from "./league.js";
import { missed, studied } from "./duel-rules.js";
import { askButton, facts, gapSentence, icon, reading } from "./ui.js";
import { Voice, sayItem } from "./voice.js";
import { mistake } from "./why.js";
import { picker, scopeLabel } from "./scope.js";

const root = document.getElementById("session"), app = document.getElementById("app");
const ROOM = "linguas-sala"; // guarda a sala por alguns minutos: o iPhone pode fechar o app enquanto você manda o código
let o = null, ws = null, retry = null, onClose = () => {};

const remember = (x) => { try { x ? localStorage.setItem(ROOM, JSON.stringify(x)) : localStorage.removeItem(ROOM); } catch { /* sem armazenamento */ } };
const recall = () => { try { const x = JSON.parse(localStorage.getItem(ROOM)); return x && Date.now() - x.at < 15 * 60000 ? x : null; } catch { return null; } };
const avatar = (name) => `<span class="avatar" aria-hidden="true">${esc([...name][0]?.toUpperCase() || "?")}</span>`;

export function friendCard() {
  const { wins, losses } = state.friends;
  return `<section class="panel rival"><div><h2>Duelo com amigo</h2><p class="sub">${wins + losses
    ? `${wins} ${wins === 1 ? "vitória" : "vitórias"} · ${losses} ${losses === 1 ? "derrota" : "derrotas"}` : "Cada um no seu celular, ao mesmo tempo."}</p></div>
    <button class="small" data-act="friend">Jogar</button></section>`;
}

export function startOnline(closed, code = "") {
  onClose = closed;
  o = { step: "form", code, err: "", foe: "", score: [0, 0], away: false };
  root.hidden = false; app.inert = true;
  draw();
}

// Volta para a sala em que a pessoa estava quando o app fechou.
export function resumeOnline(closed) {
  const r = recall();
  if (!r) return remember(null);
  startOnline(closed);
  o.room = r; o.step = "link"; o.quiet = true;
  draw(); open();
}

function close() {
  if (ws?.readyState === 1) ws.send('{"t":"leave"}');
  clearTimeout(retry); remember(null); Voice.stop();
  const old = ws; ws = null; old?.close();
  o = null; root.hidden = true; root.innerHTML = ""; app.inert = false;
  onClose();
}

const send = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };

function open(first) {
  clearTimeout(retry);
  const s = ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/ws`);
  s.onopen = () => { if (s === ws) send(o.room ? { t: "back", code: o.room.code, token: o.room.token } : first); };
  s.onmessage = (ev) => { if (s === ws && o) { const m = JSON.parse(ev.data); ON[m.t]?.(m); } };
  s.onclose = () => {
    if (s !== ws || !o) return;
    ws = null;
    if (!o.room) { if (!o.err) { o.err = "Não consegui falar com o servidor do duelo. Confira a internet e tente de novo."; o.step = "form"; draw(); } return; }
    // Caiu no meio: tenta voltar sozinho.
    o.lost = true; o.tries = (o.tries || 0) + 1;
    if (o.tries > 12) return ON.end({ msg: "Perdi a conexão com o servidor." });
    draw();
    retry = setTimeout(open, 1500);
  };
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && o?.room && !ws) open(); });

const hello = (m) => {
  state.name = (root.querySelector("[name=name]").value.trim() || state.name || "Jogador").slice(0, 16);
  save();
  o.err = ""; o.step = "link";
  draw();
  open({ ...m, name: state.name, known: Object.fromEntries(LANGS.map((l) => [l, studied(l).slice(-300).map((it) => it.id)])) });
};

const ON = {
  room(m) {
    o.room = { counted: 0, ...o.room, code: m.code, token: m.token, at: Date.now() };
    remember(o.room);
    o.lang = m.lang; o.units = m.units; o.lost = false; o.tries = 0; o.quiet = false;
    document.documentElement.dataset.lang = m.lang;
    if (["form", "link"].includes(o.step)) o.step = "wait";
    draw();
  },
  away(m) { o.foe = m.foe; o.step = "wait"; draw(); },
  start(m) { o.step = "intro"; o.foe = m.foe; o.lang = m.lang; o.score = [0, 0]; o.away = false; o.again = o.foeAgain = false; draw(); },
  q(m) {
    Voice.stop();
    o.step = "round"; o.q = { ...m, it: ITEMS[o.lang].get(m.id) }; o.score = m.score; o.pick = m.picked ?? null; o.res = null; o.foeDone = false;
    o.room.at = Date.now(); remember(o.room);
    draw(); root.scrollTop = 0;
  },
  answered() { o.foeDone = true; const el = root.querySelector("#rivalsay"); if (el) el.textContent = `${o.foe} já respondeu`; },
  res(m) {
    if (!o.q || o.q.i !== m.i) return;
    o.res = m; o.score = m.score;
    if (!m.me.ok) { missed(o.lang, o.q.id); save(); }
    chime(m.me.ok ? "right" : "wrong");
    setTimeout(() => { if (o?.res === m) sayItem(o.q.it); }, state.sound ? 380 : 0);
    draw();
  },
  over(m) {
    o.step = "over"; o.foe = m.foe; o.score = m.score;
    const [a, b] = m.score, win = a > b;
    o.end = { ...m, win, tie: a === b, xp: 5 + m.right + (win ? 10 : 0) };
    // Se a conexão cair e voltar, o mesmo resultado não conta duas vezes.
    if (o.room.counted !== m.match) {
      o.room.counted = m.match; remember(o.room);
      if (win) state.friends.wins++; else if (a < b) state.friends.losses++;
      o.end.up = earn(o.end.xp);
      if (a >= b) chime("done");
    }
    draw();
  },
  foe(m) { o.away = !m.on; draw(); },
  again() { o.foeAgain = true; draw(); },
  err(m) { o.err = m.msg; o.step = "form"; const old = ws; ws = null; old?.close(); draw(); },
  end(m) {
    remember(null);
    const old = ws; ws = null; old?.close();
    if (o.quiet) return close(); // a sala antiga já não existe: volta para o início sem incomodar
    o.room = null; o.step = "end"; o.msg = m.msg; draw();
  },
};

const link = () => `${location.origin}${location.pathname}?sala=${o.room.code}`;
const board = () => `<div class="board" aria-label="Placar"><div><span>Você</span><b>${o.score[0]}</b></div><div><b>${o.score[1]}</b><span>${esc(o.foe)}</span></div></div>`;
const status = () => (o.lost ? `<p class="why" role="status">Sem conexão. Tentando voltar…</p>` : o.away ? `<p class="why" role="status">${esc(o.foe)} caiu. Esperando voltar…</p>` : "");

const VIEWS = {
  form: () => `<main class="versus"><h2>Duelo com amigo</h2><p>Um cria a sala e o outro entra com o código. Os dois respondem às mesmas perguntas, ao mesmo tempo.</p>
    ${o.err ? `<p class="feedback wrong" role="alert">${esc(o.err)}</p>` : ""}
    <label class="field">Seu nome<input name="name" maxlength="16" value="${esc(state.name)}" autocomplete="nickname"></label>
    ${o.code ? "" : `${picker(state.lang)}<button class="cta" data-act="ocreate">Criar sala de ${DATA[state.lang].name.toLowerCase()}</button>`}
    <form data-form="online"><label class="field">Código da sala<input name="code" class="code" maxlength="4" value="${esc(o.code)}" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false"></label>
    <button class="cta ${o.code ? "" : "second"}">Entrar na sala</button></form></main>`,
  link: () => `<main class="versus"><p role="status">Conectando…</p></main>`,
  wait: () => `<main class="versus">${o.foe ? `<h2>Você entrou na sala de ${esc(o.foe)}</h2><p role="status">Esperando ${esc(o.foe)} voltar ao app para começar.</p>`
    : `<h2>Sala de ${DATA[o.lang].name.toLowerCase()}</h2><p class="sub">Perguntas: ${esc(scopeLabel(o.lang, o.units))}</p><p>Mande este código para seu amigo:</p><p class="code big" aria-label="${[...o.room.code].join(" ")}">${o.room.code}</p>
      ${navigator.share ? `<button class="cta" data-act="oshare">Mandar convite</button>` : `<p class="hint">Ou mande o link:<br><span class="copy">${esc(link())}</span></p>`}
      <p class="hint" role="status">O duelo começa sozinho quando ele entrar. Pode sair do app para mandar o código e voltar em seguida.</p>`}${o.lost ? status() : ""}</main>`,
  intro: () => `<main class="versus">${avatar(o.foe)}<h2>Você contra ${esc(o.foe)}</h2><p role="status">Vai começar…</p><p class="sub">Perguntas: ${esc(scopeLabel(o.lang, o.units))}</p>
    <p class="hint">Cada acerto vale 2 pontos. Quem acertar primeiro ganha mais 1.</p>${status()}</main>`,
  round() {
    const { it, field, opts, i, n, limit, left } = o.q, r = o.res, toWord = field !== "ans";
    const says = r ? `${o.foe} ${r.foe.pick < 0 ? "não respondeu" : r.foe.ok ? "acertou" : "errou"}: +${r.foe.pts}` : o.foeDone ? `${o.foe} já respondeu` : `${o.foe} está pensando…`;
    return `<main><div class="clock ${r ? "off" : ""}"><i style="animation-duration:${limit}s;animation-delay:${left - limit}s"></i></div>
      <p class="sub turn"><span>Pergunta ${i + 1} de ${n}</span><span id="rivalsay">${esc(says)}</span></p>${status()}
      <div class="stage">${field === "gap" ? gapSentence(it, r) : toWord ? `<p class="mean lone">${esc(it.ans)}</p>` : `<p class="glyph word" lang="${o.lang}">${esc(it.w)}</p>${reading(it)}${askButton(it, true)}`}</div>
      <div class="opts">${opts.map((label, k) => `<button class="opt ${r ? (k === r.right ? "right" : k === r.me.pick ? "wrong" : "dim") : k === o.pick ? "sel" : ""}" data-act="opick" data-v="${k}" ${r || o.pick !== null ? "disabled" : ""} ${toWord ? `lang="${o.lang}"` : ""}>${esc(label)}${r && r.foe.pick === k ? `<span class="rpick" lang="pt-BR">${esc(o.foe)}</span>` : ""}</button>`).join("")}</div></main>
      <footer>${r ? `<div class="feedback ${r.me.ok ? "right" : "wrong"}" role="status"><b>${r.me.ok ? (r.me.pts === 3 ? "Certo, e antes do amigo: +3" : "Certo: +2") : r.me.pick < 0 ? "O tempo acabou" : "Ainda não"}</b>${r.me.ok ? `<p>${facts(it)}</p>` : mistake(it, { field, pick: opts[r.me.pick] }, facts(it))}</div>` : ""}</footer>`;
  },
  over: () => `<div class="over">${avatar(o.foe)}<h2>${o.end.win ? `Você venceu ${esc(o.foe)}` : o.end.tie ? "Empate" : `${esc(o.foe)} venceu desta vez`}</h2>${promotion(o.end.up)}${board()}
    <dl><div><dt>Acertos</dt><dd>${o.end.right} de ${o.end.n}</dd></div><div><dt>Pontos</dt><dd>+${o.end.xp}</dd></div></dl>
    ${o.end.right < o.end.n ? `<p class="hint">O que você errou já está na revisão.</p>` : ""}${status()}</div>
    <footer class="stack"><button class="cta" data-act="oagain" ${o.again ? "disabled" : ""}>${o.again ? `Esperando ${esc(o.foe)} aceitar` : o.foeAgain ? `${esc(o.foe)} quer revanche: aceitar` : "Pedir revanche"}</button><button class="cta second" data-act="oquit">Voltar ao início</button></footer>`,
  end: () => `<main class="versus"><h2>Duelo encerrado</h2><p role="status">${esc(o.msg)}</p></main><footer><button class="cta" data-act="oquit">Voltar ao início</button></footer>`,
};

function draw() {
  const typed = root.querySelector("[name=name]")?.value;
  root.innerHTML = `${o.step === "over" ? "" : `<header><button class="iconbtn" data-act="oquit" aria-label="Sair do duelo">${icon("close")}</button>${o.step === "round" ? board() : ""}</header>`}${VIEWS[o.step]()}`;
  const field = root.querySelector("[name=name]");
  if (field && typed) field.value = typed;
}

const ACTS = {
  oquit: close,
  ocreate: () => hello({ t: "create", lang: state.lang, units: state[state.lang].duel.units }),
  opick(v) { if (o.pick === null && !o.res && ws?.readyState === 1) { o.pick = +v; send({ t: "pick", i: o.q.i, v: +v }); root.querySelectorAll(".opt").forEach((b, k) => { b.disabled = true; b.classList.toggle("sel", k === +v); }); } },
  oagain() { o.again = true; send({ t: "again" }); draw(); },
  async oshare() { try { await navigator.share({ title: "Duelo no Línguas", text: `Vem duelar comigo no Línguas. Código da sala: ${o.room.code}`, url: link() }); } catch { /* cancelado */ } },
};
root.addEventListener("click", (ev) => { const b = ev.target.closest("[data-act]"); if (b && o) ACTS[b.dataset.act]?.(b.dataset.v); });
root.addEventListener("submit", (ev) => {
  if (!o) return;
  ev.preventDefault();
  const code = root.querySelector("[name=code]").value.trim().toUpperCase();
  o.code = code;
  if (code.length === 4) hello({ t: "join", code }); else { o.err = "O código tem 4 letras."; draw(); }
});
