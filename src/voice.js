// Fala: primeiro o áudio gravado; se não houver, a voz do aparelho.
import { DATA } from "./data.js";
import { VOICES, clipId, speechText } from "./clips.js";
import clipList from "./audio-index.js";
import { state } from "./core.js";

const clips = new Set(clipList);
const recorded = (lang) => clipList.some((id) => id.startsWith(`${lang}-`));
const synth = globalThis.speechSynthesis;
const blobs = new Map();
let player, turn = 0, keep, cut = -1e9; // cut: quando a última fala foi cancelada

function systemVoice(lang) {
  if (!synth) return null;
  // Eddy, Flo e companhia são vozes robóticas do iOS: só servem se não houver outra.
  const best = (v) => /premium/i.test(v.name) ? 3 : /enhanced|natural|aprimorad/i.test(v.name) ? 2
    : /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|avó|avô)(\s|$)/i.test(v.name) ? 0 : 1;
  return synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang)).sort((a, b) => best(b) - best(a) || /br/i.test(b.lang) - /br/i.test(a.lang))[0] || null;
}

function utter(lang, text, rate) {
  const v = systemVoice(lang), u = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ""));
  if (v) u.voice = v;
  u.lang = DATA[lang]?.locale || "pt-BR"; u.rate = rate;
  return u;
}

const speakSystem = (lang, text, slow, on, mine) => Voice.canSystem(lang)
  ? enqueue([utter(lang, text, slow ? 0.5 : state.rate)], on, mine) : on.error?.("sem voz neste idioma");

function enqueue(list, on, mine) {
  list[0].onstart = () => on.start?.();
  list.at(-1).onend = () => { if (mine === turn) on.end?.(); };
  for (const u of list) u.onerror = (e) => { if (mine === turn) on.error?.(e.error); };
  keep = list; // sem esta referência o Safari pode descartar a fala antes de terminar
  if (synth.speaking || synth.pending || performance.now() - cut < 80) {
    synth.cancel(); // falar logo após cancelar é ignorado no iOS
    setTimeout(() => { if (mine === turn) list.forEach((u) => synth.speak(u)); }, 80);
  } else list.forEach((u) => synth.speak(u));
  if (synth.paused) synth.resume();
}

// O Safari pede áudio em pedaços, o que falha com arquivos vindos do cache offline; um blob evita isso.
async function clipUrl(id) {
  if (!blobs.has(id)) {
    const res = await fetch(`./audio/${id}.mp3`);
    if (!res.ok) throw new Error(`áudio ${res.status}`);
    blobs.set(id, URL.createObjectURL(await res.blob()));
  }
  return blobs.get(id);
}

async function speakClip(id, slow, on, mine) {
  player ||= new Audio();
  player.pause();
  const url = await clipUrl(id);
  if (mine !== turn) return;
  player.onended = () => on.end?.();
  player.src = url;
  player.playbackRate = slow ? 0.6 : Math.max(0.7, state.rate + 0.1);
  await player.play();
  if (mine === turn) on.start?.();
}

export const Voice = {
  // O Safari às vezes devolve a lista vazia mesmo tendo vozes: nesse caso vale tentar só pelo idioma.
  canSystem: (lang) => !!synth && (!synth.getVoices().length || !!systemVoice(lang)),
  can: (lang) => recorded(lang) || Voice.canSystem(lang),
  label: (lang) => recorded(lang) ? `gravada, ${VOICES[lang].split("-")[2].replace("Neural", "")}`
    : systemVoice(lang)?.name || (Voice.canSystem(lang) ? "voz padrão do sistema" : "nenhuma voz neste aparelho"),
  say(lang, text, slow, on = {}) {
    const mine = ++turn, id = clipId(lang, text);
    if (!clips.has(id)) return speakSystem(lang, text, slow, on, mine);
    synth?.cancel();
    speakClip(id, slow, on, mine).catch(() => { if (mine === turn) speakSystem(lang, text, slow, on, mine); });
  },
  // Lê trechos em línguas diferentes, um depois do outro. Sem voz na língua do trecho, usa a em português.
  sayParts(parts, on = {}) {
    const mine = ++turn;
    player?.pause();
    enqueue(parts.map((p) => { const l = Voice.canSystem(p.lang) ? p.lang : "pt"; return utter(l, p.text, l === "pt" ? 1 : state.rate); }), on, mine);
  },
  stop() { turn++; if (synth?.speaking || synth?.pending) cut = performance.now(); player?.pause(); synth?.cancel(); },
};
export const sayItem = (it, slow, on) => Voice.say(it.lang, speechText(it), slow, on);
export const clipFiles = clipList.map((id) => `./audio/${id}.mp3`);
