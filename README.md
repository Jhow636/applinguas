# Línguas

App web instalável (PWA) para estudar japonês, russo e a gramática de italiano e francês em português.

- `npm run dev`: abre em http://localhost:5173 para desenvolver
- `npm test`: testa conteúdo, exercícios e repetição espaçada
- `npm run build`: gera a pasta `dist`, que é o que vai para a hospedagem (HTTPS)

- `npm start`: serve a pasta `dist` e o duelo entre amigos (WebSocket) na porta 8080. `PORT` e `HOST` mudam a porta e o endereço.

O duelo entre amigos precisa desse servidor. Na Vercel ele roda em `api/ws.js`, com as salas na memória da função. Em uma hospedagem só de arquivos, o resto do app funciona, mas esse duelo não.

## Onde mexer

- `src/data-ja.js`, `src/data-ja-2.js`, `src/data-ru.js` e `src/data-ru-2.js`: palavras, frases, gramática e sons. O formato está no topo de cada arquivo. O progresso é ligado à grafia da palavra, então corrigir a grafia reinicia aquela palavra.
- `src/data-it-a.js` (A1 e A2) e `src/data-it-b.js` (B1 a C1): curso de gramática italiana
- `src/data-fr-a.js` (A1 e A2) e `src/data-fr-b.js` (B1 a C1): curso de gramática francesa. Texto, tabela, frases e motivos ficam juntos. `src/sounds-fr.js` tem os sons e `src/gloss-fr.js`, a tradução das tabelas.
- `src/exercises.js`: tipos e ordem dos exercícios
- `src/duel-rules.js`: adversários, dificuldade e pontuação do duelo
- `server/rooms.mjs`: salas, perguntas, tempo e placar do duelo entre amigos. A tela fica em `src/online.js`.
- `src/explain.js`: divide a explicação entre a voz em português e a da língua. Palavra italiana nova numa explicação entra na lista dele.
- `src/league.js`: ligas e quantos pontos cada uma pede
- `src/core.js`: progresso salvo, revisão espaçada e voz
- `public/sw.js`: uso offline. Arquivo novo em `dist` precisa entrar na lista `FILES`.
- `src/clips.js`: vozes usadas nos áudios

## Áudios gravados

Preencha `.env` com a chave da Azure Speech e rode `npm run amostra` (para comparar vozes), `npm run audio` e `npm run build`. Depois de adicionar palavras, rode `npm run audio` de novo: ele gera só o que falta.

## Tradução livre, pronúncia e motivos dos erros

- `src/translate.js` corrige a tradução digitada comparando com a frase do curso e suas variantes. Não usa IA: uma tradução correta, mas diferente, pode ser aceita pela própria pessoa.
- `src/why.js` monta o quadro "Sua resposta, Correto, Motivo". Em italiano, cada frase tem o próprio motivo em `src/data-it-more-a.js` e `-b.js`; em japonês e russo, aparece a regra do tópico.
- `src/sounds-it.js` tem os sons do italiano. `src/gloss-it.js` traduz os exemplos das explicações.
- `src/scope.js` guarda a escolha de níveis e tópicos do duelo e da tradução.
- Os temas de italiano seguem o índice de https://onlineitalianclub.com. Textos e exemplos são próprios.
- Os temas de francês seguem o índice por nível de https://www.lawlessfrench.com. Textos e exemplos são próprios.
