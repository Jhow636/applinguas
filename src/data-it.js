// Italiano: curso só de gramática, do A1 ao C1. O conteúdo está em data-it-a.js e data-it-b.js.
import { DATA } from "./data.js";
import a from "./data-it-a.js";
import b from "./data-it-b.js";

DATA.it = {
  name: "Italiano",
  native: "Italiano",
  locale: "it-IT",
  joiner: " ",
  grammarOnly: true,
  scripts: [],
  sounds: [],
  units: [...a, ...b].map((u) => ({
    title: u.title,
    level: u.level,
    words: [],
    grammar: { title: u.title, body: u.body, table: u.table },
    sentences: u.s.map(([t, pt, gap, wrong, hint, also, orders]) => [t, "", pt, gap, wrong, orders || [], hint, also ? also.split("|") : []]),
  })),
};
