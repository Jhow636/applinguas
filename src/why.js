// Quando a pessoa erra: o que ela respondeu, a forma correta e o motivo. Só monta texto e HTML.
import { DATA, ITEMS, esc, fillOk, plain } from "./core.js";
import { frenchCell } from "./gloss-fr.js";
import { INLINE, cellGloss, phraseGloss } from "./gloss-it.js";
import { PARTICLE, checkTranslation } from "./translate.js";

/* ---------- Texto com exemplos destacados ---------- */
const TOLD = /^[.,]?\s*(\(|[,=]? ?“|é “|quer dizer|significa|vale por)/; // a tradução já vem no próprio texto
const small = (list) => (list.length ? ` <span class="tr">(${esc(list.join("; "))})</span>` : "");
const mark = (lang, t) => `<i lang="${lang}">${esc(t)}</i>`;

// *asteriscos* marcam a língua estudada. gloss: conjunto do que já foi traduzido nesta explicação, ou nada para não traduzir.
export function rich(lang, text, gloss) {
  const parts = text.split("*");
  if (lang !== "it") gloss = null; // o glossário é só do italiano; em francês a tradução já está no texto
  if (parts.length === 1 && lang === "it" && gloss) {
    let out = "", at = 0;
    for (const m of text.matchAll(INLINE)) {
      const start = m.index + m[1].length, end = start + m[2].length;
      out += esc(text.slice(at, start)) + mark(lang, m[2]) + (TOLD.test(text.slice(end)) ? "" : small(phraseGloss(m[2], gloss)));
      at = end;
    }
    return out + esc(text.slice(at));
  }
  return parts.map((p, i) => (i % 2 ? mark(lang, p) + (gloss && !TOLD.test(parts[i + 1]) ? small(phraseGloss(p, gloss)) : "") : esc(p))).join("");
}
export const cell = (lang, c) => { const g = lang === "it" ? cellGloss(c) : lang === "fr" && frenchCell(c); return `${esc(c)}${g ? `<small class="tr">${esc(g)}</small>` : ""}`; };

/* ---------- Motivos ---------- */
const rule = (it) => it.why || DATA[it.lang].units[it.unit]?.grammar.body || "";
const find = (it, field, label) => [...ITEMS[it.lang].values()].find((x) => x.type === it.type && x[field] === label);
const about = (x) => (x.type === "char" ? `soa “${x.ans}”` : `significa “${x.ans}”`);

function orderReason(it, built) {
  const right = it.orders.map((o) => o.split(" ")), mine = built.join(" ").toLowerCase().split(" ");
  const n = Math.max(...right.map((r) => { let i = 0; while (i < r.length && r[i] === mine[i]) i++; return i; }));
  const best = right.find((r) => r.slice(0, n).join(" ") === mine.slice(0, n).join(" "));
  const where = n ? `Até *${best.slice(0, n).join(" ")}* estava certo; depois vem *${best[n]}*.` : `A frase começa com *${best[0]}*.`;
  const tip = { ja: "Em japonês, o verbo fecha a frase e a partícula vem logo depois da palavra que ela marca.", ru: "A ordem em russo é mais livre, mas a mais neutra é quem faz, verbo e complemento.", it: [best[n], mine[n]].some((w) => /^(non|mi|ti|si|ci|vi|lo|la|li|le|gli|ne)$/.test(w)) ? "Em italiano, *non* e os pronomes curtos vêm logo antes do verbo conjugado." : "",
    fr: [best[n], mine[n]].some((w) => /^(ne|n'|me|te|se|le|la|les|lui|leur|y|en)$/.test(w)) ? "Em francês, *ne* e os pronomes curtos vêm antes do verbo." : "" }[it.lang];
  return `${where} ${tip}`.trim();
}

export function heardReason(target, heard, lang) {
  if (lang === "fr") return ""; // consoante dupla e vogal final escritas não mudam o som em francês
  const a = plain(target), b = plain(heard), single = (x) => x.replace(/(\p{L})\1/gu, "$1");
  if (a !== b && single(a) === single(b)) return single(a) === a ? "Você segurou demais uma consoante que é simples." : "A diferença está na consoante dupla: segure o som por mais tempo.";
  if (a.slice(0, -1) === b.slice(0, -1) && /[aeiou]$/.test(a)) return `A diferença está na vogal final: diga “${a.at(-1)}” por inteiro.`;
  return "";
}

// x: { field, pick (rótulo marcado), typed, built, check }. Devolve o motivo em texto, com asteriscos.
export function reason(it, x) {
  if (x.tip) return x.tip;
  if (x.check) return [...x.check.notes, it.why || ""].filter(Boolean).join("\n");
  if (x.built) return orderReason(it, x.built);
  if (it.type === "sent") {
    if (x.field === "ans") return x.pick ? "Essa é a tradução de outra frase." : "";
    if (x.typed) {
      const right = it.tokens[it.gap], flat = (t) => t.normalize("NFD").replace(/[\u0300-\u036f\s'’.,?!]/g, "").toLowerCase();
      const accent = flat(x.typed) === flat(right) && !fillOk(it, x.typed) ? `Faltou o acento ou o apóstrofo: escreva *${right}*. ` : "";
      return accent + rule(it);
    }
    const p = x.pick && PARTICLE[x.pick], w = !p && x.pick && [...ITEMS[it.lang].values()].find((y) => y.type === "word" && plain(y.w) === plain(x.pick));
    return `${it.lang === "ja" && p ? `*${x.pick}* ${p}. ` : w ? `*${x.pick}* ${about(w)}. ` : ""}${rule(it)}`;
  }
  if (x.typed) return `Você escreveu “${x.typed}”. Compare letra por letra${it.r && it.type === "word" ? ` com a leitura “${it.r}”` : ""}.`;
  if (x.pick === undefined) return "";
  const other = find(it, x.field, x.pick);
  if (!other) return "";
  return x.field === "ans" ? `“${x.pick}” é *${other.w}*${other.r && it.type === "word" ? ` (${other.r})` : ""}. Já *${it.w}* ${about(it)}.`
    : `*${other.w}* ${about(other)}. Para “${it.ans}”, use *${it.w}*.`;
}

// Quadro mostrado depois de um erro. O restante da tela (título e botão) fica com quem chama.
export function mistake(it, x, right) {
  const why = reason(it, x), mine = x.typed || x.pick || x.built?.join(it.lang === "ja" ? "" : " "), lang = it.lang;
  const line = why.split("\n").filter(Boolean).map((l) => `<p>${rich(lang, l)}</p>`).join("");
  const other = x.field === "ans" || x.plain;
  return `<div class="mistake">${mine ? `<p><span class="lab">Sua resposta</span> <span ${other ? "" : `lang="${lang}"`}>${esc(mine)}</span></p>` : ""}
    <p><span class="lab">Correto</span> <strong>${right}</strong></p>${line ? `<div class="reason"><span class="lab">Motivo</span>${line}</div>` : ""}</div>`;
}
export { checkTranslation };
