import test from "node:test";
import assert from "node:assert/strict";
import { DATA, ITEMS, fillOk, grade, state } from "../src/core.js";
import { buildOk, grammarPlan, reviewPlan } from "../src/exercises.js";
import { duelQuestions, studied } from "../src/duel-rules.js";

const units = DATA.it.units, sents = units.flatMap((u) => u.sents);
const tail = (s) => (s.match(/[,?!.]$/) || [""])[0];

test("50 temas, do A1 ao C1, em ordem e com 6 frases cada", () => {
  assert.equal(units.length, 50);
  const order = ["A1", "A2", "B1", "B2", "C1"], seen = units.map((u) => order.indexOf(u.level));
  assert.deepEqual(seen, [...seen].sort());
  assert.deepEqual([...new Set(seen)], [0, 1, 2, 3, 4]);
  for (const u of units) {
    assert.equal(u.sents.length, 6, u.title);
    assert.ok(u.grammar.body.length > 100, u.title);
    for (const row of u.grammar.table || []) assert.equal(row.length, u.grammar.table[0].length, u.title);
  }
  assert.equal(ITEMS.it.size, sents.length, "há frases repetidas");
});

test("cada lacuna tem uma resposta, dica e opções que não se entregam pela pontuação", () => {
  for (const s of sents) {
    const right = s.tokens[s.gap];
    assert.ok(right && s.hint, s.w);
    assert.equal(s.wrong.length, 2, s.w);
    assert.equal(new Set([right, ...s.wrong].map((x) => x.toLowerCase())).size, 3, s.w);
    for (const w of s.wrong) { assert.equal(tail(w), tail(right), s.w); assert.ok(!fillOk(s, w), `${s.w}: ${w} seria aceito`); }
    for (const w of s.wrong) assert.equal(w[0] === w[0].toUpperCase() && /\p{L}/u.test(w[0]), right[0] === right[0].toUpperCase() && /\p{L}/u.test(right[0]), `maiúscula: ${s.w}`);
    assert.ok(fillOk(s, right) && buildOk(s, s.tokens), s.w);
    assert.ok(/^[\p{Script=Latin}\d' ,?]+[.?!]$/u.test(s.w), s.w);
    assert.ok(!/(?<!po)' | {2}|\?\?/.test(s.w), s.w);
  }
});

test("digitação: aceita apóstrofo do iPhone, è como e', é por è, mas exige o acento", () => {
  const find = (w) => sents.find((s) => s.w.startsWith(w));
  const lei = find("Lei è una");
  for (const t of ["è", "È ", "é", "e'", "e’"]) assert.ok(fillOk(lei, t), t);
  assert.ok(!fillOk(lei, "e"));
  assert.ok(fillOk(find("C'è un bar"), "c’è"));
  assert.ok(fillOk(find("Benché piova"), "piova"));
  assert.ok(fillOk(find("Parto tra"), "fra"));
  assert.ok(!fillOk(find("Noi verremmo"), "verremo"));
});

test("lições, revisão e duelo de italiano", () => {
  units.forEach((u, i) => {
    assert.deepEqual(grammarPlan("it", i, false, 0).map((e) => e.t), ["grammar", ...Array(6).fill("gap"), ...Array(3).fill("build")]);
    assert.deepEqual(grammarPlan("it", i, false, 1).map((e) => e.t), [...Array(6).fill("fill"), ...Array(3).fill("build")]);
  });
  for (const s of sents.slice(0, 12)) grade("it", s.id, true);
  assert.equal(studied("it").length, 12);
  const q = duelQuestions("it");
  assert.equal(new Set(q.map((x) => x.it.id)).size, 10);
  assert.ok(q.every((x) => x.field === "gap" && x.opts.length === 3));
  assert.ok(reviewPlan(studied("it"), true).every((e) => ["gap", "fill"].includes(e.t)));
  assert.ok(state.it.srs);
});
