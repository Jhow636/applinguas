import test from "node:test";
import assert from "node:assert/strict";
import { replaceState, state } from "../src/core.js";
import { LEAGUES, earn, leagueCard, leagueIndex, total } from "../src/league.js";

test("ligas: sobem no ponto exato, somam dias antigos e avisam uma vez só", () => {
  assert.deepEqual([0, 99, 100, 299, 300, 6000, 99999].map(leagueIndex), [-1, -1, 0, 0, 1, 5, 5]);
  assert.ok(LEAGUES.every((l, i) => !i || l.at > LEAGUES[i - 1].at));
  replaceState({ days: { "2026-01-01": 60, "2026-01-02": 30 } });
  assert.match(leagueCard(), /Faltam 10 para Bronze/);
  assert.equal(earn(9), null);
  assert.equal(earn(5).name, "Bronze");
  assert.equal(earn(5), null);
  assert.equal(total(), 109);
  assert.equal(earn(700).name, "Ouro"); // pula a Prata
  state.days["2026-01-03"] = 9000;
  assert.match(leagueCard(), /liga mais alta/);
  replaceState(null);
});
