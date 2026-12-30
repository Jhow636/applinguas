import test from "node:test";
import assert from "node:assert/strict";
import { DATA, LANGS, cleanState } from "../src/core.js";
import { freePlan, soundPlan } from "../src/exercises.js";
import { cellSpeech, grammarParts, tableParts } from "../src/explain.js";
import { CELLS, PHRASES } from "../src/gloss-it.js";
import { checkTranslation, romaji } from "../src/translate.js";
import { heardReason, mistake, reason, rich } from "../src/why.js";

const sents = (l) => DATA[l].units.flatMap((u) => u.sents);
const find = (l, w) => sents(l).find((s) => s.w.startsWith(w));
const it = (w, typed) => checkTranslation(find("it", w), typed);

test("a frase do curso é aceita nas três línguas, com ou sem pontuação", () => {
  for (const l of LANGS) for (const s of sents(l)) {
    for (const t of [s.w, s.w.toLowerCase().replace(/[.?!。]$/, "")]) assert.deepEqual(checkTranslation(s, t), { ok: true, notes: [] }, `${s.w} <- ${t}`);
    if (s.r) assert.ok(checkTranslation(s, s.r).ok, `${s.w} <- ${s.r}`);
    assert.ok(!checkTranslation(s, "xyz").ok);
  }
});

test("japonês em kana dá a mesma leitura do kanji", () => {
  const bad = sents("ja").filter((s) => romaji(s.w) !== romaji(s.r)).map((s) => `${s.w}: ${romaji(s.w)} / ${romaji(s.r)}`);
  assert.deepEqual(bad, []);
  assert.ok(checkTranslation(find("ja", "私は学生"), "わたしはがくせいです").ok);
  assert.ok(checkTranslation(find("ja", "私は学生"), "学生です").ok);
  assert.match(checkTranslation(find("ja", "水を飲みます"), "mizu ni nomimasu").notes[0], /\*ni\*, use \*o\*/);
  assert.match(checkTranslation(find("ja", "水を飲みます"), "飲みます水を").notes[0], /ordem/);
  const r = checkTranslation(find("ja", "水を飲みます"), "水に飲みます");
  assert.ok(!r.ok && /\*を\*, que marca o alvo/.test(r.notes[0]), r.notes[0]);
});

test("italiano: pronome opcional, acento, artigo, preposição e ordem", () => {
  assert.ok(it("Io vado a scuola", "Vado a scuola").ok);
  assert.ok(it("Vado a Roma", "Io vado a Roma").ok);
  assert.ok(!it("Vado a Roma", "Tu vado a Roma").ok);
  assert.ok(!it("Io ho due", "Tu ho due fratelli").ok);
  assert.ok(!it("Lei è una", "Lei e una mia amica").ok);
  const accent = it("Vorrei due caff", "vorrei due caffe");
  assert.ok(accent.ok && /Acento/.test(accent.notes[0]));
  assert.match(it("Lo studente", "Il studente legge").notes[0], /Artigo: use \*lo\*/);
  assert.match(it("Vado a Roma", "Vado in Roma").notes[0], /Preposição: aqui é \*a\*/);
  assert.match(it("Non mangio mai", "Mai non mangio carne").notes[0], /ordem/);
  assert.match(it("Tu sei di Roma", "Tu è di Roma").notes[0], /\*sei\*/);
  assert.ok(it("Parto tra", "Parto fra due giorni").ok);
});

test("todo erro em italiano tem motivo próprio, e nas outras línguas a regra do tópico", () => {
  for (const s of sents("it")) assert.ok(s.why.length > 20 && s.why.split("*").length % 2 === 1, s.w);
  for (const l of LANGS) for (const s of sents(l)) for (const w of s.wrong) {
    const why = reason(s, { field: "gap", pick: w });
    assert.ok(why.length > 20, s.w);
    const html = mistake(s, { field: "gap", pick: w }, s.w);
    assert.ok(!html.includes("undefined") && !html.includes("*") && html.includes("Motivo"), html);
  }
  assert.match(reason(find("ja", "私は学生"), { field: "gap", pick: "を" }), /alvo da ação/);
  const [a, b] = DATA.ru.units[3].items;
  assert.match(reason(a, { field: "ans", pick: b.ans }), new RegExp(b.w));
  const s = find("it", "Io sono bras");
  assert.match(reason(s, { built: ["Io", "brasiliano", "sono"] }), /Até \*io\* estava certo; depois vem \*sono\*/);
});

test("explicações de italiano: aprofundadas, com exemplos traduzidos e lidas pela voz certa", () => {
  for (const u of DATA.it.units) {
    assert.ok(u.grammar.more.length >= 3, u.title);
    for (const [t, x] of u.grammar.more) assert.ok(t && x.split("*").length % 2 === 1, x);
    const parts = grammarParts("it", u.grammar);
    assert.ok(parts.every((p) => p.text && !p.text.includes("*")));
  }
  for (const m of [PHRASES, CELLS]) for (const [k, v] of m) assert.ok(k && v && k === k.toLowerCase(), `${k} = ${v}`);
  assert.equal(rich("it", "Diga *sto bene* e *sto bene*.", new Set()), 'Diga <i lang="it">sto bene</i> <span class="tr">(estou bem)</span> e <i lang="it">sto bene</i>.');
  assert.ok(!rich("it", "*ho sete* (sede)", new Set()).includes("tr"));
  assert.match(rich("it", "Sono usam avere: ho fame, ho vent'anni.", new Set()), /ho fame<\/i> <span class="tr">\(estou com fome\)/);
});

test("sessões de pronúncia e de tradução", () => {
  assert.equal(DATA.it.sounds.length, 15);
  for (const l of LANGS) DATA[l].sounds.forEach((s, i) => {
    const kinds = soundPlan(l, i, true).map((e) => e.t);
    assert.equal(kinds[0], "sound"); assert.equal(kinds.at(-1), "say");
    assert.ok(!soundPlan(l, i, false).some((e) => e.t === "ear"));
    for (const e of soundPlan(l, i, true)) if (e.opts) { assert.equal(e.opts.filter((o) => o.ok).length, 1); assert.equal(new Set(e.opts.map((o) => o.label)).size, e.opts.length); }
  });
  assert.equal(freePlan("it", [3], 8).length, 6);
  assert.ok(freePlan("it", [], 8).every((e) => e.it.unit <= 1));
  assert.match(heardReason("palla", "pala"), /consoante dupla/);
  assert.match(heardReason("libro", "libri"), /vogal final/);
  const c = cleanState({ it: { free: { units: [2, 99, "x"] }, done: { "p-3": 1, "p-x": 1 } } });
  assert.deepEqual([c.it.free.units, Object.keys(c.it.done)], [[2], ["p-3"]]);
});

test("tabelas: só o italiano é falado, e a conjugação vai com o pronome", () => {
  const t = (i) => DATA.it.units[i].grammar.table;
  assert.equal(tableParts("it", t(0))[0].text, "essere: io sono, tu sei, lui è, noi siamo, voi siete, loro sono");
  assert.equal(tableParts("it", t(3))[1].text, "lo zaino, gli zaini");
  assert.equal(cellSpeech(t(0), 0, 0), "");
  assert.equal(cellSpeech(t(39), 1, 0), "Credo che");
  for (const u of DATA.it.units) if (u.grammar.table) for (const p of tableParts("it", u.grammar.table)) assert.ok(p.text && !/undefined|masc|fem\.|…|\+/.test(p.text), p.text);
});
