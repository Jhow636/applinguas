// Ligas: dependem do total de pontos já feitos, somando todas as línguas. Ninguém desce de liga.
import { addXP, state } from "./core.js";

export const LEAGUES = [
  { name: "Bronze", at: 100, color: "#d08a4e" },
  { name: "Prata", at: 300, color: "#b4bcc8" },
  { name: "Ouro", at: 700, color: "#e8b923" },
  { name: "Platina", at: 1500, color: "#6fc7bd" },
  { name: "Diamante", at: 3000, color: "#7fb4f5" },
  { name: "Mestre", at: 6000, color: "#c39af0" },
];

export const total = () => Object.values(state.days).reduce((a, b) => a + b, 0);
export const leagueIndex = (points) => LEAGUES.filter((l) => points >= l.at).length - 1; // -1: ainda sem liga

// Soma os pontos e devolve a liga nova, se a pessoa subiu.
export function earn(n) {
  const before = leagueIndex(total());
  addXP(n);
  const now = leagueIndex(total());
  return now > before ? LEAGUES[now] : null;
}

const badge = (l) => `<span class="medal" style="${l ? `background:${l.color}` : ""}" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8l1.2 2.5 2.8.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.4z"/></svg></span>`;
const num = (n) => n.toLocaleString("pt-BR");

export const promotion = (l) => (l ? `<div class="promo" role="status">${badge(l)}<p><b>Você subiu para a liga ${l.name}</b></p></div>` : "");

export function leagueCard() {
  const pts = total(), i = leagueIndex(pts), cur = LEAGUES[i], next = LEAGUES[i + 1], from = cur?.at || 0;
  const pct = next ? (100 * (pts - from)) / (next.at - from) : 100;
  return `<section class="panel league"><div class="rival">${badge(cur)}<div><h2>${cur ? `Liga ${cur.name}` : "Sem liga ainda"}</h2>
    <p class="sub">${num(pts)} ${pts === 1 ? "ponto" : "pontos"} no total</p></div></div>
    <div class="bar" role="progressbar" aria-label="Progresso até a próxima liga" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(pct)}"><i style="width:${pct}%"></i></div>
    <p class="sub">${next ? `Faltam ${num(next.at - pts)} para ${next.name}` : "Você chegou à liga mais alta."}</p>
    <details><summary>Ver todas as ligas</summary><ul>${LEAGUES.map((l, k) => `<li class="${k <= i ? "" : "locked"}">${badge(l)}<b>${l.name}</b><span>${num(l.at)} pontos${k <= i ? '<span class="sr">, conquistada</span>' : ""}</span></li>`).join("")}</ul></details></section>`;
}
