// A soft looping beat made with the Web Audio API, so there is no audio file to ship.

const STEP = 60 / 76 / 2; // eighth notes at 76 BPM
// One bar per chord (Hz): Am, F, C, G
const CHORDS = [
  [110, 220, 261.63, 329.63],
  [87.31, 174.61, 220, 261.63],
  [130.81, 196, 261.63, 329.63],
  [98, 196, 246.94, 293.66],
];

let ctx: AudioContext | null = null;
let master: GainNode;
let noise: AudioBuffer;
let timer: ReturnType<typeof setInterval> | null = null;
let step = 0;
let nextTime = 0;

function init() {
  if (ctx) return ctx;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.35;
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Plays a source through a volume envelope. */
function play(src: AudioScheduledSourceNode, out: AudioNode, t: number, peak: number, attack: number, length: number) {
  const gain = ctx!.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  out.connect(gain).connect(master);
  src.start(t);
  src.stop(t + length);
}

function schedule(n: number, t: number) {
  const beat = n % 8;

  if (beat === 0) {
    for (const freq of CHORDS[Math.floor(n / 8) % CHORDS.length]) {
      const osc = ctx!.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = freq;
      play(osc, osc, t, 0.09, 0.4, STEP * 8);
    }
  }
  if (beat === 0 || beat === 4) {
    const kick = ctx!.createOscillator();
    kick.frequency.setValueAtTime(120, t);
    kick.frequency.exponentialRampToValueAtTime(45, t + 0.15);
    play(kick, kick, t, 0.6, 0.005, 0.25);
  }
  if (beat % 2 === 1) {
    const hat = ctx!.createBufferSource();
    hat.buffer = noise;
    const filter = ctx!.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 7000;
    hat.connect(filter);
    play(hat, filter, t, 0.08, 0.002, 0.05);
  }
}

/** Browsers only allow sound after a tap or key press, so call this from one. */
export function unlockAudio() {
  void init().resume();
}

export function startBeat() {
  const c = init();
  void c.resume();
  if (timer) return;
  nextTime = c.currentTime + 0.05;
  timer = setInterval(() => {
    if (c.state !== "running") return;
    if (nextTime < c.currentTime) nextTime = c.currentTime + 0.05;
    while (nextTime < c.currentTime + 0.2) {
      schedule(step++, nextTime);
      nextTime += STEP;
    }
  }, 50);
}

export function stopBeat() {
  if (timer) clearInterval(timer);
  timer = null;
  step = 0;
  void ctx?.suspend();
}
