// Conteúdo de russo.
// O apóstrofo depois da vogal marca a sílaba tônica (вода' → вода́).
// words:     [palavra, português, transliteração opcional quando a pronúncia foge da escrita]
// sentences: [blocos separados por |, português, índice da lacuna, opções erradas, ordens alternativas]
import { DATA } from "./data.js";
import more from "./data-ru-2.js";

(function () {
  const stress = (s) => s.replace(/'/g, "\u0301");

  const MAP = { а: "a", б: "b", в: "v", г: "g", д: "d", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "’", э: "e", ю: "yu", я: "ya", ё: "yo\u0301" };
  function translit(s) {
    let out = "", prev = " ";
    for (const c of s.toLowerCase()) {
      if (c === "\u0301") { out += c; continue; }
      if (c === "е") out += /[ аеёиоуыэюяьъ-]/.test(prev) ? "ye" : "e";
      else out += c in MAP ? MAP[c] : c;
      prev = c;
    }
    // Palavras comuns que não se leem como se escrevem.
    return out.replace(/sego(\u0301?)dnya/g, "sevo$1dnya").replace(/\bchto\b/g, "shto").replace(/lntse/g, "ntse").normalize("NFC");
  }

  const units = [
    {
      title: "Cumprimentos",
      words: [
        ["приве'т", "oi"],
        ["здра'вствуйте", "olá (formal)", "zdrástvuyte"],
        ["до'брое у'тро", "bom dia"],
        ["до'брый ве'чер", "boa noite (ao chegar)"],
        ["спаси'бо", "obrigado(a)"],
        ["пожа'луйста", "por favor, de nada", "pazhálusta"],
        ["извини'те", "desculpe, com licença"],
        ["да", "sim"],
        ["нет", "não", "nyet"],
        ["до свида'ния", "até logo, adeus"],
      ],
      grammar: {
        title: "Frases sem o verbo “ser”",
        body: "No presente, o russo não usa “sou”, “é” ou “são”. Você só junta as palavras: Я студе'нт é “eu estudante”, ou seja, “sou estudante”. Também não existem artigos (o, a, um, uma). Э'то significa “isto é”.",
      },
      sentences: [
        ["Я|студе'нт", "Eu sou estudante. (homem)", 0, "Э'то|Мой"],
        ["Э'то|мой|друг", "Este é meu amigo.", 0, "Я|Ты"],
        ["Я|из|Брази'лии", "Eu sou do Brasil.", 1, "в|на"],
      ],
    },
    {
      title: "Pessoas",
      words: [
        ["я", "eu"],
        ["ты", "você (informal)"],
        ["друг", "amigo"],
        ["семья'", "família"],
        ["ма'ма", "mãe"],
        ["па'па", "pai"],
        ["брат", "irmão"],
        ["сестра'", "irmã"],
        ["учи'тель", "professor"],
        ["студе'нт", "estudante"],
      ],
      grammar: {
        title: "Três gêneros: мой, моя', моё",
        body: "O final da palavra mostra o gênero. Consoante: masculino (брат). -а ou -я: feminino (сестра'). -о ou -е: neutro (письмо'). “Meu” acompanha: мой брат, моя' сестра', моё письмо'. Па'па termina em -а, mas é masculino: мой па'па.",
      },
      sentences: [
        ["Э'то|моя'|ма'ма", "Esta é minha mãe.", 1, "мой|моё"],
        ["Э'то|мой|брат", "Este é meu irmão.", 1, "моя'|моё"],
        ["Где|моё|письмо'", "Onde está minha carta?", 1, "мой|моя'"],
      ],
    },
    {
      title: "Números",
      words: [
        ["оди'н", "um (1)"],
        ["два", "dois (2)"],
        ["три", "três (3)"],
        ["четы'ре", "quatro (4)"],
        ["пять", "cinco (5)"],
        ["шесть", "seis (6)"],
        ["семь", "sete (7)"],
        ["во'семь", "oito (8)"],
        ["де'вять", "nove (9)"],
        ["де'сять", "dez (10)"],
      ],
      grammar: {
        title: "Fazer perguntas",
        body: "Para perguntas de sim ou não, basta a entonação: suba a voz na palavra importante. Ты студе'нт? As palavras interrogativas vêm no começo: кто (quem), что (o quê, lido “chto”, com o ch de chá), где (onde), ско'лько (quanto).",
      },
      sentences: [
        ["Ско'лько|э'то|сто'ит", "Quanto custa isto?", 0, "Где|Кто", ["Ско'лько|сто'ит|э'то"]],
        ["Кто|э'то", "Quem é este?", 0, "Что|Где", ["Э'то|кто"]],
        ["Ты|студе'нт", "Você é estudante?", 0, "Где|Я"],
      ],
    },
    {
      title: "Comida e bebida",
      words: [
        ["вода'", "água"],
        ["хлеб", "pão"],
        ["ры'ба", "peixe"],
        ["мя'со", "carne"],
        ["чай", "chá"],
        ["ко'фе", "café"],
        ["молоко'", "leite"],
        ["я'блоко", "maçã"],
        ["сыр", "queijo"],
        ["суп", "sopa"],
      ],
      grammar: {
        title: "Acusativo: o alvo da ação",
        body: "Quando a palavra recebe a ação, o feminino muda: -а vira -у e -я vira -ю. Ры'ба, mas я ем ры'бу. Coisas masculinas e neutras não mudam: я пью чай, я ем мя'со.",
      },
      sentences: [
        ["Я|пью|во'ду", "Eu bebo água.", 2, "вода'|воды'"],
        ["Я|ем|ры'бу", "Eu como peixe.", 2, "ры'ба|ры'бе"],
        ["Я|люблю'|ко'фе", "Eu adoro café.", 1, "пью|ем"],
      ],
    },
    {
      title: "Lugares",
      words: [
        ["дом", "casa"],
        ["у'лица", "rua"],
        ["магази'н", "loja"],
        ["шко'ла", "escola"],
        ["больни'ца", "hospital"],
        ["вокза'л", "estação de trem"],
        ["аэропо'рт", "aeroporto"],
        ["туале'т", "banheiro"],
        ["го'род", "cidade"],
        ["гости'ница", "hotel"],
      ],
      grammar: {
        title: "Prepositivo: onde algo está",
        body: "Depois de в (em) ou на (sobre, em), ao dizer onde algo está, a palavra costuma terminar em -е: шко'ла vira в шко'ле, го'род vira в го'роде. Palavras em -ия viram -ии: в Брази'лии.",
      },
      sentences: [
        ["Где|туале'т", "Onde fica o banheiro?", 0, "Кто|Ско'лько"],
        ["Я|в|шко'ле", "Eu estou na escola.", 2, "шко'ла|шко'лу"],
        ["Я|живу'|в|Брази'лии", "Eu moro no Brasil.", 2, "из|мой"],
      ],
    },
    {
      title: "Verbos",
      words: [
        ["есть", "comer"],
        ["пить", "beber"],
        ["идти'", "ir (a pé)"],
        ["ви'деть", "ver"],
        ["слу'шать", "ouvir"],
        ["говори'ть", "falar"],
        ["чита'ть", "ler"],
        ["знать", "saber"],
        ["люби'ть", "amar, gostar"],
        ["рабо'тать", "trabalhar"],
      ],
      grammar: {
        title: "Presente: o final muda com a pessoa",
        body: "Чита'ть (ler): я чита'ю, ты чита'ешь, он/она' чита'ет, мы чита'ем, вы чита'ете, они' чита'ют. Verbos como говори'ть usam и: ты говори'шь, он говори'т. Para negar, coloque не antes do verbo: я не зна'ю.",
      },
      sentences: [
        ["Я|чита'ю|кни'гу", "Eu leio um livro.", 1, "чита'ешь|чита'ет"],
        ["Она'|рабо'тает|в|больни'це", "Ela trabalha no hospital.", 1, "рабо'таю|рабо'таешь"],
        ["Ты|говори'шь|по-ру'сски", "Você fala russo?", 1, "говорю'|говори'т"],
      ],
    },
    {
      title: "Tempo",
      words: [
        ["сего'дня", "hoje", "sevódnya"],
        ["за'втра", "amanhã"],
        ["вчера'", "ontem"],
        ["сейча'с", "agora"],
        ["у'тро", "manhã"],
        ["ве'чер", "fim de tarde, noite"],
        ["ночь", "madrugada, noite"],
        ["день", "dia"],
        ["неде'ля", "semana"],
        ["вре'мя", "tempo"],
      ],
      grammar: {
        title: "Passado: -л, -ла, -ло, -ли",
        body: "Tire o -ть do verbo e escolha pelo gênero de quem fez a ação: он чита'л (ele leu), она' чита'ла (ela leu), они' чита'ли (eles leram). Homem diz я рабо'тал; mulher diz я рабо'тала.",
      },
      sentences: [
        ["Вчера'|я|рабо'тал", "Ontem eu trabalhei. (homem)", 2, "рабо'таю|рабо'тали", ["Я|вчера'|рабо'тал", "Я|рабо'тал|вчера'"]],
        ["Она'|чита'ла|кни'гу", "Ela leu um livro.", 1, "чита'л|чита'ли"],
        ["Мы|бы'ли|в|го'роде", "Nós estávamos na cidade.", 1, "был|была'"],
      ],
    },
    {
      title: "Descrever coisas",
      words: [
        ["большо'й", "grande"],
        ["ма'ленький", "pequeno"],
        ["но'вый", "novo"],
        ["ста'рый", "velho"],
        ["дорого'й", "caro, querido"],
        ["дешёвый", "barato"],
        ["вку'сный", "gostoso"],
        ["краси'вый", "bonito"],
        ["хоро'ший", "bom"],
        ["плохо'й", "ruim"],
      ],
      grammar: {
        title: "O adjetivo acompanha o gênero",
        body: "Masculino -ый (ou -ой, -ий), feminino -ая, neutro -ое: но'вый дом, но'вая шко'ла, но'вое я'блоко. O dicionário mostra sempre a forma masculina.",
      },
      sentences: [
        ["Э'то|но'вый|дом", "Esta é uma casa nova.", 1, "но'вая|но'вое"],
        ["Э'то|краси'вая|у'лица", "Esta é uma rua bonita.", 1, "краси'вый|краси'вое"],
        ["Э'то|вку'сное|я'блоко", "Esta é uma maçã gostosa.", 1, "вку'сный|вку'сная"],
      ],
    },
  ];

  units.push(...more);

  const letters = [
    ["А а", "a", "арбу'з", "melancia"], ["Б б", "b", "брат", "irmão"], ["В в", "v", "вода'", "água"],
    ["Г г", "g (gato)", "го'род", "cidade"], ["Д д", "d (dado)", "дом", "casa"], ["Е е", "ye", "есть", "comer"],
    ["Ё ё", "yo", "ёлка", "árvore de Natal"], ["Ж ж", "j (já)", "жена'", "esposa"], ["З з", "z", "зима'", "inverno"],
    ["И и", "i", "и'мя", "nome"], ["Й й", "i curto (pai)", "чай", "chá"], ["К к", "k", "кот", "gato"],
    ["Л л", "l", "луна'", "lua"], ["М м", "m", "ма'ма", "mãe"], ["Н н", "n", "нос", "nariz"],
    ["О о", "o", "окно'", "janela"], ["П п", "p", "па'па", "pai"], ["Р р", "r vibrante", "рука'", "mão"],
    ["С с", "s", "соба'ка", "cachorro"], ["Т т", "t", "такси'", "táxi"], ["У у", "u", "у'тро", "manhã"],
    ["Ф ф", "f", "фильм", "filme"], ["Х х", "rr (carro)", "хлеб", "pão"], ["Ц ц", "ts", "центр", "centro"],
    ["Ч ч", "tch (tchau)", "час", "hora"], ["Ш ш", "ch duro (chá)", "шко'ла", "escola"], ["Щ щ", "ch longo e suave", "щи", "sopa de repolho"],
    ["Ъ ъ", "sinal duro", "объе'кт", "objeto"], ["Ы ы", "i recuado", "сын", "filho"], ["Ь ь", "sinal suave", "день", "dia"],
    ["Э э", "é", "э'то", "isto"], ["Ю ю", "yu", "юг", "sul"], ["Я я", "ya", "я'блоко", "maçã"],
  ].map(([w, r, ex, exPt]) => ({ w, r, ex: stress(ex), exPt }));

  // Agrupadas por dificuldade para quem lê português, não por ordem alfabética.
  const pick = (s) => s.split("").map((c) => letters.find((l) => l.w[0] === c));

  DATA.ru = {
    name: "Russo",
    native: "Русский",
    locale: "ru-RU",
    joiner: " ",
    units: units.map((u) => ({
      title: u.title,
      words: u.words.map(([w, pt, r]) => [stress(w), stress(w), r || translit(stress(w)), pt]),
      grammar: { title: stress(u.grammar.title), body: stress(u.grammar.body) },
      sentences: u.sentences.map(([t, pt, gap, wrong, alt]) => [stress(t), translit(stress(t.replace(/\|/g, " "))), pt, gap, stress(wrong), (alt || []).map(stress)]),
    })),
    scripts: [{
      name: "Cirílico",
      note: "33 letras. Algumas enganam: В é “v”, Н é “n”, Р é “r”, С é “s”.",
      groups: [
        { title: "Iguais ao português", chars: pick("АКМОТЕ") },
        { title: "Falsos amigos", chars: pick("ВНРСУХ") },
        { title: "Formas novas", chars: pick("БГДЗИЙЛПФЭ") },
        { title: "Sons novos", chars: pick("ЁЖЦЧШЩЪЫЬЮЯ") },
      ],
    }],
    sounds: [
      { title: "Ы ou И", tip: "Para o ы, diga “i” puxando a língua para trás, sem arredondar os lábios.", pair: [["был", "byl", "era, estava"], ["бил", "bil", "batia"]] },
      { title: "O sinal suave ь", tip: "Não tem som próprio: encoste o meio da língua no céu da boca ao dizer a consoante.", pair: [["брат", "brat", "irmão"], ["брать", "brat’", "pegar"]] },
      { title: "Ш ou Щ", tip: "Ш é grave, com a língua recuada. Щ é mais longo e agudo, quase sorrindo.", pair: [["шум", "shum", "barulho"], ["щит", "shchit", "escudo"]] },
      { title: "O sem acento vira A", tip: "Só o о tônico soa “o”. Os outros enfraquecem e soam perto de “a”.", pair: [["молоко'", "malakó", "leite"], ["окно'", "aknó", "janela"]] },
      { title: "Consoante final perde a voz", tip: "No fim da palavra, б soa “p”, д soa “t” e г soa “k”.", pair: [["хлеб", "khlyep", "pão"], ["го'род", "górat", "cidade"]] },
    ].map((s) => ({ ...s, tip: stress(s.tip), pair: s.pair.map(([w, r, pt]) => [stress(w), r, pt]) })),
  };
})();
