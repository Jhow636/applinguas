// O que é falado no app e o nome do arquivo de áudio de cada fala.
// Usado pelo app e por scripts/gerar-audio.mjs, para os dois sempre concordarem.
import { DATA } from "./data.js";
import "./data-ja.js";
import "./data-ru.js";
import "./data-it.js";
import "./data-fr.js";
import { cellSpeech } from "./explain.js";

// Troque aqui a voz e rode `npm run audio` de novo.
export const VOICES = { ja: "ja-JP-NanamiNeural", ru: "ru-RU-SvetlanaNeural", it: "it-IT-ElsaNeural", fr: "fr-FR-DeniseNeural" };

const clean = (s) => s.replace(/\u0301/g, "");
const toKatakana = (c) => c.replace(/[ぁ-ゖ]/g, (x) => String.fromCharCode(x.charCodeAt(0) + 0x60));

export function speechText(it) {
  // は sozinho poderia ser lido “wa” (partícula); em katakana a leitura é sempre o som da letra.
  if (it.type === "char") return it.ex ? clean(it.ex) : toKatakana(it.w);
  // Palavras soltas vão em kana para a voz não escolher outra leitura do kanji.
  return clean(it.type === "word" ? it.k : it.w);
}

// cyrb53: um nome curto e estável por voz + texto.
export function clipId(lang, text) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const ch of `${VOICES[lang]}|${clean(text)}`) {
    const c = ch.codePointAt(0);
    a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `${lang}-${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`;
}

export function allClips(items) {
  const out = new Map();
  for (const lang of Object.keys(VOICES)) {
    const texts = [
      ...[...items[lang].values()].map(speechText),
      ...DATA[lang].units.flatMap((u) => u.sents.map(speechText)),
      ...DATA[lang].units.flatMap(({ grammar: { table } }) => (table || []).flatMap((row, r) => row.map((_, c) => cellSpeech(table, r, c)).filter(Boolean))),
      ...DATA[lang].sounds.flatMap((s) => [...s.pair.map(([w]) => clean(w)), ...(s.ear || []).flatMap(([a, b]) => [a, b])]),
    ];
    for (const text of texts) out.set(clipId(lang, text), { lang, text });
  }
  return out;
}
