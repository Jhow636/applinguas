// Gera os áudios do app com a Azure Speech. A chave vem do arquivo .env e nunca entra no app.
//   npm run amostra   duas vozes por idioma em amostras/, para escolher
//   npm run audio     todos os áudios que faltam em public/audio/
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { ITEMS, DATA } from "../src/core.js";
import { VOICES, allClips } from "../src/clips.js";

const KEY = process.env.AZURE_SPEECH_KEY?.trim(), REGION = process.env.AZURE_SPEECH_REGION?.trim().toLowerCase();
const stop = (m) => { console.error(`\n${m}`); process.exit(1); };
if (!KEY || !REGION) stop("Falta preencher AZURE_SPEECH_KEY e AZURE_SPEECH_REGION no arquivo .env.");
if (!/^[a-z0-9]+$/.test(REGION)) stop('A região deve ser o código curto, como "brazilsouth" ou "eastus".');
const URL_TTS = process.env.AZURE_SPEECH_ENDPOINT || `https://${REGION}.tts.speech.microsoft.com/cognitiveservices/v1`;
const INTERVAL = Number(process.env.AUDIO_INTERVAL_MS || 3200); // plano F0: 20 pedidos por minuto

const xml = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function speak(lang, voice, text) {
  const locale = DATA[lang].locale;
  for (let attempt = 1; ; attempt++) {
    let res;
    try {
      res = await fetch(URL_TTS, {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": KEY,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
          "User-Agent": "audio-generator",
        },
        body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${locale}"><voice name="${voice}">${xml(text)}</voice></speak>`,
        signal: AbortSignal.timeout(30000),
      });
    } catch (e) {
      if (attempt < 4) { await sleep(3000); continue; }
      stop(`Não consegui falar com a Azure (${e.cause?.code || e.name}). Confira a internet e a região no .env.`);
    }
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 500) return buf;
      if (attempt < 4) continue;
      stop(`A Azure devolveu um áudio vazio para “${text}”.`);
    }
    if (res.status === 401 || res.status === 403) stop("A Azure recusou a chave. Confira a chave e se a região é a mesma do recurso.");
    if ((res.status === 429 || res.status >= 500) && attempt < 6) { await sleep(INTERVAL * 5); continue; }
    stop(`A Azure respondeu com erro ${res.status} para “${text}”.`);
  }
}

if (process.argv.includes("--amostra")) {
  const tests = [["ja", "ja-JP-NanamiNeural"], ["ja", "ja-JP-KeitaNeural"], ["ru", "ru-RU-SvetlanaNeural"], ["ru", "ru-RU-DmitryNeural"]];
  await mkdir("amostras", { recursive: true });
  for (const [lang, voice] of tests) {
    const text = lang === "ja" ? "こんにちは。昨日、友達と魚を食べました。" : "Здравствуйте! Вчера я была в городе.";
    await writeFile(`amostras/${voice}.mp3`, await speak(lang, voice, text));
    console.log(`amostras/${voice}.mp3`);
    await sleep(INTERVAL);
  }
} else {
  const dir = "public/audio", clips = allClips(ITEMS);
  await mkdir(dir, { recursive: true });
  const have = new Set((await readdir(dir)).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)));
  const missing = [...clips].filter(([id]) => !have.has(id));
  const chars = missing.reduce((n, [, c]) => n + c.text.length, 0);
  console.log(`${clips.size} áudios no total, ${missing.length} para gerar (${chars} caracteres). Tempo mínimo: ${Math.ceil((missing.length * INTERVAL) / 60000)} min.`);
  console.log("Pode interromper: na próxima vez ele continua de onde parou.\n");
  let n = 0;
  for (const [id, { lang, text }] of missing) {
    const started = Date.now();
    await writeFile(`${dir}/${id}.mp3`, await speak(lang, VOICES[lang], text));
    console.log(`${++n}/${missing.length}  ${text}`);
    await sleep(Math.max(0, INTERVAL - (Date.now() - started)));
  }
  // Só remove áudios antigos depois que o conjunto novo está completo.
  for (const id of have) if (!clips.has(id)) await rm(`${dir}/${id}.mp3`);
  await writeFile("src/audio-index.js", `// Gerado por npm run audio. Não edite.\nexport default ${JSON.stringify([...clips.keys()].sort())};\n`);
  console.log("\nPronto. Rode npm run build para colocar os áudios no app.");
}
