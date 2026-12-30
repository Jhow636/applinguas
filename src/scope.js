// Filtro do duelo e da tradução livre: de quais níveis e tópicos saem as perguntas. Lista vazia quer dizer todos.
import { DATA, ITEMS, esc, save, state } from "./core.js";

// O italiano tem níveis próprios. Japonês e russo são divididos pela ordem do curso.
export function levels(lang) {
  const out = [], half = DATA[lang].units.length / 2;
  DATA[lang].units.forEach((u, i) => {
    const name = u.level || (i < half ? "Básico" : "Continuação");
    if (out.at(-1)?.name !== name) out.push({ name, units: [] });
    out.at(-1).units.push(i);
  });
  return out;
}

export function cleanUnits(lang, raw) {
  const n = DATA[lang].units.length;
  const list = [...new Set((Array.isArray(raw) ? raw : []).filter((i) => Number.isInteger(i) && i >= 0 && i < n))].sort((a, b) => a - b);
  return list.length === n ? [] : list;
}

export const inScope = (lang, units) => [...ITEMS[lang].values()].filter((it) => it.type !== "char" && (!units.length || units.includes(it.unit)));

// Cada palavra rende duas perguntas, uma em cada sentido. Cada frase rende uma.
export const available = (lang, units, max) => Math.min(max, inScope(lang, units).length * (DATA[lang].grammarOnly ? 1 : 2));

export function scopeLabel(lang, units) {
  if (!units.length) return "todos os tópicos";
  if (units.length === 1) return DATA[lang].units[units[0]].title;
  const full = levels(lang).filter((l) => l.units.every((i) => units.includes(i)));
  if (full.reduce((n, l) => n + l.units.length, 0) === units.length) return `${full.length > 1 ? "níveis" : "nível"} ${full.map((l) => l.name).join(", ")}`;
  return `${units.length} tópicos`;
}

const MAX = 10;
export const FREE = 8; // frases por sessão de tradução
export function picker(lang, open = false, kind = "duel") {
  const units = state[lang][kind].units, on = (list) => list.every((i) => units.includes(i));
  const chip = (v, label, pressed) => `<button type="button" class="chip" data-scope="${v}" aria-pressed="${pressed}">${label}</button>`;
  return `<section class="picker" data-picker="${lang}" data-kind="${kind}"><h3>De onde saem as ${kind === "free" ? "frases" : "perguntas"}</h3>
    <div class="chips" role="group" aria-label="Níveis">${chip("all", "Tudo", !units.length)}${levels(lang).map((l, i) => chip(`L${i}`, l.name, on(l.units))).join("")}</div>
    <details ${open ? "open" : ""}><summary>Escolher tópicos</summary>${levels(lang).map((l) => `<h4>${l.name}</h4>${l.units.map((i) =>
      `<label class="topic"><input type="checkbox" data-scope="U${i}" ${units.includes(i) ? "checked" : ""}>${esc(DATA[lang].units[i].title)}</label>`).join("")}`).join("")}</details>
    <p class="sub" role="status">${kind === "free" ? `${Math.min(FREE, DATA[lang].units.reduce((n, u, i) => n + (!units.length || units.includes(i) ? u.sents.length : 0), 0))} frases` : `${available(lang, units, MAX)} perguntas`}: ${kind === "free" && !units.length ? "temas a que você já chegou" : esc(scopeLabel(lang, units))}.</p></section>`;
}

function change(el) {
  const box = el.closest("[data-picker]"), lang = box.dataset.picker, v = el.dataset.scope, d = state[lang][box.dataset.kind];
  const list = v === "all" ? [] : v[0] === "L" ? levels(lang)[v.slice(1)].units : [+v.slice(1)];
  const off = list.every((i) => d.units.includes(i));
  d.units = v === "all" ? [] : cleanUnits(lang, off ? d.units.filter((i) => !list.includes(i)) : [...d.units, ...list]);
  save();
  box.outerHTML = picker(lang, box.querySelector("details").open, box.dataset.kind);
  document.querySelector(`[data-kind="${box.dataset.kind}"] [data-scope="${v}"]`)?.focus({ preventScroll: true });
}
globalThis.document?.addEventListener("click", (ev) => { const b = ev.target.closest("button[data-scope]"); if (b) change(b); });
globalThis.document?.addEventListener("change", (ev) => { if (ev.target.matches("input[data-scope]")) change(ev.target); });
