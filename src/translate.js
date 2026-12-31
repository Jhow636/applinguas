// Corrige uma tradução digitada livremente e explica as diferenças. Não toca na tela.
import { DATA, ITEMS, plain, similarity } from "./core.js";

const strip = (w) => w.normalize("NFD").replace(/[\u0300-\u036f']/g, "");
const wordsOf = (t, lang) => (lang === "fr" ? t.replace(/œ/gi, "oe").replace(/-/g, " ") : t).toLowerCase().normalize("NFC").replace(/[\u2018\u2019`´]/g, "'").replace(/[.,?!;:"“”«»…()]/g, " ")
  .replace(/'(?=\p{L})/gu, "' ").trim().split(/\s+/).filter(Boolean);

/* ---------- Comparação palavra a palavra ---------- */
// Alinha o que a pessoa escreveu (a) com o modelo (b). Cada passo: { u: palavra dela, m: palavra do modelo, at }.
export function align(a, b, same = (x, y) => x === y, soft = (x, y) => strip(x) === strip(y)) {
  const cost = (x, y) => (same(x, y) ? 0 : soft(x, y) ? 0.3 : similarity(x, y) >= 0.5 ? 0.9 : 1.3);
  const t = [...Array(a.length + 1)].map((_, i) => [...Array(b.length + 1)].map((_, j) => (i && j ? 0 : i + j)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    t[i][j] = Math.min(t[i - 1][j] + 1, t[i][j - 1] + 1, t[i - 1][j - 1] + cost(a[i - 1], b[j - 1]));
  const out = [];
  for (let i = a.length, j = b.length; i || j;) {
    if (i && j && Math.abs(t[i][j] - t[i - 1][j - 1] - cost(a[i - 1], b[j - 1])) < 1e-9) { i--; j--; if (!same(a[i], b[j])) out.unshift({ u: a[i], m: b[j], at: j, soft: soft(a[i], b[j]) }); }
    else if (i && t[i][j] === t[i - 1][j] + 1) out.unshift({ u: a[--i], at: j, from: i });
    else out.unshift({ m: b[--j], at: j });
  }
  return { steps: out, cost: t[a.length][b.length] };
}

/* ---------- Italiano ---------- */
const PAIRS = { it: new Set(["e", "si", "la", "da", "ne", "se", "te", "li", "di"]), fr: new Set(["a", "ou", "la", "sur", "du", "des"]) }; // com e sem acento são palavras diferentes
const CLITIC = new Set("non mi ti si ci vi lo la l' li le gli ne".split(" "));
const FITS = {
  io: /^(?!.*(mo|te|no)$).*(o|ò|ei|ii|i)$|sia|abbia|vada/, tu: /(i|sia|abbia|vada|torni)$/, noi: /mo$/, voi: /te$/,
  lui: /[aeiòàèìù]$/, lei: /[aeiòàèìù]$/, loro: /no$/,
};
// O pronome sujeito é opcional, mas só se combinar com o verbo: “tu ho” continua errado.
function freePronoun(step, a) {
  if (step.u && step.m) return false;
  const w = step.u || step.m;
  if (!FITS[w]) return false;
  if (step.m) return true;
  let i = step.from + 1;
  while (CLITIC.has(a[i])) i++;
  return !!a[i] && FITS[w].test(a[i]);
}

const ARTICLE = { it: {
  il: "vem antes de masculino singular com consoante comum", lo: "vem antes de masculino singular com s + consoante, z, gn, ps ou y", "l'": "vem antes de vogal, no singular",
  la: "vem antes de feminino singular com consoante", i: "vem antes de masculino plural com consoante comum", gli: "vem antes de masculino plural com vogal, z ou s + consoante", le: "vem antes de feminino plural",
  un: "vem antes de masculino singular, sem apóstrofo", uno: "vem antes de masculino com s + consoante, z, gn, ps ou y", una: "vem antes de feminino com consoante", "un'": "vem antes de feminino com vogal, com apóstrofo",
}, fr: {
  le: "vem antes de masculino singular com consoante", la: "vem antes de feminino singular com consoante", "l'": "vem antes de vogal ou h mudo, no singular", les: "vem antes de plural",
  un: "vem antes de masculino singular", une: "vem antes de feminino singular", des: "vem antes de plural, quando não se diz quais",
} };
const PREP = { it: new Set("di a da in con su per tra fra del dello dell' della dei degli delle al allo all' alla ai agli alle dal dallo dall' dalla dai dagli dalle nel nello nell' nella nei negli nelle sul sullo sull' sulla sui sugli sulle".split(" ")), fr: new Set("à au aux en dans de du d' chez sur sous pour par avec depuis pendant".split(" ")) };
const q = (w) => `*${w}*`;

function note(lang, { u, m, soft }) {
  const art = ARTICLE[lang];
  if (u && m) {
    if (soft) return `Acento: escreva ${q(m)}, e não ${q(u)}.`;
    if (art?.[m] && art[u]) return `Artigo: use ${q(m)}, que ${art[m]}, e não ${q(u)}.`;
    if (PREP[lang]?.has(m) && PREP[lang].has(u)) return `Preposição: aqui é ${q(m)}, e não ${q(u)}.`;
    if (strip(u).slice(0, 3) === strip(m).slice(0, 3) && similarity(u, m) >= 0.5) return `Forma: você escreveu ${q(u)}; aqui a forma certa é ${q(m)}.`;
    return `No lugar de ${q(u)}, use ${q(m)}.`;
  }
  if (m) return art?.[m] ? `Faltou o artigo ${q(m)}.` : `Faltou ${q(m)}.`;
  return `Sobrou ${q(u)}.`;
}

/* ---------- Japonês ---------- */
const fold = (r) => r.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "").replace(/wo/g, "o").replace(/ha/g, "wa").replace(/he/g, "e").replace(/du/g, "zu").replace(/tch/g, "cch")
  .replace(/ou/g, "o").replace(/([aiueo])\1+/g, "$1");
let kana, kanji;
function setup() {
  kana = Object.fromEntries(DATA.ja.scripts[0].groups.flatMap((g) => g.chars.map((c) => [c.w, c.r])));
  const map = new Map([["何時", "なんじ"], ["何", "なに"], ["日本語", "にほんご"], ["来ま", "きま"],
    // Leituras que só aparecem nas frases.
    ..."本ほん 上うえ 今日本きょうほん 日本にほん 今日きょう 二人ふたり 一匹いっぴき 三人さんにん 四人よにん 二つふたつ 痛いた 好す 乗の 一緒いっしょ 晩ご飯ばんごはん 七時しちじ 撮と 写真しゃしん".split(" ").map((x) => { const n = { 二つふたつ: 2, 晩ご飯ばんごはん: 3 }[x] || x.match(/^[^ぁ-ゖ]+/)[0].length; return [x.slice(0, n), x.slice(n)]; })]);
  for (const it of ITEMS.ja.values()) if (it.type === "word" && it.k !== it.w) {
    let w = it.w, k = it.k; // 食べる / たべる → 食 = た
    while (w.length > 1 && k.length > 1 && w.at(-1) === k.at(-1)) { w = w.slice(0, -1); k = k.slice(0, -1); }
    if (!map.has(w)) map.set(w, k);
    map.set(it.w, it.k);
  }
  kanji = [...map].sort((a, b) => b[0].length - a[0].length);
}
function toKana(text) {
  if (!kana) setup();
  let t = text;
  for (const [w, k] of kanji) t = t.replaceAll(w, k);
  return t.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}
export function romaji(text) {
  const t = toKana(text);
  let out = "", twice = false;
  for (const c of t) {
    if (c === "っ") { twice = true; continue; }
    if ("ゃゅょ".includes(c)) { out = out.replace(/(sh|ch|j)i$/, "$1").replace(/([a-z])i$/, "$1y") + { ゃ: "a", ゅ: "u", ょ: "o" }[c]; continue; }
    let r = kana[c] ?? (/[a-z]/i.test(c) ? c : "");
    if (twice) { r = r[0] + r; twice = false; }
    out += r;
  }
  return fold(out);
}
export const PARTICLE = { は: "marca o assunto da frase", を: "marca o alvo da ação", に: "marca destino, tempo ou onde algo está", で: "marca o lugar da ação ou o meio", の: "liga o dono à coisa", か: "faz a pergunta", が: "marca quem faz ou o que existe", と: "significa “com” ou “e”", も: "significa “também”", へ: "marca a direção", から: "significa “a partir de” ou “porque”", まで: "significa “até”" };

function japanese(s, text) {
  const mine = romaji(text), refs = [s.r, ...s.orders].map((x) => (/[a-z]/i.test(x) ? fold(x) : romaji(x)));
  const bare = (x) => x.replace(/^watashiwa/, "");
  if (mine && refs.some((r) => r === mine || bare(r) === bare(mine))) return { ok: true, notes: [] };
  if (plain(text) === plain(s.w)) return { ok: true, notes: [] };
  // Em letras latinas, compara palavra por palavra. Em kana ou kanji, procura cada bloco da frase na ordem.
  if (!/[\u3040-\u30ff\u3400-\u9fff]/.test(text)) {
    const { steps } = align(wordsOf(text), wordsOf(s.r), (x, y) => fold(x) === fold(y));
    return { ok: false, notes: steps.length > 4 ? [...steps.slice(0, 3).map((x) => note("ja", x)), "Há outras diferenças: compare com a frase correta."] : steps.map((x) => note("ja", x)) };
  }
  const notes = [], whole = toKana(text);
  let from = 0, order = false;
  for (const t of s.tokens) {
    const r = toKana(t), at = whole.indexOf(r, from);
    if (at >= 0) from = at + r.length;
    else if (whole.includes(r)) order = true;
    else notes.push(`Faltou ou mudou ${q(t)}${PARTICLE[t] ? `, que ${PARTICLE[t]}` : ""}.`);
  }
  if (order || !notes.length) notes.push(notes.length || !order ? "Confira também se não sobrou nada e se cada partícula vem logo depois da palavra que ela marca." : "A ordem é outra: em japonês, o verbo fecha a frase e cada partícula vem logo depois da palavra que ela marca.");
  return { ok: false, notes: notes.slice(0, 4) };
}

/* ---------- Correção ---------- */
export function checkTranslation(s, text) {
  if (s.lang === "ja") return japanese(s, text);
  const latin = s.lang === "ru" && /[a-z]/i.test(text), ru = s.lang === "ru";
  const refs = latin ? [s.r] : [s.w, ...s.orders, ...s.also.map((x) => s.tokens.map((t, i) => (i === s.gap ? x : t)).join(" "))];
  const same = ru ? (x, y) => plain(x) === plain(y) : undefined;
  const a = wordsOf(text, s.lang);
  const best = refs.map((r) => { const b = wordsOf(r, s.lang); return { b, ...align(a, b, same) }; }).map((r) => {
    const steps = s.lang !== "it" ? r.steps : r.steps.filter((x) => !freePronoun(x, a));
    return { ...r, steps, hard: steps.filter((x) => !x.soft || PAIRS[s.lang]?.has(strip(x.m))) };
  }).sort((x, y) => x.hard.length - y.hard.length || x.cost - y.cost)[0];
  if (!best.hard.length) return { ok: true, notes: best.steps.map((x) => note(s.lang, x)) };
  const sorted = (l) => l.map((w) => (ru ? plain(w) : w)).sort().join(" ");
  if (sorted(a) === sorted(best.b)) return { ok: false, notes: ["As palavras estão certas, mas a ordem é outra."] };
  const notes = best.steps.map((x) => note(s.lang, x));
  return { ok: false, notes: notes.length > 4 ? [...notes.slice(0, 3), "Há outras diferenças: compare com a frase correta."] : notes };
}
