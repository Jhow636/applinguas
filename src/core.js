// Estado salvo, repetição espaçada, comparação de respostas.
import { DATA } from "./data.js";
import "./data-ja.js";
import "./data-ru.js";
import "./data-it.js";
import "./data-fr.js";
export { DATA };

/* ---------- Conteúdo indexado ---------- */
export const LANGS = ["ja", "ru", "it", "fr"];
export const ITEMS = Object.fromEntries(LANGS.map((l) => [l, new Map()]));

// Junta os blocos de uma frase. Em italiano e francês, L' e un' grudam na palavra seguinte.
export const joinTokens = (lang, tokens, render = (t) => t) => tokens.reduce((out, t, i) =>
  out + (i && !tokens[i - 1].endsWith("'") ? DATA[lang].joiner : "") + render(t, i), "");

for (const lang of LANGS) {
  const d = DATA[lang];
  d.units.forEach((u, ui) => {
    u.items = u.words.map(([w, k, r, pt]) => {
      const it = { id: `w:${w}`, type: "word", lang, unit: ui, w, k, r, ans: pt };
      ITEMS[lang].set(it.id, it);
      return it;
    });
    u.sents = u.sentences.map(([t, r, pt, gap, wrong, alt, hint, also, why]) => {
      const tokens = t.split("|");
      const mark = pt.replace(/\s*\([^)]*\)$/, "").slice(-1);
      const end = lang === "ja" ? "。" : "?!".includes(mark) ? mark : ".";
      const s = {
        type: "sent", lang, unit: ui, tokens, r, ans: pt, gap, wrong: wrong.split("|"),
        orders: [t, ...(alt || [])].map((x) => x.split("|").join(" ").toLowerCase()),
        w: joinTokens(lang, tokens) + end, hint, also: also || [], why,
      };
      // No curso só de gramática, as próprias frases entram na revisão.
      if (d.grammarOnly) { s.id = `s:${s.w}`; ITEMS[lang].set(s.id, s); }
      return s;
    });
  });
  d.scripts.forEach((s) => s.groups.forEach((g) => {
    g.items = g.chars.map((c) => {
      const it = { id: `c:${c.w}`, type: "char", lang, w: c.w, k: c.w, r: c.r, ans: c.r, ex: c.ex, exPt: c.exPt, script: s.name };
      ITEMS[lang].set(it.id, it);
      return it;
    });
  }));
}

/* ---------- Estado ---------- */
const STORE_KEY = "linguas-v1";
const blank = () => ({
  lang: "ja", goal: 40, reading: true, sound: true, rate: 0.85, days: {}, name: "", friends: { wins: 0, losses: 0 },
  ...Object.fromEntries(LANGS.map((l) => [l, { srs: {}, done: {}, duel: { level: 0, wins: 0, losses: 0, mem: [{}, {}, {}, {}, {}], form: [], units: [] }, free: { units: [] } }])),
});

// Reconstrói o estado campo a campo: um backup editado ou corrompido não entra cru no app.
export function cleanState(raw) {
  const s = blank();
  if (!raw || typeof raw !== "object") return s;
  if (LANGS.includes(raw.lang)) s.lang = raw.lang;
  if ([20, 40, 80].includes(raw.goal)) s.goal = raw.goal;
  if (typeof raw.reading === "boolean") s.reading = raw.reading;
  if (typeof raw.sound === "boolean") s.sound = raw.sound;
  if ([0.6, 0.85, 1].includes(raw.rate)) s.rate = raw.rate;
  if (typeof raw.name === "string") s.name = raw.name.slice(0, 16);
  for (const k of ["wins", "losses"]) if (Number.isInteger(raw.friends?.[k]) && raw.friends[k] >= 0) s.friends[k] = raw.friends[k];
  for (const [k, v] of Object.entries(raw.days || {}))
    if (/^\d{4}-\d\d-\d\d$/.test(k) && Number.isFinite(v)) s.days[k] = v;
  for (const l of LANGS) {
    const src = raw[l] || {};
    for (const [id, c] of Object.entries(src.srs || {}))
      if (ITEMS[l].has(id) && c && [c.due, c.ivl, c.ease].every(Number.isFinite))
        s[l].srs[id] = { due: c.due, ivl: c.ivl, ease: c.ease };
    for (const [k, max] of [["level", 5], ["wins", 1e6], ["losses", 1e6]]) {
      const v = src.duel?.[k];
      if (Number.isInteger(v) && v >= 0 && v <= max) s[l].duel[k] = v;
    }
    // units: tópicos escolhidos para o duelo e para a tradução livre.
    for (const k of ["duel", "free"]) if (Array.isArray(src[k]?.units)) s[l][k].units = [...new Set(src[k].units.filter((i) => Number.isInteger(i) && i >= 0 && i < DATA[l].units.length))];
    // mem: quantas vezes cada adversário já errou cada item. form: suas últimas respostas em duelo, [acertou, segundos].
    s[l].duel.mem.forEach((m, i) => {
      for (const [id, n] of Object.entries(src.duel?.mem?.[i] || {})) if (ITEMS[l].has(id) && [1, 2, 3].includes(n)) m[id] = n;
    });
    if (Array.isArray(src.duel?.form)) s[l].duel.form = src.duel.form
      .filter((x) => Array.isArray(x) && [0, 1].includes(x[0]) && x[1] >= 0 && x[1] <= 60).slice(-30).map(([ok, t]) => [ok, t]);
    for (const k of Object.keys(src.done || {})) if (/^(\d+-\d|p-\d+)$/.test(k)) s[l].done[k] = 1;
  }
  return s;
}

export let state = blank();
try { state = cleanState(JSON.parse(localStorage.getItem(STORE_KEY))); } catch { /* primeiro uso */ }
export function replaceState(raw) { state = cleanState(raw); save(); }
export function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

/* ---------- Datas, pontos e sequência ---------- */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (n, from = new Date()) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + n);

export function addXP(n) { const k = dayKey(); state.days[k] = (state.days[k] || 0) + n; save(); }
export function streak() {
  let n = 0, i = state.days[dayKey()] ? 0 : -1; // hoje ainda em aberto não quebra a sequência
  while (state.days[dayKey(addDays(i))]) { n++; i--; }
  return n;
}

/* ---------- Repetição espaçada ---------- */
export function grade(lang, id, ok) {
  const srs = state[lang].srs, c = srs[id];
  if (!c) srs[id] = { ivl: ok ? 1 : 0, ease: 2.3, due: ok ? +addDays(1) : Date.now() };
  else if (ok) {
    c.ivl = c.ivl < 1 ? 1 : c.ivl < 3 ? 3 : Math.min(365, Math.round(c.ivl * c.ease));
    c.ease = Math.min(2.8, c.ease + 0.05);
    c.due = +addDays(c.ivl);
  } else {
    c.ivl = 0;
    c.ease = Math.max(1.4, c.ease - 0.2);
    c.due = Date.now();
  }
  save();
}
export const isDue = (lang, id) => { const c = state[lang].srs[id]; return !!c && c.due <= Date.now(); };
export const dueItems = (lang) => Object.entries(state[lang].srs)
  .filter(([, c]) => c.due <= Date.now()).sort((a, b) => a[1].due - b[1].due)
  .map(([id]) => ITEMS[lang].get(id));

/* ---------- Texto ---------- */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
// Ignora maiúsculas, pontuação, acento tônico e ё/е, mas preserva й.
export const plain = (s) => s.toLowerCase().normalize("NFD").replace(/\u0438\u0306/g, "\u0439")
  .replace(/[\u0300-\u0308]/g, "").normalize("NFC").replace(/[^\p{L}\p{N}ー]/gu, "");
// Aceita grafias comuns de vogal longa: arigatou, arigatō, arigato.
const loose = (s) => plain(s).replace(/ou|oo/g, "o").replace(/uu/g, "u");

export function typedOk(it, text) {
  const t = plain(text);
  if (!t) return false;
  if ([it.w, it.k, it.r].some((x) => plain(x) === t)) return true;
  return it.lang === "ja" && it.type === "word" && /^[a-z]+$/.test(t) && loose(it.r) === loose(text);
}

// Lacuna digitada: o acento conta (è não é e), mas aceita é por è e a grafia com apóstrofo (e').
export function fillOk(s, text) {
  const norm = (x) => x.toLowerCase().replace(/[\u2018\u2019`´]/g, "'").replace(/[.,?!;]/g, "").trim().replace(/\s+/g, " ").replace(/ ?' ?/g, "'")
    .normalize("NFD").replace(/\u0301/g, "\u0300").normalize("NFC");
  const typed = norm(text), accented = typed.replace(/([aeiou])'(?=\s|$)/g, "$1\u0300").normalize("NFC");
  return [s.tokens[s.gap], ...s.also].map(norm).some((x) => x === typed || x === accented);
}

// Som aproximado do francês: vert, verre e vers se pronunciam igual, e o reconhecedor de voz pode escrever qualquer um.
export const frSound = (s) => s.toLowerCase().normalize("NFC").replace(/œ/g, "oe").split(/[\s'’-]+/).map((w) => w
  .replace(/[.,?!]/g, "").replace(/h(?!$)/g, (h, i) => (/[cp]/.test(w[i - 1] || "") ? h : "")).replace(/eau|au/g, "o").replace(/ph/g, "f")
  .replace(/(er|ez|ée?s?|et|ai|ais|ait|aient)$/, "é").replace(/[sxtdpz]+$/, "").replace(/e$/, "").replace(/(\p{L})\1/gu, "$1")).join("");

export function similarity(a, b) {
  a = [...plain(a)]; b = [...plain(b)];
  if (!a.length || !b.length) return 0;
  const row = [0, ...b.map((_, i) => i + 1)];
  a.forEach((ca, i) => {
    let prev = row[0]; row[0] = i + 1;
    b.forEach((cb, j) => {
      const cur = row[j + 1];
      row[j + 1] = Math.min(cur + 1, row[j] + 1, prev + (ca === cb ? 0 : 1));
      prev = cur;
    });
  });
  return 1 - row[b.length] / Math.max(a.length, b.length);
}
