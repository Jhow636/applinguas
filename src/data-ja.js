// Conteúdo de japonês.
// words:     [escrita, kana, romaji, português]
// sentences: [blocos separados por |, romaji, português, índice da lacuna, opções erradas, ordens alternativas]
import { DATA } from "./data.js";
import more from "./data-ja-2.js";

DATA.ja = {
  name: "Japonês",
  native: "日本語",
  locale: "ja-JP",
  joiner: "",
  units: [
    {
      title: "Cumprimentos",
      words: [
        ["こんにちは", "こんにちは", "konnichiwa", "olá, boa tarde"],
        ["おはよう", "おはよう", "ohayou", "bom dia"],
        ["こんばんは", "こんばんは", "konbanwa", "boa noite (ao chegar)"],
        ["ありがとう", "ありがとう", "arigatou", "obrigado(a)"],
        ["すみません", "すみません", "sumimasen", "com licença, desculpe"],
        ["はい", "はい", "hai", "sim"],
        ["いいえ", "いいえ", "iie", "não"],
        ["さようなら", "さようなら", "sayounara", "adeus"],
      ],
      grammar: {
        title: "A は B です: dizer o que algo é",
        body: "は marca o assunto da frase e です fecha a frase com educação, como o nosso “é”. Quando é partícula, は se escreve “ha” mas se lê “wa”. Para negar, troque です por じゃないです.",
      },
      sentences: [
        ["私|は|学生|です", "watashi wa gakusei desu", "Eu sou estudante.", 1, "を|の"],
        ["これ|は|水|です", "kore wa mizu desu", "Isto é água.", 3, "か|に"],
        ["私|は|先生|じゃないです", "watashi wa sensei ja nai desu", "Eu não sou professor(a).", 3, "です|ください"],
      ],
    },
    {
      title: "Pessoas",
      words: [
        ["私", "わたし", "watashi", "eu"],
        ["あなた", "あなた", "anata", "você"],
        ["友達", "ともだち", "tomodachi", "amigo(a)"],
        ["家族", "かぞく", "kazoku", "família"],
        ["母", "はは", "haha", "(minha) mãe"],
        ["父", "ちち", "chichi", "(meu) pai"],
        ["先生", "せんせい", "sensei", "professor(a)"],
        ["学生", "がくせい", "gakusei", "estudante"],
      ],
      grammar: {
        title: "の: de quem é",
        body: "の liga duas palavras e funciona como o nosso “de”, só que ao contrário: primeiro vem o dono, depois a coisa. 母の本 é, ao pé da letra, “mãe の livro”, ou seja, “o livro da minha mãe”.",
      },
      sentences: [
        ["私|の|友達|です", "watashi no tomodachi desu", "É meu amigo.", 1, "は|を"],
        ["これ|は|母|の|本|です", "kore wa haha no hon desu", "Este é o livro da minha mãe.", 3, "は|に"],
        ["父|は|先生|です", "chichi wa sensei desu", "Meu pai é professor.", 1, "の|を"],
      ],
    },
    {
      title: "Números",
      words: [
        ["一", "いち", "ichi", "um (1)"],
        ["二", "に", "ni", "dois (2)"],
        ["三", "さん", "san", "três (3)"],
        ["四", "よん", "yon", "quatro (4)"],
        ["五", "ご", "go", "cinco (5)"],
        ["六", "ろく", "roku", "seis (6)"],
        ["七", "なな", "nana", "sete (7)"],
        ["八", "はち", "hachi", "oito (8)"],
        ["九", "きゅう", "kyuu", "nove (9)"],
        ["十", "じゅう", "juu", "dez (10)"],
      ],
      grammar: {
        title: "か: fazer perguntas",
        body: "Para perguntar, coloque か no fim da frase. A ordem das palavras não muda. Na escrita formal, o ponto final 。 costuma ocupar o lugar da interrogação.",
      },
      sentences: [
        ["これ|は|いくら|です|か", "kore wa ikura desu ka", "Quanto custa isto?", 4, "を|の"],
        ["今|何時|です|か", "ima nanji desu ka", "Que horas são agora?", 1, "いくら|どこ"],
        ["あなた|は|学生|です|か", "anata wa gakusei desu ka", "Você é estudante?", 4, "は|に"],
      ],
    },
    {
      title: "Comida e bebida",
      words: [
        ["水", "みず", "mizu", "água"],
        ["ご飯", "ごはん", "gohan", "arroz, refeição"],
        ["魚", "さかな", "sakana", "peixe"],
        ["肉", "にく", "niku", "carne"],
        ["野菜", "やさい", "yasai", "verduras, legumes"],
        ["お茶", "おちゃ", "ocha", "chá"],
        ["卵", "たまご", "tamago", "ovo"],
        ["りんご", "りんご", "ringo", "maçã"],
      ],
      grammar: {
        title: "を: o alvo da ação",
        body: "を (lido “o”) vem logo depois daquilo que você come, bebe, lê ou compra. O verbo fica sempre no fim. Para pedir algo, use 〜をください.",
      },
      sentences: [
        ["水|を|飲みます", "mizu o nomimasu", "Bebo água.", 1, "は|に"],
        ["魚|を|食べます", "sakana o tabemasu", "Como peixe.", 2, "飲みます|読みます"],
        ["お茶|を|ください", "ocha o kudasai", "Um chá, por favor.", 2, "です|飲みます"],
      ],
    },
    {
      title: "Lugares",
      words: [
        ["駅", "えき", "eki", "estação"],
        ["家", "いえ", "ie", "casa"],
        ["学校", "がっこう", "gakkou", "escola"],
        ["店", "みせ", "mise", "loja"],
        ["病院", "びょういん", "byouin", "hospital"],
        ["空港", "くうこう", "kuukou", "aeroporto"],
        ["トイレ", "といれ", "toire", "banheiro"],
        ["道", "みち", "michi", "rua, caminho"],
      ],
      grammar: {
        title: "に e で: para onde e onde",
        body: "に marca o destino: 学校に行きます, “vou à escola”. で marca o lugar onde a ação acontece: 家で食べます, “como em casa”. Para perguntar onde fica algo, use どこ.",
      },
      sentences: [
        ["駅|は|どこ|です|か", "eki wa doko desu ka", "Onde fica a estação?", 2, "いくら|何時"],
        ["学校|に|行きます", "gakkou ni ikimasu", "Vou à escola.", 1, "で|を"],
        ["家|で|食べます", "ie de tabemasu", "Como em casa.", 1, "に|を"],
      ],
    },
    {
      title: "Verbos",
      words: [
        ["食べる", "たべる", "taberu", "comer"],
        ["飲む", "のむ", "nomu", "beber"],
        ["行く", "いく", "iku", "ir"],
        ["来る", "くる", "kuru", "vir"],
        ["見る", "みる", "miru", "ver"],
        ["聞く", "きく", "kiku", "ouvir, perguntar"],
        ["話す", "はなす", "hanasu", "falar"],
        ["読む", "よむ", "yomu", "ler"],
      ],
      grammar: {
        title: "ます e ません: forma educada",
        body: "O dicionário mostra a forma simples (食べる). Ao falar com quem você não conhece bem, use ます: 食べます. Para negar, ません: 食べません. O verbo não muda conforme a pessoa: eu, você e eles usam a mesma forma.",
      },
      sentences: [
        ["肉|を|食べません", "niku o tabemasen", "Não como carne.", 2, "食べます|食べました"],
        ["日本語|を|話します", "nihongo o hanashimasu", "Falo japonês.", 2, "食べます|行きます"],
        ["友達|は|本|を|読みます", "tomodachi wa hon o yomimasu", "Meu amigo lê livros.", 3, "は|で"],
      ],
    },
    {
      title: "Tempo",
      words: [
        ["今日", "きょう", "kyou", "hoje"],
        ["明日", "あした", "ashita", "amanhã"],
        ["昨日", "きのう", "kinou", "ontem"],
        ["今", "いま", "ima", "agora"],
        ["朝", "あさ", "asa", "manhã"],
        ["夜", "よる", "yoru", "noite"],
        ["時間", "じかん", "jikan", "tempo, hora"],
        ["週末", "しゅうまつ", "shuumatsu", "fim de semana"],
      ],
      grammar: {
        title: "ました: passado",
        body: "Troque ます por ました e a frase vai para o passado: 食べました, “comi”. O passado negativo é ませんでした. Não há tempo futuro: a forma ます com 明日 já indica o futuro.",
      },
      sentences: [
        ["昨日|魚|を|食べました", "kinou sakana o tabemashita", "Ontem comi peixe.", 3, "食べます|食べません", ["魚|を|昨日|食べました"]],
        ["明日|学校|に|行きます", "ashita gakkou ni ikimasu", "Amanhã vou à escola.", 3, "行きました|行きませんでした", ["学校|に|明日|行きます"]],
        ["今日|本|を|読みました", "kyou hon o yomimashita", "Hoje li um livro.", 2, "に|の", ["本|を|今日|読みました"]],
      ],
    },
    {
      title: "Descrever coisas",
      words: [
        ["大きい", "おおきい", "ookii", "grande"],
        ["小さい", "ちいさい", "chiisai", "pequeno"],
        ["新しい", "あたらしい", "atarashii", "novo"],
        ["古い", "ふるい", "furui", "velho (coisas)"],
        ["高い", "たかい", "takai", "caro, alto"],
        ["安い", "やすい", "yasui", "barato"],
        ["おいしい", "おいしい", "oishii", "gostoso"],
        ["楽しい", "たのしい", "tanoshii", "divertido"],
      ],
      grammar: {
        title: "Adjetivos em い",
        body: "O adjetivo vem antes do substantivo: 新しい店, “loja nova”. Ele mesmo se conjuga: para negar, troque o い final por くない. Assim, 高い vira 高くない, “não é caro”. A exceção é いい (bom), que vira よくない.",
      },
      sentences: [
        ["新しい|店|です", "atarashii mise desu", "É uma loja nova.", 0, "新しくない|食べる"],
        ["この|店|は|高くない|です", "kono mise wa takakunai desu", "Esta loja não é cara.", 3, "高い|安い"],
        ["この|魚|は|おいしい|です", "kono sakana wa oishii desu", "Este peixe é gostoso.", 2, "を|に"],
      ],
    },
  ],
  sounds: [
    { title: "Vogal longa ou curta", tip: "Segure a vogal longa pelo dobro do tempo. Só isso já muda a palavra.", pair: [["おばさん", "obasan", "tia"], ["おばあさん", "obaasan", "avó"]] },
    { title: "O pequeno っ", tip: "É uma pausa curta antes da consoante, como um soluço silencioso.", pair: [["きて", "kite", "venha"], ["きって", "kitte", "selo"]] },
    { title: "O r japonês", tip: "Um toque rápido da língua, igual ao r de “caro”. Nunca como o de “rato”.", pair: [["そら", "sora", "céu"], ["とり", "tori", "pássaro"]] },
    { title: "U quase mudo", tip: "Entre consoantes surdas e no fim de です e ます, o u praticamente some.", pair: [["です", "desu → “dess”", "é"], ["すき", "suki → “ski”", "gostar"]] },
    { title: "Sem chiado no ti e no di", tip: "て e で soam “tê” e “dê”, nunca “tchi” e “dji”.", pair: [["て", "te", "mão"], ["でんわ", "denwa", "telefone"]] },
  ],
};

DATA.ja.units.push(...more);

// Silabários: o katakana sai do hiragana, porque os dois blocos Unicode são paralelos.
(function () {
  const rows = [
    ["Vogais e K, S", "あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso"],
    ["T, N, H", "たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho"],
    ["M, Y, R, W, N", "まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をo んn"],
    ["Sons derivados", "がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo"],
  ];
  const parse = (s, shift) => s.split(" ").map((x) => ({
    w: String.fromCharCode(x.charCodeAt(0) + shift),
    r: x.slice(1),
  }));
  DATA.ja.scripts = [
    { name: "Hiragana", note: "Usado em palavras japonesas e na gramática. Comece por ele.", groups: rows.map(([t, s]) => ({ title: t, chars: parse(s, 0) })) },
    { name: "Katakana", note: "Mesmos sons, usado em palavras estrangeiras: トイレ, コーヒー.", groups: rows.map(([t, s]) => ({ title: t, chars: parse(s, 0x60) })) },
  ];
})();
