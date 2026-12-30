import type { Activity, Category } from "../types";

export const ACTIVITIES: Activity[] = [
  {
    id: "eyes",
    category: "body",
    target: "eyes",
    emoji: "👀",
    title: "Mata",
    childPrompt: "Sentuh sekitar mata dengan lembut.",
    parentPrompt: "Ayah contohkan dengan lembut. Tidak perlu menekan mata.",
    offlineFollowUp: "Sekarang tunjuk mata Ayah tanpa melihat layar.",
    framing: "face"
  },
  {
    id: "ears",
    category: "body",
    target: "ears",
    emoji: "👂",
    title: "Telinga",
    childPrompt: "Pegang telinga.",
    parentPrompt: "Ayah bisa berkata: telinga untuk mendengar.",
    offlineFollowUp: "Bisikkan suara pelan ke telinga Ayah.",
    framing: "face"
  },
  {
    id: "nose",
    category: "body",
    target: "nose",
    emoji: "👃",
    title: "Hidung",
    childPrompt: "Sentuh hidung.",
    parentPrompt: "Ayah sebutkan: ini hidung.",
    offlineFollowUp: "Ayo cari hidung Ayah juga.",
    framing: "face"
  },
  {
    id: "mouth",
    category: "body",
    target: "mouth",
    emoji: "👄",
    title: "Mulut",
    childPrompt: "Sentuh mulut.",
    parentPrompt: "Ayah bisa tersenyum dan berkata: mulut untuk bicara.",
    offlineFollowUp: "Buat suara halo bersama-sama.",
    framing: "face"
  },
  {
    id: "cheeks",
    category: "body",
    target: "cheeks",
    emoji: "😊",
    title: "Pipi",
    childPrompt: "Sentuh pipi.",
    parentPrompt: "Ayah bisa menepuk pipi sendiri dengan lembut.",
    offlineFollowUp: "Coba buat pipi tersenyum.",
    framing: "face"
  },
  {
    id: "head",
    category: "body",
    target: "head",
    emoji: "🧒",
    title: "Kepala",
    childPrompt: "Pegang kepala.",
    parentPrompt: "Ayah bisa mengajak anak mengusap kepala dengan lembut.",
    offlineFollowUp: "Ayo sentuh kepala Ayah.",
    framing: "face"
  },
  {
    id: "shoulders",
    category: "body",
    target: "shoulders",
    emoji: "🤗",
    title: "Pundak",
    childPrompt: "Sentuh pundak.",
    parentPrompt: "Ayah tunjukkan pundak kanan dan kiri.",
    offlineFollowUp: "Putar pundak pelan bersama Ayah.",
    framing: "full"
  },
  {
    id: "knees",
    category: "body",
    target: "knees",
    emoji: "🦵",
    title: "Lutut",
    childPrompt: "Sentuh lutut.",
    parentPrompt: "Ayah boleh ikut membungkuk perlahan.",
    offlineFollowUp: "Sekarang tepuk lutut dua kali.",
    framing: "full"
  },
  {
    id: "feet",
    category: "body",
    target: "feet",
    emoji: "🦶",
    title: "Kaki",
    childPrompt: "Sentuh kaki.",
    parentPrompt: "Ayah dapat menunjuk kaki sendiri sebagai contoh.",
    offlineFollowUp: "Ayo hentakkan kaki pelan dua kali.",
    framing: "full"
  },
  {
    id: "hands-up",
    category: "movement",
    target: "hands_up",
    emoji: "🙌",
    title: "Angkat tangan",
    childPrompt: "Angkat kedua tangan!",
    parentPrompt: "Ayah ikut angkat tangan tinggi-tinggi.",
    offlineFollowUp: "Turunkan tangan perlahan seperti daun jatuh.",
    framing: "full"
  },
  {
    id: "arms-wide",
    category: "movement",
    target: "arms_wide",
    emoji: "✈️",
    title: "Pesawat",
    childPrompt: "Buka tangan lebar seperti pesawat!",
    parentPrompt: "Ayah dan anak dapat berpura-pura terbang.",
    offlineFollowUp: "Terbang pelan keliling ruangan bersama Ayah.",
    framing: "full"
  },
  {
    id: "one-hand-up",
    category: "movement",
    target: "one_hand_up",
    emoji: "🙋",
    title: "Satu tangan tinggi",
    childPrompt: "Angkat satu tangan tinggi-tinggi!",
    parentPrompt: "Ayah boleh memilih tangan kanan atau kiri dulu.",
    offlineFollowUp: "Sekarang bergantian angkat tangan kanan dan kiri.",
    framing: "full"
  },
  {
    id: "clap",
    category: "movement",
    target: "clap",
    emoji: "👏",
    title: "Tepuk tangan",
    childPrompt: "Satukan tangan, seperti mau tepuk tangan!",
    parentPrompt: "Ayah peragakan dengan tepukan pelan.",
    offlineFollowUp: "Ayo tepuk tangan dua kali bersama Ayah.",
    framing: "full"
  },
  {
    id: "self-hug",
    category: "movement",
    target: "self_hug",
    emoji: "🤗",
    title: "Peluk diri",
    childPrompt: "Peluk diri sendiri!",
    parentPrompt: "Ayah ikut memberi pelukan hangat pada diri sendiri.",
    offlineFollowUp: "Sekarang beri Ayah pelukan bila anak mau.",
    framing: "full"
  },
  {
    id: "hands-to-chest",
    category: "movement",
    target: "hands_to_chest",
    emoji: "💛",
    title: "Tangan di dada",
    childPrompt: "Letakkan tangan di dada!",
    parentPrompt: "Ayah ikut meletakkan tangan dengan lembut di dada.",
    offlineFollowUp: "Tarik napas pelan bersama Ayah.",
    framing: "full"
  },
  {
    id: "wave",
    category: "movement",
    target: "wave",
    emoji: "👋",
    title: "Lambaikan tangan",
    childPrompt: "Lambaikan tangan!",
    parentPrompt: "Ayah ikut melambaikan tangan dan berkata halo.",
    offlineFollowUp: "Lambaikan tangan kepada benda kesukaanmu.",
    framing: "full"
  }
];

export const CATEGORIES: { id: Category; title: string; subtitle: string; emoji: string }[] = [
  { id: "body", title: "Kenali Tubuhku", subtitle: "Sentuh bagian tubuh bersama Ayah", emoji: "🧒" },
  { id: "movement", title: "Gerak Bersama", subtitle: "Ayo bergerak dan meniru Ayah", emoji: "🕺" }
];

export function activitiesFor(category: Category): Activity[] {
  return ACTIVITIES.filter((activity) => activity.category === category);
}
