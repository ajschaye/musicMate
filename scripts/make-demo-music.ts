// Writes the demo's six original tracks to client/src/demo/audio. Every sound is computed here; no recording or sample is used.
// Run with `npm run demo:music`. It needs macOS, whose `afconvert` does the AAC encoding.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const RATE = 44100;
const OUT = path.resolve(import.meta.dirname, "../client/src/demo/audio");

// A fixed seed, so every run writes the same music.
let seed = 7;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

const NOTES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function hz(note: string) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(note)!;
  const semitone = NOTES[letter] + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0) + (Number(octave) + 1) * 12;
  return 440 * 2 ** ((semitone - 69) / 12);
}

/** Returns the sample at `t` seconds into a note that is held for `held` seconds. */
type Voice = (freq: number, held: number) => (t: number) => number;

const TAU = Math.PI * 2;
const envelope = (t: number, held: number, attack: number, release: number) =>
  Math.min(1, t / attack) * (t > held ? Math.max(0, 1 - (t - held) / release) : 1);

const electricPiano: Voice = (f, held) => (t) =>
  Math.sin(TAU * f * t + 1.6 * Math.exp(-t * 5) * Math.sin(TAU * f * 2 * t)) * Math.exp(-t * 1.5) * envelope(t, held, 0.005, 0.25);

const bass: Voice = (f, held) => (t) =>
  (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * 2 * f * t) + 0.12 * Math.sin(TAU * 3 * f * t)) * Math.exp(-t * 1.8) * envelope(t, held, 0.006, 0.08);

const saw = (phase: number, harmonics: number) => {
  let sum = 0;
  for (let n = 1; n <= harmonics; n++) sum += Math.sin(TAU * phase * n) / n;
  return sum * 0.6;
};
const pad: Voice = (f, held) => (t) =>
  (saw(f * 0.997 * t, 5) + saw(f * 1.003 * t, 5)) * 0.5 * envelope(t, held, Math.min(0.9, held / 3), 0.9);
const lead: Voice = (f, held) => (t) =>
  saw(f * t + 0.004 * Math.sin(TAU * 5 * t), 8) * Math.exp(-t * 0.9) * envelope(t, held, 0.012, 0.18);
const bell: Voice = (f, held) => (t) =>
  (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 4)) * Math.exp(-t * 1.1) * envelope(t, held, 0.004, 1.2);

/** A plucked string (Karplus-Strong): a burst of noise that a short delay line turns into a note. */
const guitar: Voice = (f, held) => {
  const line = Array.from({ length: Math.round(RATE / f) }, noise);
  let i = 0;
  let previous = 0;
  return (t) => {
    const value = line[i];
    line[i] = (value + previous) * 0.498;
    previous = value;
    i = (i + 1) % line.length;
    return value * envelope(t, held, 0.001, 0.3);
  };
};

const kick: Voice = () => (t) => Math.sin(TAU * (45 * t + 9 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 8);
const snare: Voice = () => (t) => (noise() * 0.6 + Math.sin(TAU * 185 * t) * 0.5) * Math.exp(-t * 19);
const hat: Voice = () => {
  let last = 0;
  return (t) => {
    const n = noise();
    const high = n - last;
    last = n;
    return high * 0.5 * Math.exp(-t * 55);
  };
};

class Song {
  readonly left: Float32Array;
  readonly right: Float32Array;
  constructor(private readonly bpm: number, bars: number, private readonly swing = 0) {
    const length = Math.ceil(((bars * 4 * 60) / bpm + 1.5) * RATE);
    this.left = new Float32Array(length);
    this.right = new Float32Array(length);
  }

  /** Adds one note. `beat` and `beats` count quarter notes; `pan` runs from -1 (left) to 1 (right). */
  play(voice: Voice, note: string, beat: number, beats: number, gain: number, pan = 0) {
    const offbeat = Math.abs((beat % 1) - 0.5) < 0.01 ? this.swing : 0;
    const start = Math.round((((beat + offbeat) * 60) / this.bpm) * RATE);
    const held = (beats * 60) / this.bpm;
    const sample = voice(hz(note), held);
    for (let i = 0; i < (held + 1.2) * RATE && start + i < this.left.length; i++) {
      const value = sample(i / RATE) * gain;
      this.left[start + i] += value * Math.sqrt((1 - pan) / 2);
      this.right[start + i] += value * Math.sqrt((1 + pan) / 2);
    }
  }

  /** Plays "note:beats" words in order; "-" is a rest. */
  line(voice: Voice, from: number, words: string, gain: number, pan = 0) {
    let beat = from;
    for (const word of words.trim().split(/\s+/)) {
      const [note, beats] = word.split(":");
      if (note !== "-") this.play(voice, note, beat, Number(beats) * 0.95, gain, pan);
      beat += Number(beats);
    }
  }

  chord(voice: Voice, notes: string, beat: number, beats: number, gain: number) {
    const all = notes.split(" ");
    all.forEach((note, i) => this.play(voice, note, beat, beats, gain / Math.sqrt(all.length), (i / (all.length - 1) - 0.5) * 0.9));
  }

  /** Reverb, gentle limiting, a fade-out and the WAV bytes. */
  render(wet: number) {
    const fade = 1.5 * RATE;
    const channels = [this.left, this.right].map((dry, side) => {
      const out = Float32Array.from(dry);
      for (const [delay, feedback] of [[1557, 0.78], [1617, 0.77], [1491, 0.79], [1422, 0.8]]) {
        const comb = new Float32Array(delay + side * 23);
        let damp = 0;
        for (let i = 0; i < dry.length; i++) {
          const at = i % comb.length;
          const echo = comb[at];
          damp = echo * 0.6 + damp * 0.4;
          comb[at] = dry[i] + damp * feedback;
          out[i] += (echo * wet) / 4;
        }
      }
      return out;
    });
    // Bring every song to a similar loudness; tanh then rounds off the peaks. The 0.65 below leaves room for AAC encoding, which raises them again.
    const power = channels.reduce((sum, channel) => sum + channel.reduce((a, v) => a + v * v, 0) / channel.length, 0) / 2;
    const gain = 0.2 / Math.sqrt(power);
    const frames = this.left.length;
    const wav = Buffer.alloc(44 + frames * 4);
    wav.write("RIFF", 0);
    wav.writeUInt32LE(36 + frames * 4, 4);
    wav.write("WAVEfmt ", 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(2, 22);
    wav.writeUInt32LE(RATE, 24);
    wav.writeUInt32LE(RATE * 4, 28);
    wav.writeUInt16LE(4, 32);
    wav.writeUInt16LE(16, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(frames * 4, 40);
    for (let i = 0; i < frames; i++) {
      const tail = Math.min(1, (frames - i) / fade);
      channels.forEach((channel, side) => {
        const value = Math.tanh(channel[i] * gain) * 0.65 * tail;
        wav.writeInt16LE(Math.round(value * 32767), 44 + i * 4 + side * 2);
      });
    }
    return wav;
  }
}

/** Slow, swung beat under electric piano. D minor, 76 beats a minute. */
function slowRainStudy() {
  const song = new Song(76, 8, 0.12);
  const chords = ["D3 F3 A3 C4 E4", "G3 B3 F4 A4", "C3 E3 G3 B3 D4", "A3 C4 E4 G4"];
  const roots = ["D2", "G2", "C2", "A2"];
  for (let bar = 0; bar < 8; bar++) {
    const at = bar * 4;
    song.chord(electricPiano, chords[bar % 4], at, 2.4, 0.5);
    song.chord(electricPiano, chords[bar % 4], at + 2.5, 1.3, 0.32);
    song.line(bass, at, `${roots[bar % 4]}:1.5 ${roots[bar % 4]}:1 -:0.5 ${roots[bar % 4]}:1`, 0.42);
    for (const beat of [0, 2.5]) song.play(kick, "C2", at + beat, 0.5, 0.6);
    for (const beat of [1, 3]) song.play(snare, "C2", at + beat, 0.3, 0.22);
    for (let half = 0; half < 8; half++) song.play(hat, "C2", at + half / 2, 0.1, half % 2 ? 0.1 : 0.16, 0.3);
  }
  song.line(electricPiano, 8, "-:1 A4:0.5 C5:0.5 E5:1.5 D5:0.5  B4:1.5 A4:0.5 F4:2  -:0.5 G4:0.5 B4:1 D5:1 E5:1  C5:1.5 B4:0.5 A4:2", 0.34, -0.2);
  song.line(electricPiano, 24, "-:0.5 E5:0.5 F5:1 E5:1 C5:1  D5:1.5 B4:0.5 A4:2", 0.3, -0.2);
  return song.render(0.35);
}

/** A walking bass, piano chords off the beat and a swung tune. C major, 132 beats a minute. */
function cornerTable() {
  const song = new Song(132, 12, 0.16);
  const bars = [
    ["D2 F2 A2 Ab2", "F3 A3 C4 E4"], ["G2 B2 D3 Db3", "F3 A3 B3 E4"], ["C3 B2 A2 G2", "E3 G3 B3 D4"], ["A2 G2 E2 Eb2", "G3 C4 E4"],
  ];
  for (let bar = 0; bar < 12; bar++) {
    const [walk, chord] = bars[bar % 4];
    const at = bar * 4;
    walk.split(" ").forEach((note, i) => song.play(bass, note, at + i, 0.9, 0.5));
    song.chord(electricPiano, chord, at + 0.5, 0.6, 0.34);
    song.chord(electricPiano, chord, at + 2.5, 1.1, 0.34);
    for (const beat of [0, 1, 1.5, 2, 3, 3.5]) song.play(hat, "C2", at + beat, 0.1, beat % 2 === 1 ? 0.28 : 0.16, 0.35);
  }
  song.line(bell, 8, "-:0.5 G4:0.5 B4:0.5 D5:0.5 E5:1 D5:1  C5:0.5 A4:0.5 G4:1 E4:2  -:0.5 F4:0.5 A4:0.5 C5:0.5 E5:1.5 D5:0.5  B4:0.5 A4:0.5 G4:1 B4:2", 0.3, -0.25);
  song.line(bell, 24, "D5:0.5 E5:0.5 G5:1 E5:1 D5:1  C5:1 G4:1 A4:2  F5:0.5 E5:0.5 C5:0.5 A4:0.5 D5:2  B4:0.5 D5:0.5 F5:1 E5:2  E5:1 C5:1 D5:1 B4:1  C5:4", 0.3, -0.25);
  return song.render(0.22);
}

/** Running octave bass, held synths and a singing lead. A minor, 104 beats a minute. */
function nightFerry() {
  const song = new Song(104, 11);
  const chords = ["A3 C4 E4", "F3 A3 C4", "C4 E4 G4", "G3 B3 D4"];
  const roots = [["A1", "A2"], ["F1", "F2"], ["C2", "C3"], ["G1", "G2"]];
  for (let bar = 0; bar < 11; bar++) {
    const at = bar * 4;
    song.chord(pad, chords[bar % 4], at, 3.8, 0.4);
    for (let half = 0; half < 8; half++) song.play(bass, roots[bar % 4][half % 2], at + half / 2, 0.45, 0.42);
    if (bar < 1) continue;
    for (const beat of [0, 2]) song.play(kick, "C2", at + beat, 0.5, 0.75);
    for (const beat of [1, 3]) song.play(snare, "C2", at + beat, 0.3, 0.4);
    for (let half = 0; half < 8; half++) song.play(hat, "C2", at + half / 2, 0.1, 0.15, 0.3);
  }
  song.line(lead, 12, "-:1 B4:1 D5:1 G5:1  E5:2 D5:0.5 C5:0.5 A4:1  C5:2 A4:1 C5:1  E5:1.5 G5:0.5 E5:2  D5:1.5 B4:0.5 G4:2", 0.24, 0.15);
  song.line(lead, 32, "A5:1.5 G5:0.5 E5:2  F5:1.5 E5:0.5 C5:2  G5:3 E5:1", 0.24, 0.15);
  return song.render(0.4);
}

/** Four-on-the-floor with offbeat chords. F minor, 122 beats a minute. */
function chromeSunrise() {
  const song = new Song(122, 12);
  const chords = ["F3 Ab3 C4 Eb4", "Db3 F3 Ab3 C4", "Ab3 C4 Eb4 G4", "Eb3 G3 Bb3 Db4"];
  const roots = ["F1", "Db2", "Ab1", "Eb2"];
  for (let bar = 0; bar < 12; bar++) {
    const at = bar * 4;
    for (const beat of [0.5, 1.5, 2.25, 3.5]) song.chord(electricPiano, chords[bar % 4], at + beat, 0.35, 0.5);
    for (const beat of [0, 0.75, 1.5, 2.5, 3.25]) song.play(bass, roots[bar % 4], at + beat, 0.4, 0.5);
    for (let beat = 0; beat < 4; beat++) {
      song.play(kick, "C2", at + beat, 0.5, 0.85);
      if (bar >= 2) song.play(hat, "C2", at + beat + 0.5, 0.1, 0.35, 0.25);
      if (bar >= 4 && beat % 2) song.play(snare, "C2", at + beat, 0.3, 0.3);
    }
  }
  for (const from of [16, 32]) {
    song.line(bell, from, "C5:0.75 Eb5:0.75 F5:0.5 -:0.5 Eb5:0.5 C5:1  Ab4:0.75 C5:0.75 Eb5:0.5 -:0.5 F5:0.5 Ab5:1  G5:0.75 Eb5:0.75 C5:0.5 -:0.5 Bb4:0.5 C5:1  Bb4:1.5 G4:0.5 Bb4:2", 0.26, -0.2);
  }
  return song.render(0.25);
}

/** Two fingerpicked guitars, the second with the tune. G major, 92 beats a minute. */
function porchLight() {
  const song = new Song(92, 10);
  const patterns = ["G2 D3 G3 B3 D3 G3 B3 G3", "D2 A2 D3 F#3 A2 D3 F#3 D3", "E2 B2 E3 G3 B2 E3 G3 E3", "C3 G3 C4 E4 G3 C4 E4 C4"];
  for (let bar = 0; bar < 9; bar++) {
    patterns[bar % 4].split(" ").forEach((note, i) => song.play(guitar, note, bar * 4 + i / 2, 1.4, i === 0 ? 0.8 : 0.5, -0.3));
  }
  song.line(guitar, 8, "B4:1 G4:1 E4:2  E4:0.5 G4:0.5 C5:1 B4:2  D5:1.5 B4:0.5 G4:2  A4:1 F#4:1 D4:2  G4:1 B4:1 E5:2  D5:0.5 C5:0.5 G4:1 E4:2", 0.75, 0.35);
  song.chord(guitar, "G2 D3 G3 B3 D4 G4", 36, 4, 1.2);
  return song.render(0.3);
}

/** Slow held chords with a few bells. D major, 60 beats a minute. */
function stillEstuary() {
  const song = new Song(60, 7);
  ["D3 A3 E4 F#4", "B2 F#3 D4 A4", "G3 D4 F#4 B4"].forEach((chord, i) => {
    song.chord(pad, chord, i * 8, 8, 0.5);
    song.play(bass, ["D2", "B1", "G1"][i], i * 8, 6, 0.3);
  });
  song.chord(pad, "D3 A3 E4 F#4", 24, 4, 0.5);
  song.line(bell, 2, "F#5:2 E5:1 A5:3  -:2 D5:2 F#5:1 C#5:3  -:2 B4:2 D5:1 A5:3 F#5:4", 0.3, 0.25);
  return song.render(0.6);
}

const songs = {
  "slow-rain-study": slowRainStudy,
  "corner-table": cornerTable,
  "night-ferry": nightFerry,
  "chrome-sunrise": chromeSunrise,
  "porch-light": porchLight,
  "still-estuary": stillEstuary,
};

mkdirSync(OUT, { recursive: true });
for (const [name, render] of Object.entries(songs)) {
  const wav = path.join(OUT, `${name}.wav`);
  writeFileSync(wav, render());
  execFileSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "96000", "-q", "127", wav, path.join(OUT, `${name}.m4a`)]);
  rmSync(wav);
}
