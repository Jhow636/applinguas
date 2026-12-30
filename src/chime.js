// Sons curtos gerados na hora, sem arquivos de áudio.
import { state } from "./core.js";

// [frequência em Hz, início em segundos]
const NOTES = {
  right: [[659, 0], [988, 0.09]],
  wrong: [[262, 0], [220, 0.12]],
  done: [[523, 0], [659, 0.11], [784, 0.22], [1047, 0.33]],
};
let ctx;

export function chime(kind) {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!state.sound || !Ctx) return;
  ctx ||= new Ctx();
  if (ctx.state !== "running") ctx.resume(); // o iOS só libera dentro de um toque
  for (const [freq, at] of NOTES[kind]) {
    const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + at;
    osc.type = "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  }
}
