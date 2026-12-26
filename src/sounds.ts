const MUTE_KEY = "animal-sudoku-muted";

const SOUND_URLS: Record<number, string> = {
  1: "./sounds/cat.mp3",
  2: "./sounds/dog.mp3",
  3: "./sounds/bear.mp3",
  4: "./sounds/fox.mp3",
  5: "./sounds/owl.mp3",
  6: "./sounds/frog.mp3",
  7: "./sounds/rooster.mp3",
  8: "./sounds/elephant.mp3",
  9: "./sounds/whale.mp3",
};

let context: AudioContext | null = null;
let muted = readMuted();
let silentUnlockPlayed = false;
const encoded = new Map<number, Promise<ArrayBuffer | null>>();
const buffers = new Map<number, AudioBuffer>();
const decoding = new Map<number, Promise<AudioBuffer | null>>();
const htmlClips = new Map<number, HTMLAudioElement>();

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem(MUTE_KEY, next ? "1" : "0");
  } catch {
    // Ignore storage failures; mute still applies for this session.
  }
}

function audioContext(): AudioContext | null {
  const Ctor =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!context) context = new Ctor();
  return context;
}

function resumeIfNeeded(ctx: AudioContext): void {
  if (ctx.state !== "running") {
    void ctx.resume();
  }
}

function whenRunning(ctx: AudioContext, start: () => void): void {
  if (ctx.state !== "running") {
    void ctx.resume().then(start).catch(() => undefined);
    return;
  }
  start();
}

function playSilentUnlock(ctx: AudioContext): void {
  if (silentUnlockPlayed) return;
  silentUnlockPlayed = true;
  try {
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    silentUnlockPlayed = false;
  }
}

function fetchClip(id: number): Promise<ArrayBuffer | null> {
  const cached = encoded.get(id);
  if (cached) return cached;
  const url = SOUND_URLS[id];
  const task = url
    ? fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error(`Missing sound ${url}`);
          return response.arrayBuffer();
        })
        .catch(() => null)
    : Promise.resolve(null);
  encoded.set(id, task);
  return task;
}

function decodeClip(id: number): Promise<AudioBuffer | null> {
  const ready = buffers.get(id);
  if (ready) return Promise.resolve(ready);
  const existing = decoding.get(id);
  if (existing) return existing;
  const ctx = audioContext();
  if (!ctx) return Promise.resolve(null);
  const task = fetchClip(id)
    .then((data) => {
      if (!data) return null;
      return ctx.decodeAudioData(data.slice(0));
    })
    .then((buffer) => {
      if (buffer) buffers.set(id, buffer);
      return buffer;
    })
    .catch(() => null)
    .finally(() => {
      decoding.delete(id);
    });
  decoding.set(id, task);
  return task;
}

function htmlClip(id: number): HTMLAudioElement | null {
  const url = SOUND_URLS[id];
  if (!url) return null;
  const existing = htmlClips.get(id);
  if (existing) return existing;
  const audio = new Audio(url);
  audio.preload = "auto";
  htmlClips.set(id, audio);
  return audio;
}

function playHtmlClip(id: number): void {
  const audio = htmlClip(id);
  if (!audio) return;
  try {
    audio.pause();
    audio.currentTime = 0;
    audio.volume = 0.95;
    void audio.play().catch(() => undefined);
  } catch {
    // Ignore fallback playback failures.
  }
}

function preloadSounds(): void {
  for (const id of Object.keys(SOUND_URLS)) {
    const animal = Number(id);
    void fetchClip(animal);
    void htmlClip(animal)?.load();
    if (context) void decodeClip(animal);
  }
}

export function unlockAudio(): void {
  const ctx = audioContext();
  if (ctx) {
    resumeIfNeeded(ctx);
    playSilentUnlock(ctx);
  }
  preloadSounds();
}

function playBuffer(buffer: AudioBuffer): boolean {
  const ctx = audioContext();
  if (!ctx) return false;
  try {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = 0.95;
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    return true;
  } catch {
    return false;
  }
}

function master(ctx: AudioContext): GainNode {
  const gain = ctx.createGain();
  gain.gain.value = 0.9;
  gain.connect(ctx.destination);
  return gain;
}

function envelope(gain: GainNode, start: number, duration: number, peak: number, attack = 0.02): void {
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
}

function osc(
  ctx: AudioContext,
  dest: AudioNode,
  type: OscillatorType,
  frequency: number,
  start: number,
  duration: number,
  peak: number,
  points?: Array<[number, number]>,
): void {
  const node = ctx.createOscillator();
  const gain = ctx.createGain();
  node.type = type;
  node.frequency.setValueAtTime(frequency, start);
  if (points) {
    for (const [time, value] of points) {
      node.frequency.exponentialRampToValueAtTime(Math.max(40, value), start + time);
    }
  }
  envelope(gain, start, duration, peak);
  node.connect(gain);
  gain.connect(dest);
  node.start(start);
  node.stop(start + duration + 0.03);
}

function playSynth(build: (ctx: AudioContext, now: number, out: AudioNode) => void): void {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  const start = () => build(ctx, ctx.currentTime + 0.01, master(ctx));
  whenRunning(ctx, start);
}

export function playWrong(): void {
  playSynth((ctx, now, out) => {
    osc(ctx, out, "square", 196, now, 0.14, 0.045, [[0.14, 150]]);
    osc(ctx, out, "square", 174, now + 0.11, 0.16, 0.035, [[0.16, 128]]);
  });
}

export function playVictory(): void {
  playSynth((ctx, now, out) => {
    const notes: Array<[number, number, number]> = [
      [523.25, 0, 0.2],
      [659.25, 0.14, 0.2],
      [783.99, 0.28, 0.22],
      [1046.5, 0.44, 0.32],
      [880, 0.7, 0.18],
      [987.77, 0.84, 0.18],
      [1174.66, 0.98, 0.42],
    ];
    for (const [frequency, at, duration] of notes) {
      osc(ctx, out, "triangle", frequency, now + at, duration, 0.07);
      osc(ctx, out, "sine", frequency * 2, now + at, duration * 0.65, 0.022);
    }
    for (const frequency of [523.25, 659.25, 783.99, 1046.5]) {
      osc(ctx, out, "triangle", frequency, now + 1.28, 0.82, 0.04);
      osc(ctx, out, "sine", frequency, now + 1.28, 0.82, 0.025);
    }
  });
}

export function playAnimal(id: number): void {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) {
    playHtmlClip(id);
    return;
  }
  const start = () => {
    const ready = buffers.get(id);
    if (ready) {
      if (!playBuffer(ready)) playHtmlClip(id);
      return;
    }
    void decodeClip(id).then((buffer) => {
      if (muted) return;
      if (buffer && playBuffer(buffer)) return;
      playHtmlClip(id);
    });
  };
  whenRunning(ctx, start);
}

if (typeof window !== "undefined") {
  preloadSounds();
}
