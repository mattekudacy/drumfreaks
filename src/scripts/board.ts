/** The playable highway: the game's compact six-lane layout, its colours and hit windows. */
type Lane = { key: string; label: string; color: string; notes: number[] };

const LANES: Lane[] = [
  { key: "KeyS", label: "S", color: "#2ca0ff", notes: [42, 22, 46, 26, 44] }, // hi-hat
  { key: "KeyD", label: "D", color: "#ffe200", notes: [38, 40, 37] }, // snare
  { key: "KeyF", label: "F", color: "#28e646", notes: [48, 50, 45, 47] }, // high and mid toms
  { key: "Space", label: "Space", color: "#9868ff", notes: [36, 35] }, // kick
  { key: "KeyK", label: "K", color: "#ff9218", notes: [43, 58, 41] }, // floor tom
  { key: "KeyL", label: "L", color: "#32ceff", notes: [49, 55, 57, 52, 51, 59, 53] }, // cymbals
];
const [HAT, SNARE, TOM, KICK, FLOOR, CRASH] = [0, 1, 2, 3, 4, 5];
const BEAT = 60 / 104;
const BARS = 8;
const FALL = 1.5; // seconds from the top to the line
const PERFECT = 0.05;
const GOOD = 0.1;
const NIGHT = "#05061c", OUTLINE = "#0a0c46", YELLOW = "#ffd200", INK = "#0d1160"; // as in site.css
const W = 560, H = 620, LINE = 470;

type Note = { t: number; lane: number; done: boolean };
type Pop = { lane: number; text: string; color: string; at: number };

function makeNotes(): Note[] {
  const out: Note[] = [];
  const add = (bar: number, beat: number, lane: number) =>
    out.push({ t: (bar * 4 + beat) * BEAT, lane, done: false });
  for (let bar = 0; bar < BARS; bar++) {
    const fill = bar === BARS - 1;
    for (let b = 0; b < (fill ? 2 : 4); b++) add(bar, b, bar % 4 === 0 && b === 0 ? CRASH : HAT);
    add(bar, 0, KICK);
    add(bar, 1, SNARE);
    add(bar, 2, KICK);
    if (bar % 2) add(bar, 2.5, KICK);
    if (!fill) add(bar, 3, SNARE);
    else [[2, SNARE], [2.5, SNARE], [3, TOM], [3.5, FLOOR]].forEach(([b, l]) => add(bar, b, l));
  }
  add(BARS, 0, CRASH);
  add(BARS, 0, KICK);
  return out.sort((a, b) => a.t - b.t);
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const board = $("board"), canvas = $<HTMLCanvasElement>("highway"), veil = $("veil");
const verdict = $("verdict"), startButton = $<HTMLButtonElement>("start");
const demoButton = $<HTMLButtonElement>("demo");
const midiButton = $<HTMLButtonElement>("midi"), how = $("how");
const g = canvas.getContext("2d")!;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

let notes = makeNotes();
let playing = false, visible = true, frame = 0;
let zero = performance.now(); // when song time 0 is, in page time
let combo = 0, errors: number[] = [];
let pops: Pop[] = [];
const flash = LANES.map(() => -9);
const length = (BARS * 4 + 2) * BEAT;
let demo = !calm; // the board plays itself until someone pauses it or plays
let frozen: number | null = null; // the song time a paused demo is stopped at
let ended = -9e9; // when the last round finished, in page time
const songTime = (at = performance.now()) => frozen ?? (at - zero) / 1000;

// ---- sound: the same simple recipes as the game's own drum sounds ----
let audio: AudioContext | null = null;
let master: GainNode;
let noise: AudioBuffer;

function sweep(at: number, from: number, to: number, seconds: number, level: number, type: OscillatorType = "sine") {
  const osc = audio!.createOscillator(), gain = audio!.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + seconds * 0.4);
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
  osc.connect(gain).connect(master);
  osc.start(at);
  osc.stop(at + seconds);
}
function hiss(at: number, cutoff: number, seconds: number, level: number) {
  const src = audio!.createBufferSource(), filter = audio!.createBiquadFilter(), gain = audio!.createGain();
  src.buffer = noise;
  filter.type = "highpass";
  filter.frequency.value = cutoff;
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
  src.connect(filter).connect(gain).connect(master);
  src.start(at, Math.random() * 0.4, seconds);
}
function drum(lane: number) {
  if (!audio) return;
  const t = audio.currentTime;
  if (lane === KICK) sweep(t, 130, 46, 0.28, 0.9);
  if (lane === SNARE) hiss(t, 1800, 0.18, 0.45), sweep(t, 230, 170, 0.12, 0.4);
  if (lane === TOM) sweep(t, 300, 220, 0.35, 0.6);
  if (lane === FLOOR) sweep(t, 155, 115, 0.4, 0.7);
  if (lane === HAT) hiss(t, 7000, 0.07, 0.3);
  if (lane === CRASH) hiss(t, 5000, 1, 0.35);
}
function openAudio() {
  if (!audio) {
    audio = new AudioContext({ latencyHint: "interactive" });
    noise = audio.createBuffer(1, audio.sampleRate * 1.5, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  master?.disconnect(); // silences anything still queued from the last go
  master = audio.createGain();
  master.gain.value = 0.7;
  master.connect(audio.destination);
  return audio.resume();
}
/** Four clicks, then a bass line to play along with. */
function schedule() {
  const at0 = audio!.currentTime - songTime();
  for (let i = 0; i < 4; i++) sweep(at0 + (i - 4) * BEAT, i ? 1200 : 1700, i ? 1200 : 1700, 0.06, 0.3, "square");
  const roots = [55, 55, 65.41, 73.42];
  for (let i = 0; i < BARS * 8; i++) {
    const f = roots[Math.floor(i / 8) % 4] * (i % 8 === 7 ? 1.5 : 1);
    sweep(at0 + i * BEAT / 2, f, f, 0.24, 0.3, "triangle");
  }
}

// ---- playing ----
async function start() {
  await openAudio();
  notes = makeNotes();
  combo = 0;
  errors = [];
  pops = [];
  frozen = null;
  zero = performance.now() + 4 * BEAT * 1000 + 120;
  schedule();
  playing = true;
  demoButton.hidden = true;
  veil.hidden = true;
  canvas.tabIndex = -1;
  canvas.focus({ preventScroll: true });
  wake();
}
function stop(finished: boolean) {
  if (!playing) return;
  playing = false;
  master.disconnect();
  if (finished) {
    const total = notes.length, hit = errors.length;
    const ms = hit ? Math.round((errors.reduce((a, b) => a + b, 0) / hit) * 1000) : 0;
    const timing = Math.abs(ms) < 8 ? "Right on the beat." : `${Math.abs(ms)} ms ${ms > 0 ? "late" : "early"} on average.`;
    verdict.textContent = hit ? `You hit ${hit} of ${total}. ${timing}` : `Hit a pad as each note reaches the yellow line.`;
    verdict.hidden = false;
    startButton.textContent = "Play again";
  }
  veil.hidden = false;
  if (finished) {
    ended = performance.now();
    if (document.activeElement === canvas) startButton.focus({ preventScroll: true });
  }
  combo = 0;
  rest();
}
/** The board between rounds: the demo from its start, or a still picture of it. */
function rest() {
  notes = makeNotes();
  pops = [];
  demoButton.hidden = false;
  frozen = demo ? null : 2.2 * BEAT;
  zero = performance.now() + 1000;
  showDemo();
  wake();
}
function showDemo() {
  demoButton.classList.toggle("playing", demo);
  demoButton.setAttribute("aria-label", demo ? "Pause the demo" : "Play the demo");
}
function hit(lane: number, at: number) {
  flash[lane] = performance.now() / 1000;
  drum(lane);
  if (!playing) return;
  const t = songTime(at);
  const note = notes
    .filter((n) => !n.done && n.lane === lane && Math.abs(n.t - t) <= GOOD)
    .sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
  if (!note) return;
  note.done = true;
  const late = t - note.t;
  errors.push(late);
  combo++;
  judge(lane, Math.abs(late) <= PERFECT);
}
function judge(lane: number, perfect: boolean) {
  pops = pops.filter((p) => p.lane !== lane);
  pops.push({ lane, text: perfect ? "Perfect" : "Good", color: perfect ? YELLOW : "#5cf08a", at: performance.now() / 1000 });
}

// ---- drawing ----
const x0 = 10, laneW = (W - 20) / LANES.length;
function draw() {
  const now = performance.now() / 1000, t = songTime();
  g.fillStyle = NIGHT;
  g.fillRect(0, 0, W, H);
  LANES.forEach((lane, i) => {
    const x = x0 + i * laneW, glow = Math.max(0, 1 - (now - flash[i]) / 0.2);
    g.globalAlpha = 0.17;
    g.fillStyle = lane.color;
    g.fillRect(x, 0, laneW, LINE);
    if (glow) {
      const shade = g.createLinearGradient(0, 80, 0, LINE);
      shade.addColorStop(0, lane.color + "00");
      shade.addColorStop(1, lane.color);
      g.globalAlpha = 0.7 * glow;
      g.fillStyle = shade;
      g.fillRect(x, 0, laneW, LINE);
    }
    g.globalAlpha = 1;
    g.fillStyle = "#4a4f78";
    g.fillRect(x - 1, 0, 2, LINE);
  });
  for (let b = Math.floor(t / BEAT); b < (t + FALL) / BEAT; b += 1) {
    const y = LINE - ((b * BEAT - t) / FALL) * LINE;
    g.fillStyle = b % 4 === 0 ? "#ffffff66" : "#ffffff1c";
    if (b >= 0) g.fillRect(x0, y, W - 20, 2);
  }
  for (const n of notes) {
    if (n.done || n.t - t > FALL) continue;
    const y = LINE - ((n.t - t) / FALL) * LINE;
    if (y > LINE + 40) continue;
    const x = x0 + n.lane * laneW + 3, h = n.lane === KICK ? 18 : 14;
    g.fillStyle = LANES[n.lane].color;
    g.fillRect(x, y - h / 2, laneW - 6, h);
    g.fillStyle = "#ffffffcc";
    g.fillRect(x, y - h / 2, laneW - 6, 4);
  }
  g.fillStyle = YELLOW;
  g.shadowColor = YELLOW;
  g.shadowBlur = 22;
  g.fillRect(x0, LINE - 4, W - 20, 8);
  g.shadowBlur = 0;
  g.textAlign = "center";
  g.lineJoin = "round";
  const say = (text: string, x: number, y: number, size: number, color: string) => {
    g.font = `italic 900 ${size}px Kanit, Impact, sans-serif`;
    g.lineWidth = size / 4;
    g.strokeStyle = OUTLINE;
    g.strokeText(text, x, y);
    g.fillStyle = color;
    g.fillText(text, x, y);
  };
  if (playing && t < 0) say(String(Math.min(4, 5 - Math.ceil(-t / BEAT))), W / 2, 250, 130, "#fff");
  if (playing && combo > 4) say(String(combo), W / 2, 130, 84, "#fff"), say("Combo", W / 2, 166, 26, YELLOW);
  LANES.forEach((lane, i) => {
    const x = x0 + (i + 0.5) * laneW, y = 546, glow = Math.max(0, 1 - (now - flash[i]) / 0.2);
    g.beginPath();
    if (i === KICK) g.roundRect(x - 31, y - 40, 62, 80, 8);
    else g.ellipse(x, y, 40, 34, 0, 0, Math.PI * 2);
    g.fillStyle = "#22253c";
    g.fill();
    g.globalAlpha = glow;
    g.fillStyle = lane.color;
    g.fill();
    g.globalAlpha = 1;
    g.lineWidth = 5;
    g.strokeStyle = lane.color;
    g.stroke();
    g.font = `600 ${lane.label.length > 1 ? 21 : 27}px Barlow, sans-serif`;
    g.fillStyle = glow > 0.5 ? INK : "#fff";
    g.fillText(lane.label, x, y + 8);
  });
  pops = pops.filter((p) => now - p.at < 0.45);
  for (const p of pops) say(p.text, x0 + (p.lane + 0.5) * laneW, LINE - 34 - (now - p.at) * 40, 21, p.color);
}
function tick() {
  frame = 0;
  const t = songTime();
  if (playing) {
    for (const n of notes) if (!n.done && t - n.t > GOOD) (n.done = true), (combo = 0);
    if (t > length) stop(true);
  } else if (frozen !== null) {
    for (const n of notes) if (n.t <= t) n.done = true;
  } else {
    // Before anyone plays, the board plays itself, without sound.
    for (const n of notes) if (!n.done && t >= n.t) (n.done = true), (flash[n.lane] = performance.now() / 1000), judge(n.lane, true);
    if (t > length) (notes = makeNotes()), (zero = performance.now() + 1000);
  }
  draw();
  if (visible && (playing || demo)) wake();
}
function wake() {
  if (!frame) frame = requestAnimationFrame(tick);
}

// ---- input ----
startButton.addEventListener("click", () => void start());
demoButton.addEventListener("click", () => {
  const t = songTime();
  demo = !demo;
  frozen = demo ? null : t;
  zero = performance.now() - t * 1000;
  showDemo();
  wake();
});
// Focus moves to "Play again" when a round ends. Someone still drumming on the
// space bar must not press it, so drum keys do nothing for a moment.
for (const type of ["keydown", "keyup"] as const)
  addEventListener(type, (e) => {
    if (!playing && performance.now() - ended < 1500 && LANES.some((l) => l.key === e.code)) e.preventDefault();
  }, true);
addEventListener("keydown", (e) => {
  if (!playing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "Escape") {
    stop(false);
    startButton.focus({ preventScroll: true });
    return;
  }
  const lane = LANES.findIndex((l) => l.key === e.code);
  if (lane < 0) return;
  e.preventDefault(); // the space bar would scroll the page
  if (!e.repeat) hit(lane, e.timeStamp);
});
canvas.addEventListener("pointerdown", (e) => {
  const box = canvas.getBoundingClientRect();
  const lane = Math.floor((((e.clientX - box.left) / box.width) * W - x0) / laneW);
  if (playing && lane >= 0 && lane < LANES.length) hit(lane, e.timeStamp);
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible) wake();
  else stop(false);
}).observe(canvas);
document.addEventListener("visibilitychange", () => document.hidden && stop(false));

if ("requestMIDIAccess" in navigator) {
  midiButton.hidden = false;
  midiButton.addEventListener("click", async () => {
    try {
      const midi = await navigator.requestMIDIAccess();
      const listen = () => {
        const inputs = [...midi.inputs.values()];
        for (const input of inputs)
          input.onmidimessage = (e) => {
            const [status, note, velocity] = e.data ?? [];
            const lane = LANES.findIndex((l) => l.notes.includes(note));
            if ((status & 0xf0) === 0x90 && velocity > 0 && lane >= 0) hit(lane, e.timeStamp);
          };
        how.textContent = inputs.length
          ? `Connected: ${inputs.map((i) => i.name).join(", ")}. Press play and hit your pads.`
          : "No kit found. Plug it in with USB and switch it on.";
      };
      midi.onstatechange = listen;
      listen();
    } catch {
      how.textContent = "This browser didn't allow MIDI. The game itself doesn't need permission.";
    }
  });
}
document.fonts.ready.then(draw);
rest();
