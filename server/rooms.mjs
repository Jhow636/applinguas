// Salas do duelo entre amigos. Quem sorteia as perguntas, marca o tempo e corrige é o servidor.
import { randomBytes, randomInt } from "node:crypto";
import { ITEMS, LANGS, shuffle } from "../src/core.js";
import { cleanUnits, inScope } from "../src/scope.js";
import { ROUNDS, limit, makeQuestions, score } from "../src/duel-rules.js";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // sem I e O, que se confundem com 1 e 0
const cleanName = (x) => (typeof x === "string" ? x : "").replace(/[\p{C}]/gu, "").trim().slice(0, 16) || "Jogador";
const cleanKnown = (raw) => Object.fromEntries(LANGS.map((l) => [l,
  new Set((Array.isArray(raw?.[l]) ? raw[l] : []).slice(0, 300).filter((id) => ITEMS[l].has(id) && ITEMS[l].get(id).type !== "char"))]));

// ms: tempos em milissegundos, para os testes poderem acelerar.
export function createRooms(ms = {}) {
  const T = { intro: 3000, result: 4000, grace: 20000, idle: 15 * 60000, second: 1000, ...ms };
  const rooms = new Map();

  const send = (p, m) => p?.send?.(m);
  const all = (room, fn) => room.players.forEach((p, i) => send(p, fn(p, room.players[1 - i])));
  const both = (room) => room.players.length === 2 && room.players.every((p) => p.send);
  const later = (room, fn, t) => { clearTimeout(room.timer); room.timer = setTimeout(fn, t); };
  const touch = (room) => { clearTimeout(room.idle); room.idle = setTimeout(() => drop(room, "A sala fechou por falta de movimento."), T.idle); };

  function drop(room, msg, except) {
    if (!rooms.delete(room.code)) return;
    clearTimeout(room.timer); clearTimeout(room.idle);
    for (const p of room.players) { clearTimeout(p.grace); if (p !== except) send(p, { t: "end", msg }); p.room = null; }
  }

  function pickItems(room) {
    const [a, b] = room.players.map((p) => p.known[room.lang]), pool = inScope(room.lang, room.units), list = room.units.length ? shuffle(pool) : pool;
    // Primeiro o que os dois estudaram, depois o que um estudou, depois o começo do curso. Na revanche, evita repetir.
    const rank = (it) => (room.used.has(it.id) ? 3 : 0) + (a.has(it.id) && b.has(it.id) ? 0 : a.has(it.id) || b.has(it.id) ? 1 : 2);
    const studied = shuffle(list.filter((it) => a.has(it.id) || b.has(it.id))), fresh = list.filter((it) => !a.has(it.id) && !b.has(it.id));
    const items = [...studied, ...fresh].map((it) => [rank(it), it]).sort((x, y) => x[0] - y[0]).slice(0, ROUNDS).map((x) => x[1]);
    items.forEach((it) => room.used.add(it.id));
    return shuffle(items);
  }

  function start(room) {
    if (!both(room)) return;
    room.step = "intro"; room.match++; room.i = -1; room.q = makeQuestions(room.lang, pickItems(room));
    room.players.forEach((p) => { p.total = 0; p.right = 0; p.again = false; });
    all(room, (p, foe) => ({ t: "start", foe: foe.name, lang: room.lang }));
    later(room, () => ask(room), T.intro);
  }

  const question = (room) => {
    const q = room.q[room.i], total = limit(room.lang);
    return { t: "q", i: room.i, n: room.q.length, id: q.it.id, field: q.field, opts: q.opts.map((o) => o.label), limit: total, left: Math.max(0, total - (Date.now() - room.t0) / T.second) };
  };

  function ask(room) {
    if (++room.i >= room.q.length) return over(room);
    touch(room);
    room.step = "round"; room.t0 = Date.now();
    room.players.forEach((p) => { p.ans = null; });
    all(room, (p, foe) => ({ ...question(room), score: [p.total, foe.total] }));
    later(room, () => settle(room), limit(room.lang) * T.second);
  }

  function settle(room) {
    room.step = "result";
    const [a, b] = room.players, none = { pick: -1, ok: false, time: Infinity }, ra = a.ans || none, rb = b.ans || none, pts = score(ra, rb);
    a.total += pts.you; b.total += pts.rival; a.right += ra.ok; b.right += rb.ok;
    const view = (r, n) => ({ pick: r.pick, ok: r.ok, pts: n }), va = view(ra, pts.you), vb = view(rb, pts.rival);
    all(room, (p, foe) => ({ t: "res", i: room.i, right: room.q[room.i].opts.findIndex((o) => o.ok), me: p === a ? va : vb, foe: p === a ? vb : va, score: [p.total, foe.total] }));
    later(room, () => ask(room), T.result);
  }

  const result = (room, p, foe) => ({ t: "over", match: room.match, foe: foe.name, score: [p.total, foe.total], right: p.right, n: room.q.length });
  function over(room) { room.step = "over"; all(room, (p, foe) => result(room, p, foe)); }

  // Recoloca quem caiu no ponto em que a partida está.
  function resume(room, p) {
    const foe = room.players.find((x) => x !== p);
    send(p, { t: "room", code: room.code, token: p.token, lang: room.lang, units: room.units });
    if (!foe) return;
    send(foe, { t: "foe", on: true });
    if (room.step === "wait") return both(room) ? start(room) : send(p, { t: "away", foe: foe.name });
    send(p, { t: "start", foe: foe.name, lang: room.lang });
    if (room.step === "round") send(p, { ...question(room), score: [p.total, foe.total], picked: p.ans ? p.ans.pick : null });
    if (room.step === "over") send(p, result(room, p, foe));
    if (!foe.send) send(p, { t: "foe", on: false });
  }

  function connect(out) {
    let me = null, misses = 0;
    const fail = (msg) => out({ t: "err", msg });
    const join = (room, m) => {
      me = { name: cleanName(m.name), known: cleanKnown(m.known), token: randomBytes(16).toString("hex"), send: out, room, total: 0, right: 0, ans: null };
      room.players.push(me); touch(room);
      resume(room, me);
    };
    const ACTS = {
      create(m) {
        if (me?.room) return;
        if (!LANGS.includes(m.lang)) return fail("Idioma desconhecido.");
        if (rooms.size >= 500) return fail("O servidor está cheio. Tente daqui a pouco.");
        let code;
        do code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join(""); while (rooms.has(code));
        const room = { code, lang: m.lang, units: cleanUnits(m.lang, m.units), players: [], step: "wait", match: 0, used: new Set() };
        rooms.set(code, room);
        join(room, m);
      },
      join(m) {
        if (me?.room) return;
        const room = rooms.get(String(m.code).toUpperCase().trim());
        if (!room) { misses++; return fail("Não achei essa sala. Confira o código com seu amigo."); }
        if (room.players.length > 1) return fail("Essa sala já tem dois jogadores.");
        join(room, m);
      },
      back(m) {
        if (me?.room) return;
        const room = rooms.get(String(m.code)), p = room?.players.find((x) => x.token === m.token);
        if (!p) { misses++; return out({ t: "end", gone: true, msg: "Essa sala já fechou." }); }
        clearTimeout(p.grace);
        me = p; me.send = out; // uma conexão nova toma o lugar da antiga
        resume(room, me);
      },
      pick(m) {
        const room = me?.room;
        if (room?.step !== "round" || m.i !== room.i || me.ans || !Number.isInteger(m.v) || !room.q[room.i].opts[m.v]) return;
        me.ans = { pick: m.v, ok: !!room.q[room.i].opts[m.v].ok, time: Date.now() - room.t0 };
        if (room.players.every((p) => p.ans)) return settle(room);
        send(room.players.find((p) => p !== me), { t: "answered" });
      },
      again() {
        const room = me?.room;
        if (room?.step !== "over") return;
        me.again = true;
        if (room.players.every((p) => p.again)) return start(room);
        send(room.players.find((p) => p !== me), { t: "again" });
      },
      leave() { if (me?.room) drop(me.room, `${me.name} saiu da sala.`, me); me = null; },
    };
    return {
      message(text) {
        let m;
        try { m = JSON.parse(text); } catch { return false; }
        if (!m || typeof m !== "object" || !Object.hasOwn(ACTS, m.t)) return false;
        // Outra conexão já assumiu este jogador.
        if (me && me.send !== out) return false;
        ACTS[m.t](m);
        return misses < 10; // impede ficar chutando códigos
      },
      close() {
        if (!me || me.send !== out) return;
        const p = me, room = p.room;
        p.send = null;
        if (!room) return;
        const foe = room.players.find((x) => x !== p);
        send(foe, { t: "foe", on: false });
        // Antes de a partida começar, a sala espera: é normal sair do app para mandar o código.
        if (room.step !== "wait") p.grace = setTimeout(() => drop(room, `${p.name} perdeu a conexão.`), T.grace);
      },
    };
  }
  return { connect, rooms, stop() { for (const r of [...rooms.values()]) drop(r, "O servidor foi desligado."); } };
}
