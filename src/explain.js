// Áudio das explicações. O texto mistura português com a língua estudada, então cada trecho vai para a voz certa.
// Japonês e russo se reconhecem pela escrita. Em italiano, por esta lista: ao usar uma palavra italiana nova numa explicação, ponha aqui.
const ITALIAN = new Set(`abbia abile accio accomodi addormentarsi affinché al alcune alcuni alla alzarmi alzo amaro amica amiche amici amico ammesso anche andare andarsene andata andato ando andrò anno anteriore anziché appena are arrivata aspettare ato avendo aver avere avessi avevo avrei avrò
begli bei bel bello benché bene bere bevendo bevevo bisogna buono c'è caffè camminando capire casetta cattivo cavalletto cavarsela cena cerco che chi chiamare chiunque ci ciò colpevole cominciare comprensibile con congiuntivo conoscere conosciuto continuare cosa credevo credo cui
da' dal dammelo darmelo dato decidere dei del dell'acqua detto di di' dicendo dicevo dico diciamo dieci difficile difficili dimesso dimmi dire dirmelo diventare dolci domani donna donnone dopo dormivo dove dovere dovr dovunque dovuto due ebbi endo eppure ere ero esco essere etto
fa fa' facendo facevo fallo fame farcela fare fatto finire finita finito fiori firenze fossi fratello fumare già giorni giorno gli glie gliela glielo gliene hai hanno ho i ibile ieri il imparare imperfetto in ino invitarli io ire isc issimo italia ito
la lasciare lavorare lavoro lavórano le leggendo letto libri libro lingue lo loro lui ma macchina madre magari mai malato male mangia mangiato medico meglio meno mi mia mie migliore milano mio morire musica nascere ne nel nessuno niente noi non nuotare occhi oggi ogni one ore
pane parta parla parlano parlare parlerò parli parlo parolaccia partire partiti partito passato patto peggio peggiore per perché perciò pertanto piacciono piace piacere più poiché potabile potere potr quali preferire prega prendersela prendi prendo prima problemi prossimo provare puoi pur purché pàrlano
qual qualche qualcosa qualcuno quale qualora qualunque quegli quei quel quello questo quindi ragazzi ragione remoto restare ringrazio riparare riposa riuscire rossa rosse rossi rosso sanno sapere sapevo saputo sar saranno sarebbe sarei sarà scrivo sebbene senta secondo senza si sia siano smettere so solo sono sorella sorelle spedite spero sta sta' stanchi stanco stare stati sto strada studente studiare su suo suonato
telefono tornato tornerò tra trapassato tre treno tua tuttavia tutti tutto un un' un'amica un'ora una uno usciamo uscire uscita uscito uto va va' vado vamo vano vate vedemmo vedeste vedesti vediamo vengo vengono venire venissi venivo vent'anni venuto vero verremmo verremo verrò viaggiare vide videro vidi vinto viste vo vogliono voglio voi volerci volere vorr vorrei vorrò vuole zaino è`.split(/\s+/));
// Existem nas duas línguas: seguem a palavra vizinha.
const SHARED = new Set("a alto anna casa compro da disse e era fosse grande ha italiano lei importante li luca maria me penso quando quanto roma russo se sempre te tempo ti tu vai vi visto".split(" "));

const WORD = /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*['’]?/gu;
const SCRIPT = { ja: /[\u3040-\u30ff\u3400-\u9fff々]/, ru: /\p{Script=Cyrillic}/u };

// Frase com lacuna: lê o que vem antes e depois, com uma pausa no lugar da resposta.
export function gapParts(s, join) {
  return [s.tokens.slice(0, s.gap), s.tokens.slice(s.gap + 1)].map((t) => join(s.lang, t)).filter((t) => /\p{L}/u.test(t)).map((text) => ({ lang: s.lang, text }));
}

// Texto em que a língua estudada vem entre *asteriscos*.
// Em português, uma fala por frase: trechos longos demais são cortados por alguns navegadores.
export const markedParts = (lang, text) => text.split("*").flatMap((x, i) => (i % 2 ? [x] : x.match(/[^.!?]+[.!?]*/g) || []).map((t) => ({ t, i }))).map(({ t, i }) => ({ lang: i % 2 ? lang : "pt", text: t.replace(/[“”()…]/g, " ").replace(/(^|\s)-(?=\p{L})/gu, "$1").replace(/\s+/g, " ").trim() })).filter((p) => /\p{L}/u.test(p.text));
export const grammarParts = (lang, g) => [...speechParts(lang, g.body), ...(g.more || []).flatMap(([t, x]) => [{ lang: "pt", text: `${t}.` }, ...markedParts(lang, x)])];

// Divide a explicação em trechos { lang, text }, na ordem em que são lidos.
export function speechParts(lang, body) {
  if (body.includes("*")) return markedParts(lang, body);
  const words = [...body.matchAll(WORD)].map((m) => ({ at: m.index, end: m.index + m[0].length, w: m[0].toLowerCase().replace("’", "'") }));
  if (lang === "it") {
    words.forEach((x) => { x.own = ITALIAN.has(x.w); });
    const near = (a, b) => a && b && /^\s+$/.test(body.slice(a.end, b.at));
    for (const list of [words, [...words].reverse()]) list.forEach((x, i) => {
      const prev = list[i - 1];
      if (!x.own && SHARED.has(x.w) && prev?.own && (near(prev, x) || near(x, prev))) x.own = true;
    });
  } else words.forEach((x) => { x.own = SCRIPT[lang].test(x.w); });

  const parts = [];
  words.forEach((x, i) => {
    const l = x.own ? lang : "pt", text = body.slice(x.at, words[i + 1]?.at ?? body.length), last = parts.at(-1);
    // Uma fala por frase: trechos longos demais são cortados por alguns navegadores.
    if (last?.lang === l && !/[.!?。]\s*$/.test(last.text)) last.text += text; else parts.push({ lang: l, text });
  });
  return parts.map((p) => ({ lang: p.lang, text: p.text.replace(/[“”〜+()]/g, " ").replace(/(^|\s)-(?=\p{L})/gu, "$1").replace(/[-\s]+$/, "").replace(/\s+/g, " ").trim() }));
}

/* ---------- Tabelas (italiano e francês) ---------- */
// PTCOL: colunas escritas em português. PTROW: rótulos de linha em português.
const PTCOL = /^(Sentido|Uso|Função|Tempo|Situação|Ordem|Tipo|Substitui|Vem com)$/, PTROW = /^(-|\d|(masc|fem)\.|(real|possível|irreal|definido|indefinido|partitivo|sozinho|isto)$|com )/;
const VERB = /(are|ere|ire|arsi|er|ir|re)$/, HEAD = new Set("il lo la i gli le".split(" "));
// O que falar em cada célula, ou "" quando ela é um rótulo em português ou só uma terminação.
export function cellSpeech(table, r, c) {
  const t = table[r][c].replace("…", "").trim();
  if (!r) return VERB.test(t) || HEAD.has(t) ? t : "";
  return PTROW.test(t) || PTCOL.test(table[0][c]) ? "" : t;
}
// A tabela inteira: conjugações vão verbo por verbo, com o pronome (“io sono, tu sei”); as outras, linha por linha.
export function tableParts(lang, table) {
  const rows = table.map((_, i) => i).slice(1), say = (r, c) => cellSpeech(table, r, c);
  const lines = VERB.test(table[0][1])
    ? table[0].slice(1).map((_, k) => `${say(0, k + 1)}: ${rows.map((r) => (/^(io|(que )?je)$/.test(table[1][0]) ? `${say(r, 0).split(",")[0]} ${say(r, k + 1)}`.replace(/je (?=[aeiouéêh])/, "j'") : say(r, k + 1))).join(", ")}`)
    : rows.map((r) => table[r].map((_, c) => say(r, c)).filter(Boolean).join(", "));
  return lines.map((text) => ({ lang, text }));
}
