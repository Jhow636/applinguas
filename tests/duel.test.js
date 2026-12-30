import test from "node:test";
import assert from "node:assert/strict";
import { DATA, ITEMS, LANGS, cleanState, grade, replaceState, state } from "../src/core.js";
import { available, cleanUnits, levels, scopeLabel } from "../src/scope.js";
import { ROUNDS, difficulty, duelQuestions, recordDuel, remember, rivalIndex, rivalTurn, score } from "../src/duel-rules.js";

test("pontuação: acerto vale 2 e o primeiro acerto vale mais 1", () => {
  assert.deepEqual(score({ ok: true, time: 2 }, { ok: true, time: 3 }), { you: 3, rival: 2 });
  assert.deepEqual(score({ ok: true, time: 5 }, { ok: true, time: 3 }), { you: 2, rival: 3 });
  assert.deepEqual(score({ ok: true, time: 9 }, { ok: false, time: 3 }), { you: 3, rival: 0 });
  assert.deepEqual(score({ ok: false, time: 1 }, { ok: true, time: 9 }), { you: 0, rival: 3 });
});

test("cada adversário é mais difícil que o anterior, e o último é possível de vencer", () => {
  // Joga duelos inteiros. fresh: o adversário esquece tudo a cada duelo; senão, acumula o que aprendeu.
  const rate = (l, index, hit, time, fresh) => {
    let wins = 0;
    replaceState(null);
    for (const it of [...ITEMS[l].values()].filter((x) => x.type !== "char").slice(0, 60)) grade(l, it.id, Math.random() < hit);
    for (let g = 0; g < 1500; g++) {
      let a = 0, b = 0;
      if (fresh) state[l].duel.mem[index] = {};
      duelQuestions(l, index).forEach((q, i) => {
        const you = { ok: Math.random() < hit, time: time * (0.6 + Math.random() * 0.8) }, turn = rivalTurn(l, index, q, b - a, ROUNDS - i), p = score(you, turn);
        remember(l, index, q, turn, you); a += p.you; b += p.rival;
      });
      wins += a > b;
    }
    return wins / 1500;
  };
  for (const [l, k] of [["ja", 1], ["ru", 1], ["it", 1.7]]) {
    const mid = [0, 1, 2, 3, 4].map((i) => rate(l, i, 0.8, 4 * k, true)), top = rate(l, 4, 0.97, 2.5 * k, true), veteran = rate(l, 4, 0.97, 2.5 * k, false);
    console.log(l, "mediano:", mid.map((x) => x.toFixed(2)).join(" "), "| forte contra o último:", top.toFixed(2), "| e já experiente:", veteran.toFixed(2));
    for (let i = 1; i < 5; i++) assert.ok(mid[i] < mid[i - 1]);
    assert.ok(mid[0] > 0.8 && top > 0.5 && veteran > 0.4);
  }
  replaceState(null);
});

test("o adversário aprende, mira nos pontos fracos e erra na opção parecida", () => {
  replaceState(null);
  const words = DATA.ru.units.slice(0, 5).flatMap((u) => u.items);
  words.forEach((it, i) => grade("ru", it.id, i >= 5)); // as 5 primeiras foram erradas
  const weak = new Set(words.slice(0, 5).map((x) => x.id)), aimed = duelQuestions("ru", 4).filter((q) => q.aimed);
  assert.equal(aimed.length, 5);
  assert.ok(aimed.every((q) => weak.has(q.it.id)));
  const q = duelQuestions("ru")[0], hits = () => { let n = 0; for (let i = 0; i < 4000; i++) n += rivalTurn("ru", 0, q).ok; return n / 4000; };
  const before = hits();
  for (let i = 0; i < 5; i++) remember("ru", 0, q, { ok: false }, { ok: true, time: 3 });
  assert.equal(state.ru.duel.mem[0][q.it.id], 3);
  assert.ok(hits() > before + 0.06);
  const it = DATA.ru.units[0].items[0], tricky = { it, opts: [{ label: "gato", ok: true }, { label: "gata" }, { label: "xícuru" }] };
  let near = 0, far = 0;
  for (let i = 0; i < 4000; i++) { const t = rivalTurn("ru", 0, tricky); assert.equal(t.ok, t.pick === 0); near += t.pick === 1; far += t.pick === 2; }
  assert.ok(near > far * 2);
  assert.ok(difficulty(tricky) > difficulty({ it, opts: [{ label: "gato", ok: true }, { label: "xyz" }] }));
  replaceState(null);
});

test("filtro: só entram os tópicos escolhidos, e tópico pequeno não trava", () => {
  replaceState(null);
  for (const l of LANGS) for (const units of [[3], [1, 14], levels(l).at(-1).units]) {
    grade(l, [...ITEMS[l].values()].find((it) => it.unit === 0).id, true); // estudado, mas fora do filtro
    state[l].duel.units = units;
    const q = duelQuestions(l, 2);
    assert.equal(q.length, available(l, units, ROUNDS)); assert.ok(q.length >= 6);
    assert.ok(q.every((x) => units.includes(x.it.unit)));
    assert.equal(new Set(q.map((x) => x.it.id + x.field)).size, q.length);
  }
  assert.deepEqual(cleanUnits("it", [3, 3, -1, 99, "2", 1]), [1, 3]);
  assert.deepEqual(cleanUnits("ja", [...DATA.ja.units.keys()]), []);
  assert.equal(scopeLabel("it", levels("it")[0].units), "nível A1");
  assert.equal(scopeLabel("it", []), "todos os tópicos");
  replaceState(null);
});

test("sem nada estudado o duelo já funciona, com o começo do curso", () => {
  for (const l of LANGS) {
    const q = duelQuestions(l), start = DATA[l].units.slice(0, 2).flatMap((u) => (DATA[l].grammarOnly ? u.sents : u.items));
    assert.equal(new Set(q.map((x) => x.it.id)).size, ROUNDS);
    assert.ok(q.every((x) => start.includes(x.it) && x.opts.filter((o) => o.ok).length === 1));
  }
});

test("com pouco estudado, tudo o que foi estudado entra e o resto completa", () => {
  const known = [...DATA.ja.units[0].items];
  known.forEach((it) => grade("ja", it.id, true));
  grade("ja", "c:あ", true);
  const q = duelQuestions("ja");
  assert.equal(new Set(q.map((x) => x.it.id)).size, ROUNDS);
  assert.ok(known.every((it) => q.some((x) => x.it === it)) && q.every((x) => x.it.type === "word" && x.opts.filter((o) => o.ok).length === 1));
});

test("só a vitória avança, e o progresso sobrevive ao backup", () => {
  assert.equal(recordDuel("ja", 0, 10, 12), "loss");
  assert.equal(recordDuel("ja", 0, 12, 12), "draw");
  assert.equal(rivalIndex("ja"), 0);
  for (let i = 0; i < 7; i++) recordDuel("ja", rivalIndex("ja"), 20, 5);
  assert.equal(state.ja.duel.level, 5);
  assert.equal(rivalIndex("ja"), 4);
  assert.deepEqual(cleanState(JSON.parse(JSON.stringify(state))).ja.duel, state.ja.duel);
  assert.deepEqual([state.ja.duel.wins, state.ja.duel.losses], [7, 1]);
  const bad = { level: 99, wins: "x", mem: [{ "w:nada": 2, [DATA.ja.units[0].items[0].id]: 9 }], form: [[1, 2], ["<b>", 3], 7] };
  assert.deepEqual(cleanState({ ja: { duel: bad } }).ja.duel, { level: 0, wins: 0, losses: 0, mem: [{}, {}, {}, {}, {}], form: [[1, 2]], units: [] });
});
