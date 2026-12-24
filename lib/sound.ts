// Bunyi pendek untuk cerita 3D, dijana terus dalam browser (tiada fail audio).
// Hidup hanya semasa "Play the story" berjalan. Pelawat yang scroll sendiri tak dengar apa-apa,
// dan browser pun cuma benarkan bunyi selepas butang ditekan.
export type Sound = "settle" | "lock" | "tick" | "whoosh" | "land";

let context: AudioContext | null = null;
let output: GainNode | null = null;
let on = false;
let muting = 0;

const fade = (level: number) => {
  if (context && output) output.gain.setTargetAtTime(level, context.currentTime, 0.03);
};

// Mesti dipanggil dari klik, kalau tak browser sekat.
export function startSound() {
  window.clearTimeout(muting);
  try {
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.connect(context.destination);
    }
  } catch {
    return; // tiada Web Audio: cerita jalan tanpa bunyi
  }
  on = true;
  void context.resume();
  fade(1);
}

// tail: saat untuk biar bunyi terakhir habis dulu.
export function stopSound(tail = 0) {
  window.clearTimeout(muting);
  const mute = () => {
    on = false;
    fade(0);
  };
  if (tail) muting = window.setTimeout(mute, tail * 1000);
  else mute();
}

export function play(sound: Sound, step = 0) {
  if (!on || !context || !output || document.hidden) return;
  if (context.state !== "running") void context.resume();
  build(context, output, sound, context.currentTime + 0.01, step);
}

function tone(
  ctx: BaseAudioContext,
  out: AudioNode,
  at: number,
  { from, to = from, level, attack = 0.002, length }: { from: number; to?: number; level: number; attack?: number; length: number },
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length * 0.6);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

function noise(ctx: BaseAudioContext, length: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  return source;
}

export function build(ctx: BaseAudioContext, out: AudioNode, sound: Sound, at: number, step = 0) {
  if (sound === "tick") {
    // Naik satu nada setiap gelang jubin (skala pentatonik).
    const pitch = 880 * 2 ** ([0, 2, 4, 7, 9][step % 5] / 12);
    tone(ctx, out, at, { from: pitch, level: 0.07, length: 0.12 });
    tone(ctx, out, at, { from: pitch * 3, level: 0.015, length: 0.04 });
    return;
  }
  if (sound === "land") {
    // Nota rendah, dengan nada atas supaya speaker telefon pun dengar.
    tone(ctx, out, at, { from: 110, level: 0.2, attack: 0.012, length: 1.6 });
    tone(ctx, out, at, { from: 220, level: 0.1, attack: 0.012, length: 1.2 });
    tone(ctx, out, at, { from: 330, level: 0.04, attack: 0.012, length: 0.8 });
    return;
  }

  const whoosh = sound === "whoosh";
  const k = sound === "settle" ? 0.45 : 1;
  const length = whoosh ? 0.7 : 0.03;
  const source = noise(ctx, length);
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  filter.type = "bandpass";
  gain.gain.setValueAtTime(0.0001, at);
  if (whoosh) {
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(260, at);
    filter.frequency.exponentialRampToValueAtTime(1500, at + 0.3);
    filter.frequency.exponentialRampToValueAtTime(380, at + length);
    gain.gain.exponentialRampToValueAtTime(0.22, at + 0.26);
  } else {
    // Klik: hujung tajam dari bunyi desir, badan dari nada rendah.
    filter.Q.value = 0.8;
    filter.frequency.value = 2400;
    gain.gain.linearRampToValueAtTime(0.28 * k, at + 0.001);
    tone(ctx, out, at, { from: 320, to: 130, level: 0.26 * k, length: 0.13 });
  }
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(at);
  source.stop(at + length);
}
