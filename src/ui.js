import { DATA, esc, joinTokens, state } from "./core.js";
import { cellSpeech, gapParts, grammarParts, tableParts } from "./explain.js";
import { cell, rich } from "./why.js";
import { Voice, sayItem } from "./voice.js";

const P = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  path: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  pen: '<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  translate: '<path d="M3 6h10M8 3v3M11 6c-1 4-4 7-7 8M5.500 9c1 2 3 4 5 5M12 20l4.500-10L21 20M13.500 17h6"/>',
  book: '<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  play: '<path d="M7 5l12 7-12 7z"/>',
};
export const icon = (n) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

export const facts = (it) => esc([it.w, it.r, it.ans].filter(Boolean).join(" · "));

// Botão de som da pergunta atual. full: já respondeu, então pode ouvir a frase inteira.
let asked = null;
export function askButton(it, full) {
  asked = { it, full };
  return Voice.can(it.lang) ? `<button class="play mini" data-ask aria-label="${full || it.type === "word" ? "Ouvir" : "Ouvir a frase com pausa na lacuna"}">${icon("sound")}</button>` : "";
}
export function sayQuestion() {
  const { it, full } = asked;
  if (!Voice.can(it.lang)) return;
  if (full || it.type !== "sent") sayItem(it); else Voice.sayParts(gapParts(it, joinTokens));
}

export const gapSentence = (s, shown) => `<p class="sentence" lang="${s.lang}">${joinTokens(s.lang, s.tokens, (t, i) =>
  i === s.gap ? `<span class="gap">${shown ? esc(t) : ""}</span>` : `<span>${esc(t)}</span>`)}</p><p class="ex">${esc(s.ans)}</p>${s.hint ? `<p class="clue">${esc(s.hint)}</p>` : ""}${askButton(s, !!shown)}`;

// Célula de tabela: tocar nela fala a palavra.
function sayCell(lang, table, r, c) {
  const text = Voice.can(lang) && cellSpeech(table, r, c), html = cell(lang, table[r][c]);
  return text ? `<button class="say" data-say="${esc(text)}" data-lang="${lang}">${icon("sound")}<span class="sr">Ouvir: </span><span>${html}</span></button>` : html;
}

export function grammarBody(u, examples = 9) {
  const { body, table, more } = u.grammar, gloss = new Set(), lang = u.sents[0].lang, key = `${lang}-${u.sents[0].unit}`;
  return `${Voice.canSystem("pt") ? `<button class="small listen" data-explain="${key}">${icon("sound")}<span>Ouvir explicação</span></button>` : ""}<p class="body">${rich(lang, body, gloss)}</p>${table && Voice.canSystem(lang) ? `<button class="small listen" data-table="${key}">${icon("sound")}<span>Ouvir a tabela</span></button>` : ""}${table ? `<div class="scroll" tabindex="0" role="group" aria-label="Tabela de formas"><table><thead><tr>${table[0].map((_, c) => `<th>${sayCell(lang, table, 0, c)}</th>`).join("")}</tr></thead>
    <tbody>${table.slice(1).map((row, r) => `<tr>${row.map((_, c) => (c ? `<td>${sayCell(lang, table, r + 1, c)}</td>` : `<th scope="row">${sayCell(lang, table, r + 1, c)}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>` : ""}${(more || []).map(([t, x]) => `<h3 class="point">${esc(t)}</h3><p class="body">${rich(lang, x, gloss)}</p>`).join("")}${more ? `<h3 class="point">Frases de exemplo</h3>` : ""}
    <ul class="examples">${u.sents.slice(0, examples).map((x, i) => `<li><div><b lang="${x.lang}">${esc(x.w)}</b>${reading(x)}<span>${esc(x.ans)}</span></div>${Voice.can(lang) ? `<button class="play mini" data-example="${key}-${i}" aria-label="Ouvir: ${esc(x.w)}">${icon("sound")}</button>` : ""}</li>`).join("")}</ul>`;
}

// Os mesmos botões aparecem na lição e na aba Gramática, por isso o clique é tratado aqui.
let talking = null;
const stopReading = () => { if (talking) { talking.querySelector("span").textContent = talking.dataset.table ? "Ouvir a tabela" : "Ouvir explicação"; talking = null; } };
document.addEventListener("click", (ev) => {
  if (ev.target.closest("[data-ask]")) return sayQuestion();
  const ex = ev.target.closest("[data-example]"), b = ev.target.closest("[data-explain], [data-table]"), w = ev.target.closest("[data-say]");
  if (w) { stopReading(); return Voice.say(w.dataset.lang, w.dataset.say); }
  if (ex) {
    stopReading();
    const [l, u, i] = ex.dataset.example.split("-");
    sayItem(DATA[l].units[u].sents[i]);
  } else if (b) {
    const again = talking === b;
    stopReading();
    if (again) return Voice.stop();
    const [l, u] = (b.dataset.explain || b.dataset.table).split("-"), g = DATA[l].units[u].grammar;
    talking = b; b.querySelector("span").textContent = "Parar";
    const done = () => { if (talking === b) stopReading(); };
    Voice.sayParts(b.dataset.table ? tableParts(l, g.table) : grammarParts(l, g), { end: done, error: done });
  } else if (talking && ev.target.closest("[data-act]")) { stopReading(); Voice.stop(); } // saiu da explicação
}, true);

// Leitura: kana (se diferente da escrita) e letras latinas, se a pessoa quiser vê-las.
export function reading(it) {
  const parts = [];
  if (it.k && it.k !== it.w) parts.push(`<span lang="${it.lang}">${esc(it.k)}</span>`);
  if (state.reading && it.r) parts.push(esc(it.r));
  return parts.length ? `<p class="reading">${parts.join(" · ")}</p>` : "";
}
