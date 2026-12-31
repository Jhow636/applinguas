// Gravar a própria voz e, quando o aparelho permite, pedir ao reconhecedor para transcrever.
import { DATA, frSound, similarity } from "./core.js";

const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export const canRecognize = !!Recognition;
export const canRecord = !!(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder);

export function recognize(it) {
  return new Promise((resolve) => {
    const r = new Recognition();
    r.lang = DATA[it.lang].locale;
    r.maxAlternatives = 5;
    let out = { error: "Não ouvi nada. Fale logo depois de tocar no botão." };
    const guard = setTimeout(() => r.abort(), 10000);
    r.onresult = (e) => {
      const best = [...e.results[0]].map((a) => ({
        text: a.transcript,
        score: Math.max(...[it.w, it.k].filter(Boolean).map((x) => Math.max(similarity(x, a.transcript), it.lang === "fr" ? similarity(frSound(x), frSound(a.transcript)) : 0))),
      })).sort((a, b) => b.score - a.score)[0];
      out = best;
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed") out = { error: "O microfone ou o reconhecimento de voz está bloqueado. Libere nos Ajustes do iPhone, ou use Gravar e compare de ouvido." };
      else if (e.error !== "no-speech" && e.error !== "aborted") out = { error: "O reconhecimento de voz não funcionou agora. Use Gravar e compare de ouvido." };
    };
    r.onend = () => { clearTimeout(guard); resolve(out); };
    try { r.start(); } catch { clearTimeout(guard); resolve({ error: "O reconhecimento de voz não abriu. Use Gravar e compare de ouvido." }); }
  });
}

let rec = null;
export async function startRecording(onDone) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chunks = [];
  rec = new MediaRecorder(stream);
  const mine = rec;
  mine.ondataavailable = (e) => chunks.push(e.data);
  mine.onstop = () => {
    stream.getTracks().forEach((t) => t.stop());
    if (rec === mine) rec = null;
    onDone(URL.createObjectURL(new Blob(chunks, { type: mine.mimeType })));
  };
  mine.start();
  setTimeout(() => mine.state === "recording" && mine.stop(), 10000);
}
export function stopRecording() { if (rec?.state === "recording") rec.stop(); }
