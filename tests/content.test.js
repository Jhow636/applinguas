import test from "node:test";
import assert from "node:assert/strict";
import { DATA, ITEMS } from "../src/core.js";

const units = (l) => DATA[l].units;

test("cada idioma tem 16 unidades completas", () => {
  for (const l of ["ja", "ru"]) {
    assert.equal(units(l).length, 16);
    for (const u of units(l)) {
      assert.ok(u.items.length >= 8 && u.sents.length >= 3 && u.grammar.title && u.grammar.body, u.title);
      for (const s of u.sents) assert.ok(s.tokens[s.gap] && !s.wrong.includes(s.tokens[s.gap]), s.w);
    }
    const meanings = units(l).flatMap((u) => u.items.map((i) => i.ans));
    assert.deepEqual(meanings.filter((m, i) => meanings.indexOf(m) !== i), [], "traduções repetidas");
  }
});

test("russo: toda palavra com mais de uma sílaba tem uma única tônica, e só há cirílico", () => {
  const check = (text) => {
    for (const w of text.normalize("NFD").replace(/и\u0306/g, "й").replace(/е\u0308/g, "ё").split(/[\s|.?!-]+/).filter(Boolean)) {
      const vowels = (w.match(/[аеёиоуыэюя]/gi) || []).length, marks = (w.match(/\u0301|ё/gi) || []).length;
      assert.ok(/^[а-яё\u0301]+$/i.test(w), `letra estranha em ${w}`);
      if (vowels > 1) assert.equal(marks, 1, w);
      assert.ok(!/[^аеиоуыэюя]\u0301/i.test(w), `acento fora de vogal em ${w}`);
    }
  };
  for (const u of units("ru")) {
    u.items.forEach((i) => check(i.w));
    u.sents.forEach((s) => { if (!s.w.includes("по-ру")) check(s.w); s.wrong.forEach(check); });
  }
});

test("japonês: a leitura em kana bate com as letras latinas", () => {
  const K = {};
  for (const g of DATA.ja.scripts[0].groups) for (const c of g.items) K[c.w] = c.r;
  const romaji = (kana) => {
    const h = kana.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
    let out = "", double = false;
    for (const c of h) {
      if (c === "っ") { double = true; continue; }
      if ("ゃゅょ".includes(c)) {
        out = out.slice(0, -1) + (/(sh|ch|j)i$/.test(out) ? "" : "y") + { ゃ: "a", ゅ: "u", ょ: "o" }[c];
        continue;
      }
      const r = K[c];
      assert.ok(r, `kana desconhecido ${c} em ${kana}`);
      out += (double ? r[0] : "") + r;
      double = false;
    }
    return out;
  };
  // は com som de wa só aparece nos cumprimentos.
  for (const i of ITEMS.ja.values()) if (i.type === "word" && !["こんにちは", "こんばんは"].includes(i.w))
    assert.equal(romaji(i.k), i.r.replace(/ /g, ""), i.w);
});
