import type { Target } from "../types";

export const instructions: Record<Target, string> = {
  eyes: "Sentuh sekitar mata. Pelan-pelan, ya.",
  ears: "Kalau telinga, di mana? Pegang, yuk.",
  nose: "Mana hidungnya? Coba pegang.",
  mouth: "Yuk, pegang mulutnya.",
  cheeks: "Sekarang coba sentuh pipi.",
  head: "Coba pegang kepala, yuk.",
  shoulders: "Coba sentuh pundak, yuk.",
  knees: "Mana lututnya? Coba sentuh.",
  feet: "Yuk, kita sentuh kaki.",
  hands_up: "Dua tangan ke atas. Tinggi sekali!",
  one_hand_up: "Sekarang angkat satu tangan.",
  arms_wide: "Buka tangan lebar-lebar. Kita jadi pesawat!",
  clap: "Tepuk tangan sama Ayah, yuk.",
  self_hug: "Peluk diri, yuk. Hangat, ya?",
  hands_to_chest: "Taruh tangan di dada, pelan-pelan.",
  wave: "Halo! Coba lambaikan tangan."
};

export const reactions = {
  great: "Wah, hebat!",
  yes: "Iya, kamu bisa!",
  yay: "Asyik, berhasil!",
  tried: "Wah, sudah mau coba!",
  skipped: "Nggak apa-apa.",
  help: "Nggak apa-apa. Lihat Ayah dulu, yuk.",
  done: "Seru, ya! Kita main sama Ayah tanpa layar, yuk."
};

export type Cue = Target | keyof typeof reactions;
