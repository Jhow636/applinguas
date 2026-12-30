// Italiano: curso só de gramática, do A1 ao C1. O conteúdo está em data-it-a.js e data-it-b.js.
import { DATA } from "./data.js";
import a from "./data-it-a.js";
import b from "./data-it-b.js";
import moreA from "./data-it-more-a.js";
import moreB from "./data-it-more-b.js";
import sounds from "./sounds-it.js";

const more = [...moreA, ...moreB];

DATA.it = {
  name: "Italiano",
  native: "Italiano",
  locale: "it-IT",
  joiner: " ",
  grammarOnly: true,
  scripts: [],
  sounds: sounds.map((s) => ({ ...s, pair: s.words.map((w) => w.slice(0, 3)) })),
  units: [...a, ...b].map((u, i) => ({
    title: u.title,
    level: u.level,
    words: [],
    grammar: { title: u.title, body: u.body, table: u.table, more: more[i].more },
    sentences: u.s.map(([t, pt, gap, wrong, hint, also, orders], n) => [t, "", pt, gap, wrong, orders || [], hint, also ? also.split("|") : [], more[i].why[n]]),
  })),
};
