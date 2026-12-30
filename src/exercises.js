// Monta as sequências de exercícios. Não toca na tela.
import { DATA, ITEMS, shuffle, state } from "./core.js";

const canType = (it) => it.lang === "ja" || it.type === "word";
const canListen = (it) => it.lang === "ja" || it.type === "word"; // letra cirílica sozinha seria lida pelo nome

function pool(it) {
  const all = [...ITEMS[it.lang].values()].filter((x) => x.type === it.type && x.script === it.script);
  const near = all.filter((x) => x.unit === it.unit);
  return [...shuffle(near), ...shuffle(all)];
}

// Quatro opções sem repetir texto e sem uma segunda resposta certa (じ e ぢ, por exemplo).
export function options(it, field, from = pool(it)) {
  const seen = new Set([it[field]]), out = [{ label: it[field], ok: true }];
  for (const x of from) {
    if (out.length === 4) break;
    if (seen.has(x[field]) || x.w === it.w || x.ans === it.ans) continue;
    seen.add(x[field]);
    out.push({ label: x[field], ok: false });
  }
  return shuffle(out);
}

const intro = (it) => ({ t: "intro", it });
const meaning = (it) => ({ t: "mc", it, field: "ans", opts: options(it, "ans") });
const reverse = (it) => ({ t: "mc", it, field: "w", opts: options(it, "w") });
const typing = (it) => ({ t: "type", it });
const listening = (it, voice) => !voice || !canListen(it) ? reverse(it)
  : { t: "listen", it, opts: it.type === "char" ? options(it, "w") : options(it, "ans") };

export function studyPlan(items, voice) {
  const ex = [];
  for (let i = 0; i < items.length; i += 2) {
    const two = items.slice(i, i + 2);
    ex.push(...two.map(intro), ...shuffle(two).map(meaning));
  }
  if (items.length >= 4) ex.push({ t: "match", items: shuffle(items).slice(0, 4) });
  ex.push(...shuffle(items).map((it) => listening(it, voice)));
  ex.push(...shuffle(items).map((it, i) => (i % 2 && canType(it) ? typing(it) : reverse(it))));
  return ex;
}

const gapOpts = (s) => shuffle([{ label: s.tokens[s.gap], ok: true }, ...s.wrong.map((label) => ({ label, ok: false }))]);
export const gap = (s) => ({ t: "gap", it: s, opts: gapOpts(s) });
const fill = (s) => ({ t: "fill", it: s });
const build = (s) => ({ t: "build", it: s, tiles: shuffle(s.tokens) });

export function grammarPlan(lang, ui, voice, part = 0) {
  const u = DATA[lang].units[ui];
  if (DATA[lang].grammarOnly) {
    // Aprender: explicação, escolher e montar metade. Praticar: digitar a forma e montar a outra metade.
    const long = [...u.sents].sort((a, b) => b.tokens.length - a.tokens.length);
    return part ? [...shuffle(u.sents).map(fill), ...long.filter((_, i) => i % 2).map(build)]
      : [{ t: "grammar", unit: u }, ...u.sents.map(gap), ...long.filter((_, i) => !(i % 2)).map(build)];
  }
  const all = shuffle(DATA[lang].units.flatMap((x) => x.sents));
  const ex = [{ t: "grammar", unit: u }];
  ex.push(...u.sents.map(gap), ...shuffle(u.sents).map(build));
  for (const s of shuffle(u.sents)) ex.push({ t: voice ? "listen" : "mc", field: "ans", it: s, opts: options(s, "ans", all) });
  return ex;
}

export function reviewPlan(items, voice) {
  return shuffle(items.slice(0, 20)).map((it) => {
    if (it.type === "sent") return state[it.lang].srs[it.id]?.ivl >= 3 ? fill(it) : gap(it);
    const kinds = [meaning, reverse];
    if (voice && canListen(it)) kinds.push((x) => listening(x, true));
    const c = state[it.lang].srs[it.id];
    if (canType(it) && c && c.ivl >= 3) kinds.push(typing, typing); // digitar só depois de firmar um pouco
    return shuffle(kinds)[0](it);
  });
}

export const buildOk = (s, tokens) => s.orders.includes(tokens.join(" ").toLowerCase());
