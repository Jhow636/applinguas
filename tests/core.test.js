import test from "node:test";
import assert from "node:assert/strict";
import { DATA, ITEMS, LANGS, state, grade, isDue, typedOk, similarity, cleanState, addDays, dayKey, streak } from "../src/core.js";
import { studyPlan, grammarPlan, reviewPlan, buildOk } from "../src/exercises.js";

const word = (lang, w) => [...ITEMS[lang].values()].find((x) => x.type === "word" && x.w.normalize("NFD").replace(/\u0301/g, "") === w.normalize("NFD"));

test("conteúdo não tem itens repetidos nem campos vazios", () => {
  for (const l of LANGS) {
    const words = DATA[l].units.flatMap((u) => u.items);
    const chars = DATA[l].scripts.flatMap((s) => s.groups.flatMap((g) => g.items));
    if (!DATA[l].grammarOnly) assert.equal(ITEMS[l].size, words.length + chars.length);
    for (const it of [...words, ...chars]) assert.ok(it.w && it.r && it.ans, JSON.stringify(it));
  }
  assert.equal(DATA.ru.scripts[0].groups.flatMap((g) => g.items).length, 33);
  assert.equal(DATA.ja.scripts[1].groups[0].items[0].w, "ア");
});

test("todo exercício de escolha tem exatamente uma resposta certa", () => {
  for (const l of LANGS) for (const voice of [true, false]) {
    const all = [...ITEMS[l].values()];
    const ex = [...(DATA[l].grammarOnly ? [] : studyPlan(all, voice)), ...reviewPlan(all, voice), ...DATA[l].units.flatMap((_, i) => grammarPlan(l, i, voice))];
    for (const e of ex.filter((x) => x.opts)) {
      assert.equal(e.opts.filter((o) => o.ok).length, 1);
      assert.equal(new Set(e.opts.map((o) => o.label)).size, e.opts.length, e.it.w);
      assert.ok(e.opts.length >= 3);
    }
    for (const e of ex.filter((x) => x.t === "build")) assert.ok(buildOk(e.it, e.it.tokens));
  }
});

test("ordens alternativas usam os mesmos blocos", () => {
  for (const l of LANGS) for (const s of DATA[l].units.flatMap((u) => u.sents)) {
    const key = (x) => x.toLowerCase().split(" ").sort().join(" ");
    for (const o of s.orders) assert.equal(key(o), key(s.tokens.join(" ")));
  }
});

test("respostas digitadas", () => {
  const arigatou = word("ja", "ありがとう");
  for (const t of ["arigatou", "Arigato", "arigatō", "ありがとう"]) assert.ok(typedOk(arigatou, t), t);
  assert.ok(!typedOk(arigatou, "arigata"));
  const ru = word("ru", "хороший");
  for (const t of ["хороший", "Хоро\u0301ший", "khoroshiy"]) assert.ok(typedOk(ru, t), t);
  assert.ok(!typedOk(ru, "хороши"));
  assert.ok(typedOk(word("ru", "дешёвый"), "дешевый"));
  assert.ok(!typedOk(ru, " "));
});

test("repetição espaçada aumenta com acertos e volta após erro", () => {
  const id = word("ja", "水").id, steps = [];
  for (let i = 0; i < 4; i++) { grade("ja", id, true); steps.push(state.ja.srs[id].ivl); }
  assert.deepEqual(steps.slice(0, 2), [1, 3]);
  assert.ok(steps[3] > steps[2] && steps[2] > 3);
  assert.ok(!isDue("ja", id));
  grade("ja", id, false);
  assert.ok(isDue("ja", id));
});

test("sequência conta dias seguidos", () => {
  state.days = { [dayKey(addDays(-1))]: 5, [dayKey(addDays(-2))]: 5, [dayKey(addDays(-4))]: 5 };
  assert.equal(streak(), 2);
  state.days[dayKey()] = 5;
  assert.equal(streak(), 3);
});

test("semelhança e backup inválido", () => {
  assert.equal(similarity("Приве\u0301т!", "привет"), 1);
  assert.ok(similarity("привет", "ответ") < 0.7);
  const s = cleanState({ lang: "<b>", days: { x: 1 }, ja: { srs: { "w:nada": { due: 1, ivl: 1, ease: 1 } } } });
  assert.equal(s.lang, "ja");
  assert.deepEqual([s.days, s.ja.srs], [{}, {}]);
});
