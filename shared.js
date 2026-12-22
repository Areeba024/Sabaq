export const courses = [
  [
    "Noorani Qaida",
    "Start with the letters",
    "Recognise Arabic letters, connect sounds and practise short words with a patient teacher.",
    "قاعدة",
  ],
  [
    "Tajweed",
    "Refine your recitation",
    "Work on articulation, pauses and the rules of recitation with immediate feedback.",
    "تجويد",
  ],
  [
    "Hifz",
    "Build a memorisation habit",
    "Learn new passages in small steps and revisit earlier surahs on a personal revision plan.",
    "حفظ",
  ],
  [
    "Nazra",
    "Read with confidence",
    "Practise reading directly from the Quran, improving fluency at your own pace.",
    "ناظرہ",
  ],
  [
    "Tafseer",
    "Understand the meaning",
    "Explore the context and meaning of verses through guided study and discussion.",
    "تفسير",
  ],
];
export const subjects = courses.map((x) => x[0]),
  languages = ["Urdu", "English", "Arabic", "Punjabi", "Pashto"],
  hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
export const hourLabel = (h) =>
  (h % 12 || 12) + ":00 " + (h < 12 ? "AM" : "PM");
export const fmt = (
  v,
  opt = {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  },
) => new Date(v).toLocaleString("en-US", { ...opt, timeZone: "Asia/Karachi" });
export const day = (v) =>
  fmt(v, { weekday: "short", month: "short", day: "numeric" });
export const clock = (v) => fmt(v, { hour: "numeric", minute: "2-digit" });
