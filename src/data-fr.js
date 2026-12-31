// Francês: curso de gramática, do A1 ao C1. O conteúdo está em data-fr-a.js e data-fr-b.js; os sons, em sounds-fr.js.
import { DATA } from "./data.js";
import a from "./data-fr-a.js";
import b from "./data-fr-b.js";
import sounds from "./sounds-fr.js";

DATA.fr = {
  name: "Francês",
  native: "Français",
  locale: "fr-FR",
  joiner: " ",
  grammarOnly: true,
  scripts: [],
  sounds: sounds.map((s) => ({ ...s, pair: s.words.map((w) => w.slice(0, 3)) })),
  units: [...a, ...b].map((u) => ({
    title: u.title,
    level: u.level,
    words: [],
    grammar: { title: u.title, body: u.body, table: u.table, more: u.more },
    sentences: u.s.map(([t, pt, gap, wrong, hint, why, also, orders]) => [t, "", pt, gap, wrong, orders || [], hint, also ? also.split("|") : [], why]),
  })),
};
