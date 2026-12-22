import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { subjects, fmt } from "../shared.js";
const model = (name, def, indexes = []) => {
  const schema = new mongoose.Schema(def, { timestamps: true });
  for (const [keys, opts] of indexes) schema.index(keys, opts);
  return mongoose.model(name, schema);
};
export const Mail = model(
  "Mail",
  {
    key: { type: String, unique: true },
    kind: String,
    to: String,
    uid: String,
    detail: String,
    lesson: String,
    revision: Number,
    state: { type: String, default: "queued" },
    attempts: { type: Number, default: 0 },
    next: { type: Date, default: Date.now },
  },
  [[{ state: 1, next: 1 }, {}]],
);
export const User = model("User", {
  email: { type: String, unique: true },
  password: String,
  emailVerified: Boolean,
  emailReminders: Boolean,
  passwordChangedAt: Date,
  verifyLink: { type: { hash: String, expires: Date }, select: false },
  resetLink: { type: { hash: String, expires: Date }, select: false },
  name: String,
  role: String,
  phone: String,
  optIn: Boolean,
  children: [String],
  adults: [String],
  certificate: { type: Buffer, select: false },
  certificateMime: String,
  certificateId: String,
  verified: Boolean,
  listing: String,
  screening: mongoose.Schema.Types.Mixed,
  decisions: {
    type: [mongoose.Schema.Types.Mixed],
    select: false,
    default: undefined,
  },
  saved: [String],
  status: String,
  bio: String,
  qualification: String,
  years: Number,
  rate: Number,
  photo: Number,
  gender: String,
  courses: [String],
  languages: [String],
  hours: [Number],
  days: [Number],
  demoProfile: Boolean,
  sample: Boolean,
});
export const Policy = model("Policy", {
  _id: String,
  threshold: Number,
  changes: [mongoose.Schema.Types.Mixed],
});
export const Feedback = model("Feedback", {
  author: { type: String, unique: true },
  rating: Number,
  comment: String,
  consent: Boolean,
  status: String,
  moderator: String,
});
export const Ticket = model("Ticket", {
  email: String,
  message: String,
  resolved: { type: Boolean, default: false },
});
export const Session = model("Session", {
  hash: { type: String, unique: true },
  uid: String,
  expires: { type: Date, expires: 0 },
});
const unique = {
  unique: true,
  partialFilterExpression: { status: "confirmed" },
};
export const Lesson = model(
  "Lesson",
  {
    tutor: String,
    student: String,
    learnerType: String,
    learnerKey: String,
    trialClaim: Boolean,
    learner: String,
    start: Date,
    status: String,
    course: String,
    note: String,
    preparation: String,
    rating: Number,
    review: String,
    reminded: Boolean,
    revision: { type: Number, default: 0 },
  },
  [
    [
      { student: 1, tutor: 1, learnerKey: 1 },
      { unique: true, partialFilterExpression: { trialClaim: true } },
    ],
    [{ tutor: 1, start: 1 }, unique],
    [{ student: 1, start: 1 }, unique],
  ],
);
export const Message = model("Message", {
  from: String,
  to: String,
  text: String,
});
export const Article = model("Article", {
  title: { type: String, unique: true },
  body: String,
});
export const Job = model(
  "Job",
  {
    lesson: String,
    recipient: String,
    event: String,
    status: String,
    revision: Number,
    attempts: { type: Number, default: 0 },
    next: Date,
    reason: String,
  },
  [[{ lesson: 1, recipient: 1, event: 1, revision: 1 }, { unique: true }]],
);
export const demo =
  process.env.DEMO_MODE === "true" ||
  (!process.env.MONGODB_URI &&
    process.env.DEMO_MODE !== "false" &&
    process.env.NODE_ENV !== "production");
const profiles = [
  [
    "Hamza Ali",
    "Male",
    [1, 2],
    ["Urdu", "Arabic"],
    [9, 10, 17, 18],
    9,
    1200,
    "I combine careful listening with short daily revision plans. I help adults memorise surahs and refine pronunciation.",
  ],
  [
    "Aisha Rahman",
    "Female",
    [0, 1, 3],
    ["Urdu", "English"],
    [16, 18, 19, 20],
    7,
    1000,
    "I teach children and absolute beginners using stories, sound games and gentle correction. Parents get a short practice plan.",
  ],
  [
    "Bilal Khan",
    "Male",
    [4, 1],
    ["English", "Arabic"],
    [8, 11, 15, 19],
    12,
    1600,
    "My lessons connect the meaning of each verse with its context. I work with adults and advanced students.",
  ],
  [
    "Maryam Ahmed",
    "Female",
    [2, 4],
    ["English", "Urdu", "Arabic"],
    [9, 10, 13, 17],
    11,
    1400,
    "I coach women and teens through memorisation, revision and guided reflection on the meanings of surahs.",
  ],
  [
    "Yusuf Malik",
    "Male",
    [0, 3],
    ["Urdu", "Punjabi", "Pashto"],
    [15, 16, 18, 21],
    5,
    800,
    "I help young readers learn the Arabic alphabet and build reading fluency with short, playful exercises.",
  ],
  [
    "Sara Noor",
    "Female",
    [1, 3],
    ["English", "Urdu", "Punjabi"],
    [8, 10, 11, 12],
    6,
    1100,
    "I work with adult beginners returning to recitation, focusing on confidence, breath and articulation.",
  ],
];
export const teachers = profiles.map(
  ([name, gender, cs, languages, hours, years, rate, bio], photo) => ({
    role: "tutor",
    photo,
    name,
    gender,
    courses: cs.map((i) => subjects[i]),
    languages,
    hours,
    years,
    rate,
    bio,
    days: photo === 2 ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6],
    qualification: "Quran studies · teaching certificate",
    status: "approved",
  }),
);
const articles = [
  [
    "Free trials and fees",
    "Each learner can book one free 30-minute trial with each teacher. Cancelled trials do not count. The PKR rate shown on each profile is for an hour of follow-up teaching. Arrange paid lessons directly with the tutor.",
  ],
  [
    "Change or cancel a booking",
    "Open My classes, select a future trial and choose Reschedule or Cancel. A new time is only confirmed if it is still available.",
  ],
  [
    "Online classroom and joining links",
    "Lessons are online. Open Messages after booking and agree on a meeting link with your tutor. All times are shown in Pakistan time.",
  ],
  [
    "Children and families",
    "A parent can add a child’s first name from the dashboard and choose the learner when booking with a verified teacher. The adult manages all messages.",
  ],
  [
    "Become a tutor",
    "Apply through Become a tutor. Include your teaching experience and qualifications. Upload a certificate and set weekly availability. Eligible teachers can be listed for adults. An administrator must verify teachers before child bookings.",
  ],
  [
    "WhatsApp reminders",
    "Add your international phone number in Settings and opt in to receive booking updates and reminders. Delivery requires a connected messaging service.",
  ],
  [
    "Choosing a course",
    "Start with Noorani Qaida for letters, Nazra for reading, Tajweed for pronunciation, Hifz for memorisation or Tafseer for meaning.",
  ],
];
export async function setup() {
  await mongoose.connect(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/sabaq_local",
    { serverSelectionTimeoutMS: 5000 },
  );
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  if (!(await Article.countDocuments()))
    await Article.insertMany(
      articles.map(([title, body]) => ({ title, body })),
    );
  if (!demo) {
    if (await User.exists({ sample: true }))
      throw Error("Use a database without demo accounts.");
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD?.length >= 12)
      await User.updateOne(
        { email: process.env.ADMIN_EMAIL.toLowerCase() },
        {
          $setOnInsert: {
            name: "Administrator",
            role: "admin",
            password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
          },
        },
        { upsert: true },
      );
    return;
  }
  if (await User.exists({ sample: true })) return;
  const password = await bcrypt.hash("SabaqDemo!26", 10);
  const users = await User.insertMany(
    [
      ...teachers,
      { name: "Amina Khan", role: "student", children: ["Rayyan"] },
      { name: "Admin", role: "admin" },
    ].map((u) => ({
      ...u,
      sample: true,
      password,
      email: u.name.split(" ")[0].toLowerCase() + "@sabaq.test",
    })),
  );
  await Lesson.create({
    student: users[6].id,
    tutor: users[1].id,
    learner: "Rayyan",
    start: new Date(Date.now() - 86400000),
    course: subjects[0],
    status: "completed",
    note: "Practise the first six letters for five minutes each day.",
  });
}
export function slots(t, busy = []) {
  const now = Date.now(),
    today = new Date(now + 18000000).toISOString().slice(0, 10);
  const result = [];
  for (let d = 0; d < 14; d++)
    for (const h of [...t.hours].sort((a, b) => a - b)) {
      const ms = Date.parse(today) + d * 86400000 + (h - 5) * 3600000;
      if (
        ms > now + 900000 &&
        t.days.includes(new Date(ms).getUTCDay()) &&
        !busy.includes(ms)
      )
        result.push(new Date(ms).toISOString());
    }
  return result;
}
function publicText(value) {
  return value?.replace(
    /[^\s@]+@[^\s@]+|\+?\d(?:[ ().-]*\d){6,}/g,
    "[contact removed]",
  );
}
export async function directory(id) {
  const list = await User.find({
    role: "tutor",
    status: "approved",
    ...(id ? { _id: id } : {}),
  })
    .select(
      "name bio courses languages gender qualification hours days rate years photo sample demoProfile verified listing",
    )
    .lean();
  const lessons = await Lesson.find({
    tutor: { $in: list.map((t) => t._id.toString()) },
    $or: [
      { status: "confirmed", start: { $gt: new Date() } },
      { rating: { $exists: true } },
    ],
  })
    .select("tutor start rating review")
    .lean();
  return list.map((t) => {
    const mine = lessons.filter((b) => b.tutor === String(t._id)),
      reviews = mine
        .filter((b) => b.rating)
        .map(({ rating, review }) => ({ rating, review: publicText(review) }));
    return {
      ...t,
      name: publicText(t.name),
      bio: publicText(t.bio),
      qualification: publicText(t.qualification),
      slots: slots(
        t,
        mine.map((b) => +b.start),
      ),
      reviews,
      rating: reviews.length
        ? (reviews.reduce((a, b) => a + b.rating, 0) / reviews.length).toFixed(
            1,
          )
        : null,
    };
  });
}
