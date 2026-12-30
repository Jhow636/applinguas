import test from "node:test";
import assert from "node:assert/strict";
import { DATA, LANGS, joinTokens } from "../src/core.js";
import { gapParts, speechParts } from "../src/explain.js";

const show = (lang, body) => speechParts(lang, body).map((p) => `${p.lang}:${p.text}`);

test("a explicação é dividida entre a voz em português e a da língua estudada", () => {
  assert.deepEqual(show("ja", "は marca o assunto. Troque です por じゃないです."), ["ja:は", "pt:marca o assunto.", "pt:Troque", "ja:です", "pt:por", "ja:じゃないです."]);
  assert.deepEqual(show("it", "Não use non: ho fame, ho vent'anni. A casa é bonita."), ["pt:Não use", "it:non: ho fame, ho vent'anni.", "pt:A casa é bonita."]);
  assert.deepEqual(show("it", "Diga vado a casa e veja “eu vou”."), ["pt:Diga", "it:vado a casa e", "pt:veja eu vou ."]);
});

test("a pergunta com lacuna é lida sem a resposta", () => {
  const it = DATA.it.units[0].sents[5];
  assert.deepEqual(gapParts(it, joinTokens).map((p) => p.text), ["I ragazzi non", "italiani"]);
  for (const l of LANGS) for (const u of DATA[l].units) for (const s of u.sents) {
    const parts = gapParts(s, joinTokens);
    assert.ok(parts.length >= 1, s.w);
    assert.equal(parts.map((p) => p.text).join("").replace(/\s/g, "").length, s.tokens.filter((_, i) => i !== s.gap).join("").replace(/\s/g, "").length, s.w);
  }
});

test("nenhuma palavra da explicação se perde, e toda explicação tem as duas vozes", () => {
  const letters = (s) => s.replace(/[^\p{L}]/gu, "");
  for (const l of LANGS) for (const u of DATA[l].units) {
    const parts = speechParts(l, u.grammar.body);
    assert.equal(letters(parts.map((p) => p.text).join("")), letters(u.grammar.body), u.title);
    assert.ok(parts.some((p) => p.lang === "pt"), u.title);
    if (l === "it") assert.ok(parts.some((p) => p.lang === "it"), u.title);
    assert.ok(parts.every((p) => letters(p.text)), u.title);
  }
});
