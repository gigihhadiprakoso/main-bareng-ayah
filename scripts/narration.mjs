// Petunjuk untuk proses rekaman. Jangan bacakan arahan ini lewat Web Speech.
import { readdirSync } from "node:fs";
import { instructions, reactions } from "../src/data/narration.ts";

const description = "A kindergarten teacher playing one on one with a toddler. Speak everyday Indonesian in a relaxed adult register, with a warm smile. Let connecting words go by quickly. Give the key noun a small lift, then settle back down. Vary the pace with the gesture. Avoid spelling out syllables, stretching vowels or singing. Dry close microphone, a quiet beat between turns.";
const direction = {
  eyes: "Slow and gentle. Soften the reminder.",
  ears: "Playful question, wait a beat, then invite.",
  nose: "Gently curious, then demonstrate.",
  mouth: "Light, conversational invitation.",
  cheeks: "Calm and connected, smile on pipi.",
  head: "One easy phrase, soft falling ending.",
  shoulders: "Casually invite, lightly stress pundak.",
  knees: "Curious, pause to look, then encourage.",
  feet: "Smiling, relax into the last word.",
  hands_up: "Lift with the gesture, then marvel gently.",
  one_hand_up: "Gently emphasize satu.",
  arms_wide: "Playfully pretend to fly. Pick up the pace on the second sentence.",
  clap: "Rhythmic and relaxed, one breath.",
  self_hug: "Slow down into a cozy, quiet question.",
  hands_to_chest: "Soften gradually on pelan-pelan.",
  wave: "Friendly greeting, then show the movement.",
  great: "Genuinely impressed, warm, understated.",
  yes: "Quiet pride, emphasize bisa.",
  yay: "Brief spontaneous delight.",
  tried: "Warm appreciation for the effort.",
  skipped: "Easy reassurance, gentle falling tone.",
  help: "Reassure, pause, then gently invite the child to watch.",
  done: "Smile at the memory, take a breath, then wind down."
};

const durations = {
  eyes: 3.36, ears: 2.65, nose: 2.55, mouth: 2.04, cheeks: 2.31, head: 2.23,
  shoulders: 2.14, knees: 2.6, feet: 2.04, hands_up: 2.95, one_hand_up: 2.64,
  arms_wide: 3.43, clap: 2.59, self_hug: 3, hands_to_chest: 3.15, wave: 2.73,
  great: 1.27, yes: 1.9, yay: 1.85, tried: 2.05, skipped: 1.5, help: 3.25, done: 4.55
};

const lines = { ...instructions, ...reactions };
const files = readdirSync(new URL("../src/audio/", import.meta.url))
  .filter(file => /\.(mp3|m4a|wav)$/.test(file))
  .map(file => file.slice(0, file.lastIndexOf(".")));
for (const cue of Object.keys(lines)) {
  if (!direction[cue] || !durations[cue]) throw new Error(`Arahan belum ada untuk ${cue}`);
  if (files.indexOf(cue) !== files.lastIndexOf(cue)) throw new Error(`Rekaman ganda untuk ${cue}`);
}

// Tanpa argumen, siapkan hanya kalimat yang belum punya rekaman.
const requested = process.argv.slice(2);
const cues = requested.length ? requested : Object.keys(lines).filter(cue => !files.includes(cue));
if (!cues.length) {
  console.error("Semua kalimat sudah memiliki rekaman.");
  process.exit(0);
}
let time = 0.55;
const transcript = cues.map(cue => {
  if (!Object.hasOwn(lines, cue)) throw new Error(`Nama klip tidak dikenal: ${cue}`);
  const start = Number(time.toFixed(2));
  const end = Number((start + durations[cue]).toFixed(2));
  time = end + 0.93;
  return { start, end, text: `[${direction[cue]}] ${lines[cue]}` };
});
console.log(JSON.stringify({
  caption: { language: "Indonesian", description },
  seconds: Math.ceil(time * 10) / 10,
  transcript
}, null, 2));
