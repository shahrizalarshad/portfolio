// Muzik dan bunyi untuk "Play the story". Fail audio dijana oleh audio/score.py (gubahan asal).
// Hidup hanya semasa cerita berjalan. Pelawat yang scroll sendiri tak dengar dan tak muat turun apa-apa.
export type Sound = "settle" | "lock" | "tick" | "whoosh" | "land";
export type Mood = keyof typeof MOODS;

const FILES = ["pulse", "drums", "theme", "riser", "hit", "tile", "thud", "whoosh", "finale"] as const;
type File = (typeof FILES)[number];

// Sama dengan audio/score.py: 116 bpm, 8 bar, PAD di hujung loop.
const BAR = (60 / 116) * 4;
const LOOP = BAR * 8;
const PAD = 0.25;
const RISER = 5;

const LAYERS = ["pulse", "drums", "theme"] as const;
const MOODS = {
  drive: { pulse: 0.5, drums: 0.6, theme: 0 },
  hero: { pulse: 0.4, drums: 0.62, theme: 0.44 },
  closing: { pulse: 0.36, drums: 0, theme: 0.34 },
  calm: { pulse: 0.34, drums: 0, theme: 0 },
};
const TILE_STEPS = [0, 3, 7, 12, 15]; // naik ikut kord D minor

type Run = {
  bus: GainNode;
  mood: Mood | null;
  peak: number; // bila blok akan berkunci (performance.now), 0 kalau tiada
  bed: { start: number; gains: Record<(typeof LAYERS)[number], GainNode> } | null;
  loops: AudioBufferSourceNode[];
  riser: GainNode | null;
  landed: boolean;
};

let context: AudioContext | null = null;
let master: AudioNode | null = null;
let run: Run | null = null;
let files: Promise<ArrayBuffer[]> | null = null;
let sounds: Record<File, AudioBuffer> | null = null;

// Boleh dipanggil awal (tetikus menghampiri butang), supaya muzik sedia bila ditekan.
export function prepareSound() {
  files ??= Promise.all(
    FILES.map(async (name) => {
      const response = await fetch(`/audio/${name}.mp3`);
      if (!response.ok) throw new Error(`${name}: ${response.status}`);
      return response.arrayBuffer();
    }),
  );
  files.catch(() => {
    files = null; // cuba lagi lain kali
  });
  return files;
}

async function decode(ctx: AudioContext) {
  if (sounds) return;
  const raw = await prepareSound();
  // slice: decodeAudioData mengosongkan buffer asal.
  const ready = await Promise.all(raw.map((data) => ctx.decodeAudioData(data.slice(0))));
  sounds = Object.fromEntries(FILES.map((name, i) => [name, ready[i]])) as Record<File, AudioBuffer>;
}

// Mesti dipanggil dari klik, kalau tak browser sekat.
export function startSound() {
  stopSound();
  try {
    if (!context) {
      context = new AudioContext();
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      limiter.connect(context.destination);
      master = limiter;
    }
  } catch {
    return; // tiada Web Audio: cerita jalan tanpa bunyi
  }
  void context.resume();
  const bus = context.createGain();
  bus.gain.value = 0.7;
  bus.connect(master!);
  const mine: Run = { bus, mood: null, peak: 0, bed: null, loops: [], riser: null, landed: false };
  run = mine;
  decode(context).then(
    () => {
      if (run === mine) catchUp();
    },
    (error) => console.warn("Muzik tak dapat dimuat, cerita jalan tanpa bunyi.", error),
  );
}

// tail: saat untuk biar bunyi terakhir habis dulu.
export function stopSound(tail = 0) {
  const old = run;
  if (!old || !context) return;
  if (tail) {
    fadeBed(old, 0.15);
    window.setTimeout(() => {
      if (run === old) stopSound();
    }, tail * 1000);
    return;
  }
  run = null;
  old.bus.gain.setTargetAtTime(0, context.currentTime, 0.08);
  window.setTimeout(() => {
    old.loops.forEach((source) => source.stop());
    old.bus.disconnect();
  }, 600);
}

// Cerita sedang menuju blok yang berkunci dalam sekian saat.
export function buildUp(seconds: number) {
  if (!run) return;
  run.peak = performance.now() + seconds * 1000;
  catchUp();
}

export function setMood(mood: Mood) {
  if (!run || run.mood === mood) return;
  run.mood = mood;
  catchUp();
}

export function play(sound: Sound, step = 0) {
  if (!run || !context || !sounds) return;
  if (sound === "settle") voice("thud", 0.5);
  else if (sound === "tick") voice("tile", 0.42, 2 ** (TILE_STEPS[step % 5] / 12));
  else if (sound === "whoosh") voice("whoosh", 0.7);
  else if (sound === "lock") {
    run.riser?.gain.setTargetAtTime(0, context.currentTime, 0.02);
    run.riser = null;
    run.peak = 0;
    voice("hit", 0.85);
    run.mood ??= "drive";
    catchUp(); // bar pertama bermula tepat pada hentakan
  } else if (!run.landed) {
    run.landed = true;
    fadeBed(run, 0.45); // lagu larut ke dalam penutup
    voice("finale", 0.8);
  }
}

// Samakan bunyi dengan keadaan cerita sekarang. Selamat dipanggil bila-bila masa.
function catchUp() {
  if (!run || !context || !sounds || run.landed) return;
  const now = context.currentTime;
  if (!run.mood) {
    const left = (run.peak - performance.now()) / 1000;
    if (run.peak && !run.riser && left > 0.4) {
      run.riser = voice("riser", 0.8, 1, Math.max(0, left - RISER), Math.max(0, RISER - left));
    }
    return;
  }
  const levels = MOODS[run.mood];
  if (!run.bed) {
    const gains = {} as Record<(typeof LAYERS)[number], GainNode>;
    for (const name of LAYERS) {
      const source = context.createBufferSource();
      source.buffer = sounds[name];
      source.loop = true;
      source.loopStart = PAD;
      source.loopEnd = PAD + LOOP;
      gains[name] = context.createGain();
      gains[name].gain.value = levels[name];
      source.connect(gains[name]).connect(run.bus);
      source.start(now, PAD);
      run.loops.push(source);
    }
    run.bed = { start: now, gains };
    return;
  }
  // Tukar lapisan pada permulaan bar seterusnya, supaya kedengaran macam digubah.
  const bar = run.bed.start + Math.ceil((now - run.bed.start) / BAR) * BAR;
  for (const name of LAYERS) {
    const gain = run.bed.gains[name].gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(levels[name], bar, levels[name] ? 0.04 : 0.5);
  }
}

function fadeBed(target: Run, seconds: number) {
  if (!context || !target.bed) return;
  for (const name of LAYERS) {
    const gain = target.bed.gains[name].gain;
    gain.cancelScheduledValues(context.currentTime);
    gain.setTargetAtTime(0, context.currentTime, seconds);
  }
}

function voice(name: File, level: number, rate = 1, delay = 0, offset = 0) {
  const source = context!.createBufferSource();
  const gain = context!.createGain();
  source.buffer = sounds![name];
  source.playbackRate.value = rate;
  gain.gain.value = level;
  source.connect(gain).connect(run!.bus);
  source.start(context!.currentTime + delay, offset);
  return gain;
}
