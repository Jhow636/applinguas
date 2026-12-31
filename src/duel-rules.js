// Regras do duelo e adversários simulados. Não toca na tela.
import { DATA, ITEMS, grade, shuffle, similarity, state } from "./core.js";
import { gap, options } from "./exercises.js";
import { inScope } from "./scope.js";

export const ROUNDS = 10;
// Frases levam mais tempo para ler do que palavras: o relógio e o adversário desaceleram juntos.
const pace = (lang) => (DATA[lang].grammarOnly ? 1.7 : 1);
export const limit = (lang) => Math.round(12 * pace(lang));

// hit: chance de acertar uma pergunta média. fast e slow: em quantos segundos responde.
// aim: quantas das 10 perguntas ele escolhe entre os pontos fracos de quem joga.
const SKILL = [
  { hit: 0.5, fast: 6, slow: 10, aim: 1 },
  { hit: 0.62, fast: 5, slow: 8.5, aim: 2 },
  { hit: 0.74, fast: 4, slow: 7, aim: 3 },
  { hit: 0.84, fast: 3, slow: 5.5, aim: 4 },
  { hit: 0.9, fast: 2.3, slow: 4.4, aim: 5 },
];
const NAMES = {
  ja: [["Yuki", "ユ"], ["Haruto", "ハ"], ["Sakura", "サ"], ["Kenji", "ケ"], ["Aiko", "ア"]],
  ru: [["Misha", "М"], ["Olya", "О"], ["Dima", "Д"], ["Katya", "К"], ["Ivan", "И"]],
  it: [["Giulia", "G"], ["Marco", "M"], ["Chiara", "C"], ["Luca", "L"], ["Elena", "E"]],
  fr: [["Léa", "L"], ["Hugo", "H"], ["Camille", "C"], ["Louis", "L"], ["Inès", "I"]],
};
export const RIVALS = Object.fromEntries(Object.entries(NAMES).map(([l, ns]) => [l, ns.map(([name, mark], i) => ({ name, mark, ...SKILL[i], fast: SKILL[i].fast * pace(l), slow: SKILL[i].slow * pace(l) }))]));

export const studied = (lang) => Object.keys(state[lang].srs).map((id) => ITEMS[lang].get(id)).filter((it) => it.type !== "char");
export const rivalIndex = (lang) => Math.min(state[lang].duel.level, RIVALS[lang].length - 1);

export function duelQuestions(lang, index = 0) {
  const srs = state[lang].srs, weak = (it) => srs[it.id] && (srs[it.id].ivl < 1 || srs[it.id].ease < 2.3);
  const { units } = state[lang].duel, pool = inScope(lang, units), allowed = new Set(pool);
  // O adversário puxa alguns pontos fracos. Depois vem o resto do que já foi estudado e, se for pouco, o começo do curso.
  const mine = shuffle(studied(lang).filter((it) => allowed.has(it))), aimed = new Set(mine.filter(weak).slice(0, RIVALS[lang][index].aim));
  const known = [...aimed, ...mine.filter((it) => !aimed.has(it))], fresh = (units.length ? shuffle(pool) : pool).filter((it) => !srs[it.id]);
  const words = shuffle([...known, ...fresh.slice(0, Math.max(0, ROUNDS - known.length))].slice(0, ROUNDS));
  return makeQuestions(lang, words).map((q) => ({ ...q, aimed: aimed.has(q.it) }));
}

// Também usado pelo servidor do duelo entre amigos.
export function makeQuestions(lang, items) {
  if (DATA[lang].grammarOnly) return items.map((it) => ({ it, field: "gap", opts: gap(it).opts }));
  const list = items.map((it, i) => [it, i % 2 ? "w" : "ans"]);
  // Tópico com menos de 10 palavras: completa perguntando algumas no outro sentido.
  const extra = list.slice(0, Math.max(0, ROUNDS - list.length)).map(([it, f]) => [it, f === "w" ? "ans" : "w"]);
  return [...list, ...extra].map(([it, field]) => ({ it, field, opts: options(it, field) }));
}

// Errou no duelo: volta na próxima revisão. Se era novidade, passa a fazer parte dela.
export function missed(lang, id) {
  const seen = state[lang].srs[id];
  if (seen) seen.due = Date.now(); else grade(lang, id, false);
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const right = (q) => q.opts.find((o) => o.ok).label;

// De 0 (fácil) a 1 (difícil): respostas longas, temas avançados e opções parecidas com a certa.
export function difficulty(q) {
  const long = clamp((q.it.tokens ? q.it.tokens.length : [...q.it.w].length / (q.it.lang === "ja" ? 0.6 : 1.4)) / 8, 0, 1);
  const alike = Math.max(...q.opts.filter((o) => !o.ok).map((o) => similarity(o.label, right(q))));
  return 0.35 * long + 0.35 * (q.it.unit / DATA[q.it.lang].units.length) + 0.3 * alike;
}

// Como o adversário decide uma resposta. lead: pontos dele menos os seus. left: perguntas que faltam, contando esta.
export function rivalTurn(lang, index, q, lead = 0, left = ROUNDS) {
  const r = RIVALS[lang][index], { mem, form } = state[lang].duel, hard = difficulty(q) - 0.25, known = mem[index][q.it.id] || 0;
  let hit = r.hit - 0.4 * hard + 0.04 * known, pace = (1 + 0.6 * hard) * (1 - 0.02 * known);
  if (form.length >= 10) { // acompanha a sua fase: aperta quando você vai bem, alivia quando vai mal
    hit += clamp((form.reduce((a, [ok]) => a + ok, 0) / form.length - 0.75) * 0.2, -0.06, 0.03);
    pace *= clamp(form.reduce((a, [, t]) => a + t, 0) / form.length / ((r.fast + r.slow) / 2), 0.94, 1);
  }
  if (left <= 3 && lead < 0) { pace *= 0.85; hit -= 0.06; } // atrás no fim: arrisca
  else if (left <= 3 && lead >= 3) { pace *= 1.1; hit += 0.03; } // na frente no fim: joga seguro
  const ok = Math.random() < clamp(hit, 0.15, 0.96);
  // Quando erra, tende a cair na opção mais parecida com a certa.
  let pick = q.opts.findIndex((o) => o.ok);
  if (!ok) {
    const w = q.opts.map((o) => (o.ok ? 0 : 0.15 + similarity(o.label, right(q))));
    let x = Math.random() * w.reduce((a, b) => a + b);
    pick = w.findIndex((v) => v && (x -= v) <= 0);
    if (pick < 0) pick = q.opts.findIndex((o) => !o.ok);
  }
  return { ok, pick, known, time: (r.fast + Math.random() * (r.slow - r.fast)) * pace };
}

// Depois de cada pergunta, o adversário guarda o que errou e como você está jogando.
export function remember(lang, index, q, turn, you) {
  const { mem, form } = state[lang].duel;
  if (!turn.ok) mem[index][q.it.id] = Math.min(3, (mem[index][q.it.id] || 0) + 1);
  form.push([+you.ok, Math.min(60, Math.round(you.time * 10) / 10)]);
  if (form.length > 30) form.shift();
}

// Acerto vale 2. Quem acerta primeiro leva mais 1.
export function score(you, rival) {
  const first = you.ok && (!rival.ok || you.time <= rival.time);
  return { you: you.ok ? (first ? 3 : 2) : 0, rival: rival.ok ? (first ? 2 : 3) : 0 };
}

export function recordDuel(lang, index, you, rival) {
  const d = state[lang].duel;
  if (you > rival) { d.wins++; if (index === d.level) d.level++; return "win"; }
  if (you < rival) { d.losses++; return "loss"; }
  return "draw";
}
