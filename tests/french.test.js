import test from "node:test";
import assert from "node:assert/strict";
import { DATA, ITEMS, fillOk, frSound } from "../src/core.js";
import { buildOk, grammarPlan } from "../src/exercises.js";
import { duelQuestions } from "../src/duel-rules.js";
import { cellSpeech, grammarParts, tableParts } from "../src/explain.js";
import { checkTranslation } from "../src/translate.js";
import { cell, heardReason, reason, rich } from "../src/why.js";

const units = DATA.fr.units, sents = units.flatMap((u) => u.sents);
const find = (w) => { const s = sents.find((x) => x.w.startsWith(w)); assert.ok(s, w); return s; };

test("45 temas de francês, do A1 ao C1, completos e sem frase repetida", () => {
  assert.equal(units.length, 45);
  const order = ["A1", "A2", "B1", "B2", "C1"], seen = units.map((u) => order.indexOf(u.level));
  assert.deepEqual(seen, [...seen].sort());
  assert.deepEqual([...new Set(seen)], [0, 1, 2, 3, 4]);
  for (const u of units) {
    assert.equal(u.sents.length, 6, u.title);
    assert.ok(u.grammar.more.length >= 3, u.title);
    for (const t of [u.grammar.body, ...u.grammar.more.flat()]) assert.equal(t.split("*").length % 2, 1, t);
    for (const row of u.grammar.table) assert.equal(row.length, u.grammar.table[0].length, u.title);
    assert.ok(grammarParts("fr", u.grammar).every((p) => p.text && !p.text.includes("*")));
  }
  assert.equal(ITEMS.fr.size, sents.length, "há frases repetidas");
});

test("francês: cada lacuna tem uma resposta certa, dica e motivo", () => {
  const upper = (x) => /^\p{Lu}/u.test(x);
  for (const s of sents) {
    const right = s.tokens[s.gap];
    assert.ok(right && s.hint && s.why.length > 20 && s.why.split("*").length % 2 === 1, s.w);
    assert.equal(s.wrong.length, 2, s.w);
    assert.equal(new Set([right, ...s.wrong].map((x) => x.toLowerCase())).size, 3, s.w);
    for (const w of s.wrong) { assert.ok(!fillOk(s, w), `${s.w}: ${w} seria aceito`); assert.equal(upper(w), upper(right), `maiúscula: ${s.w}`); }
    assert.ok(fillOk(s, right) && buildOk(s, s.tokens), s.w);
    assert.ok(/^[\p{Script=Latin}\d' ,-]+[.?!]$/u.test(s.w) && !/' | {2}|\?\?/.test(s.w), s.w);
  }
  units.forEach((_, i) => assert.equal(grammarPlan("fr", i, false, 0).length, 10));
  assert.equal(duelQuestions("fr").length, 10);
});

test("francês: tradução aceita hífen e oe, e explica artigo, acento e preposição", () => {
  const fr = (w, t) => checkTranslation(find(w), t);
  assert.ok(fr("Que ferais-tu", "que ferais tu à ma place ?").ok);
  assert.ok(fr("Mes sœurs", "mes soeurs sont heureuses").ok);
  assert.ok(fr("J'ai deux", "J’ai deux frères").ok);
  assert.ok(!fr("Où est", "ou est la gare").ok);
  assert.ok(!fr("Je suis brés", "suis brésilien").ok, "o pronome é obrigatório");
  assert.match(fr("La voiture", "Le voiture est rouge").notes[0], /Artigo/);
  assert.match(fr("J'habite au", "J'habite en Brésil").notes[0], /Preposição/);
  assert.match(fr("Les enfants dor", "Les enfants dorment deja").notes[0], /Acento/);
  assert.match(reason(find("Je suis brés"), { built: ["Je", "brésilien", "suis"] }), /depois vem \*suis\*/);
});

test("francês: tabelas e voz", () => {
  const t = (title) => units.find((u) => u.title.startsWith(title)).grammar.table;
  assert.equal(tableParts("fr", t("Avoir"))[0].text, "avoir: j'ai, tu as, il a, nous avons, vous avez, ils ont");
  assert.match(tableParts("fr", t("Subjuntivo presente"))[2].text, /^avoir: que j'aie, que tu aies, qu'il ait/);
  assert.equal(cellSpeech(t("Negação"), 1, 0), "ne pas");
  assert.equal(cellSpeech(t("Negação"), 1, 1), "");
  const pt = /masc|fem\.|sozinho|definido|partitivo|objeto|quantidade|passado|sujeito|[ãõ]|\+|…/;
  for (const u of units) for (const p of tableParts("fr", u.grammar.table)) assert.ok(p.text && !pt.test(p.text), `${u.title}: ${p.text}`);
  assert.match(cell("fr", "nous"), /nós/);
  assert.ok(!rich("fr", "*la casa*, *sto bene*", new Set()).includes("tr"), "glossário italiano não vale aqui");
  assert.equal(frSound("vert"), frSound("verre"));
  assert.notEqual(frSound("petit"), frSound("petite"));
  assert.equal(heardReason("elle", "ele", "fr"), "");
});
