import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import {
  User,
  Article,
  Lesson,
  Session,
  Job,
  Message,
  demo,
  directory,
  slots,
} from "./data.js";
import { rank, answer, prepareTrial, suggestCourses } from "./intelligence.js";
import { enqueue } from "./jobs.js";
import { subjects, languages, hours } from "../shared.js";
const app = express(),
  api = express.Router();
export default app;
const str = (max = 100, min = 1) => z.string().trim().min(min).max(max),
  id = z.string().regex(/^[0-9a-f]{24}$/),
  password = z
    .string()
    .min(8)
    .max(72)
    .refine((s) => Buffer.byteLength(s) <= 72, "Use up to 72 password bytes");
const email = z.string().trim().email().max(200).toLowerCase();
const unique = (schema, max) =>
  z
    .array(schema)
    .min(1)
    .max(max)
    .refine((a) => new Set(a).size === a.length);
const tutorInfo = {
  gender: z.enum(["Female", "Male"]),
  qualification: str(160, 4),
  courses: unique(z.enum(subjects), 5),
  languages: unique(z.enum(languages), 5),
  rate: z.number().int().min(100).max(50000),
  years: z.number().int().min(0).max(70),
  bio: str(700, 25),
};
const digest = (s) => createHash("sha256").update(s).digest("hex");
function check(ok, msg = "Access denied.", status = 403) {
  if (!ok) throw Object.assign(Error(msg), { status });
}
const protect =
  (...roles) =>
  (req, res, next) => {
    check(req.user, "Please sign in first.", 401);
    if (roles.length) check(roles.includes(req.user.role));
    next();
  };
const admin = protect("admin"),
  student = protect("student"),
  tutor = protect("tutor");
const me = (user) =>
  user ? { ...user.toObject(), password: undefined } : null;
const chatUrl = process.env.CHATWOOT_URL
  ? new URL(process.env.CHATWOOT_URL).origin
  : null;
const origins = chatUrl ? [chatUrl] : [];
app.use(
  helmet({
    contentSecurityPolicy: process.argv.includes("--dev")
      ? false
      : {
          directives: {
            scriptSrc: ["'self'", ...origins],
            frameSrc: ["'self'", ...origins],
            connectSrc: ["'self'", ...origins],
            upgradeInsecureRequests: null,
          },
        },
    strictTransportSecurity: process.env.NODE_ENV === "production",
  }),
);
app.use("/api", api);
api.use(
  express.json({ limit: "24kb" }),
  rateLimit({
    limit: 300,
    windowMs: 60000,
    message: { error: "Too many requests. Wait a minute." },
  }),
);
api.use(async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET") {
    check(
      !req.headers.origin ||
        new URL(req.headers.origin).host === req.headers.host,
      "Cross-site request blocked.",
    );
    check(req.is("application/json"), "Send JSON.", 415);
  }
  const token = req.headers.cookie?.match(/(?:^|; )sabaq=([a-f0-9]{64})/)?.[1];
  if (token) {
    req.sessionHash = digest(token);
    const s = await Session.findOne({
      hash: req.sessionHash,
      expires: { $gt: new Date() },
    });
    if (s) req.user = await User.findById(s.uid);
  }
  next();
});
async function login(req, res, u) {
  const token = randomBytes(32).toString("hex"),
    maxAge = 7 * 86400000;
  if (req.sessionHash) await Session.deleteOne({ hash: req.sessionHash });
  await Session.create({
    uid: u.id,
    hash: digest(token),
    expires: new Date(Date.now() + maxAge),
  });
  res.cookie("sabaq", token, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.COOKIE_SECURE === "true" ||
      process.env.NODE_ENV === "production",
    maxAge,
  });
  res.json(me(u));
}
api.get("/me", (req, res) =>
  res.json({
    user: me(req.user),
    demo,
    chat:
      chatUrl && process.env.CHATWOOT_TOKEN
        ? { url: chatUrl, token: process.env.CHATWOOT_TOKEN }
        : null,
  }),
);
api.use(
  ["/login", "/register", "/demo"],
  rateLimit({
    windowMs: 900000,
    limit: 25,
    message: { error: "Wait 15 minutes before trying again." },
  }),
);
api.post("/demo", async (req, res) => {
  check(demo);
  const role = z.enum(["student", "admin", "tutor"]).parse(req.body.role);
  const u = await User.findOne({
    role,
    sample: true,
    ...(role === "tutor" ? { photo: 1 } : {}),
  });
  check(u, "Demo unavailable.", 404);
  await login(req, res, u);
});
api.post("/login", async (req, res) => {
  const data = z.object({ password, email }).parse(req.body);
  const u = await User.findOne({ email: data.email });
  check(
    u && (await bcrypt.compare(data.password, u.password)),
    "Incorrect email or password.",
    401,
  );
  await login(req, res, u);
});
api.post("/register", async (req, res) => {
  const isTutor = req.body.role === "tutor";
  const data = z
    .object({
      name: str(60, 2),
      email,
      password,
      ...(isTutor ? tutorInfo : {}),
    })
    .parse(req.body);
  data.password = await bcrypt.hash(data.password, 12);
  const u = await User.create({
    ...data,
    role: isTutor ? "tutor" : "student",
    ...(isTutor
      ? { status: "pending", days: [1, 2, 3, 4, 5], hours: [17, 18, 19] }
      : {}),
  });
  await login(req, res, u);
});
api.post("/logout", async (req, res) => {
  if (req.sessionHash) await Session.deleteOne({ hash: req.sessionHash });
  res.clearCookie("sabaq").json({});
});
api.patch("/settings", protect(), async (req, res) => {
  const data = z
    .object({
      name: str(60, 2),
      phone: z
        .string()
        .regex(
          /^(?:\+[1-9]\d{7,14})?$/,
          "Enter an international number, for example +923001234567.",
        ),
      optIn: z.boolean(),
    })
    .parse(req.body);
  check(
    !data.optIn || data.phone,
    "Enter a phone number to enable reminders.",
    400,
  );
  check(
    req.user.role !== "tutor" || req.user.name === data.name,
    "Tutor identity changes require admin review.",
  );
  Object.assign(req.user, data);
  res.json(me(await req.user.save()));
});
api.post("/children", student, async (req, res) => {
  const name = str(35).parse(req.body.name);
  check(
    ![...req.user.children, req.user.name].some(
      (n) => n.toLowerCase() === name.toLowerCase(),
    ) && req.user.children.length < 10,
    "Choose a different name. Up to 10 learner profiles.",
    400,
  );
  req.user.children.push(name);
  res.json(me(await req.user.save()));
});
api.patch("/availability", tutor, async (req, res) => {
  const data = z
    .object({
      hours: unique(
        z.number().refine((h) => hours.includes(h)),
        14,
      ),
      days: unique(z.number().int().min(0).max(6), 7),
    })
    .parse(req.body);
  Object.assign(req.user, data);
  res.json(me(await req.user.save()));
});
api.post("/save", student, async (req, res) => {
  const key = id.parse(req.body.id);
  check(
    await User.exists({ _id: key, status: "approved" }),
    "Tutor unavailable.",
    404,
  );
  const action = req.user.saved.includes(key) ? "$pull" : "$addToSet";
  res.json(
    me(
      await User.findByIdAndUpdate(
        req.user.id,
        { [action]: { saved: key } },
        { new: true },
      ),
    ),
  );
});
api.get("/tutors", async (req, res) =>
  res.json(await rank(str(300, 0).parse(req.query.q || ""), await directory())),
);
api.get("/tutors/:id", async (req, res) => {
  const [t] = await directory(id.parse(req.params.id));
  check(t, "Tutor unavailable.", 404);
  res.json(t);
});
api.post(
  "/ask",
  rateLimit({
    limit: 30,
    windowMs: 60000,
    message: { error: "Try again in a minute." },
  }),
  async (req, res) => res.json(await answer(str(300).parse(req.body.text))),
);
const when = z.string().datetime();
async function available(key, start, course) {
  const u = await User.findOne({ _id: key, role: "tutor", status: "approved" });
  check(
    u && u.courses.includes(course),
    "That course or tutor is unavailable.",
    409,
  );
  check(slots(u).includes(start), "Choose an available future time.", 409);
  return u;
}
async function notify(b, event) {
  try {
    await enqueue(b, event);
  } catch (e) {
    console.error("Notification enqueue failed for", b.id, e.message);
  }
}
api.post("/lessons", student, async (req, res) => {
  const d = z
    .object({
      tutor: id,
      start: when,
      course: z.enum(subjects),
      learner: str(60),
    })
    .parse(req.body);
  check(
    [req.user.name, ...req.user.children].includes(d.learner),
    "Select a current learner.",
    400,
  );
  const teacher = await available(d.tutor, d.start, d.course);
  const preparation = await prepareTrial(d.course, teacher.bio);
  const b = await Lesson.create({
    ...d,
    preparation,
    student: req.user.id,
    status: "confirmed",
  });
  await notify(b, "confirmed");
  res.status(201).json(b);
});
const mine = (u) => (u.role === "admin" ? {} : { [u.role]: u.id });
api.get("/lessons", protect(), async (req, res) => {
  const rows = await Lesson.find(mine(req.user)).sort({ start: 1 }).lean();
  const users = await User.find({
    _id: { $in: rows.flatMap((b) => [b.student, b.tutor]) },
  })
    .select("name")
    .lean();
  const names = Object.fromEntries(users.map((u) => [u._id, u.name]));
  res.json(
    rows.map((b) => ({
      ...b,
      tutorName: names[b.tutor],
      studentName: names[b.student],
    })),
  );
});
api.patch("/lessons/:id", protect(), async (req, res) => {
  const b = await Lesson.findOne({
    _id: id.parse(req.params.id),
    ...mine(req.user),
  });
  check(b, "Booking not found.", 404);
  const { action } = req.body;
  let data, event;
  if (action === "review") {
    check(
      req.user.role === "student" && b.status === "completed" && !b.rating,
      "Only completed lessons can be reviewed once.",
      409,
    );
    data = z
      .object({ rating: z.number().int().min(1).max(5), review: str(400) })
      .parse(req.body);
  } else {
    check(b.status === "confirmed", "This booking has already changed.", 409);
    if (["completed", "absent"].includes(action)) {
      check(
        req.user.role === "tutor" && b.start <= new Date(),
        "Record attendance once the class starts.",
        409,
      );
      data = { status: action, note: str(600).parse(req.body.note) };
    } else {
      check(b.start > new Date(), "This lesson has already started.", 409);
      if (action === "cancel") {
        data = { status: "cancelled" };
        event = "cancelled";
      } else {
        check(action === "reschedule" && req.user.role === "student");
        const start = when.parse(req.body.start);
        check(start !== b.start.toISOString(), "Pick another time.", 400);
        await available(b.tutor, start, b.course);
        data = { start, reminded: false };
        event = "rescheduled";
      }
    }
  }
  const updated = await Lesson.findOneAndUpdate(
    { _id: b.id, revision: b.revision },
    { $set: data, $inc: { revision: 1 } },
    { new: true },
  );
  check(updated, "This booking just changed. Refresh and retry.", 409);
  if (event) await notify(updated, event);
  res.json(updated);
});
api.get("/messages", protect(), async (req, res) => {
  const key = req.user.id;
  res.json(
    (
      await Message.find({ $or: [{ from: key }, { to: key }] })
        .sort({ createdAt: -1 })
        .limit(500)
    ).reverse(),
  );
});
api.post("/messages", protect("student", "tutor"), async (req, res) => {
  const data = z.object({ to: id, text: str(1200) }).parse(req.body);
  check(
    await Lesson.exists({
      ...mine(req.user),
      [req.user.role === "student" ? "tutor" : "student"]: data.to,
      status: { $in: ["confirmed", "completed"] },
    }),
    "An active or completed lesson is required.",
  );
  res.json(await Message.create({ ...data, from: req.user.id }));
});
api.get("/admin", admin, async (req, res) => {
  const [users, articles, jobs] = await Promise.all([
    User.find().select(
      "name email status role bio qualification years courses",
    ),
    Article.find(),
    Job.find().sort({ updatedAt: -1 }).limit(60),
  ]);
  res.json({
    users,
    articles,
    jobs,
    configured: {
      "Local embeddings": true,
      "n8n workflow":
        !!(process.env.N8N_URL && process.env.N8N_SECRET) && !demo,
      Chatwoot: !!(chatUrl && process.env.CHATWOOT_TOKEN),
      Ollama: !!process.env.OLLAMA_URL,
    },
  });
});
api.get("/admin/fit/:id", admin, async (req, res) => {
  const t = await User.findOne({ _id: id.parse(req.params.id), role: "tutor" });
  check(t, "Unknown tutor.", 404);
  res.json({ suggestions: await suggestCourses(t.bio) });
});
api.patch("/admin/tutors/:id", admin, async (req, res) => {
  const status = z
    .enum(["approved", "rejected", "pending"])
    .parse(req.body.status);
  const key = id.parse(req.params.id);
  if (status !== "approved")
    check(
      !(await Lesson.exists({
        tutor: key,
        status: "confirmed",
        start: { $gt: new Date() },
      })),
      "Resolve future lessons before unlisting.",
      409,
    );
  check(
    await User.findOneAndUpdate({ _id: key, role: "tutor" }, { status }),
    "Unknown tutor.",
    404,
  );
  res.json({});
});
api.post("/admin/articles", admin, async (req, res) => {
  const d = z.object({ title: str(80), body: str(800) }).parse(req.body);
  res.json(
    await Article.findOneAndUpdate({ title: d.title }, d, {
      upsert: true,
      new: true,
    }),
  );
});
api.post("/admin/retry", admin, async (req, res) => {
  check(
    await Job.findOneAndUpdate(
      { _id: id.parse(req.body.id), status: "failed" },
      { status: "queued", next: new Date(), attempts: 0 },
    ),
    "This job can no longer be retried.",
    409,
  );
  res.json({});
});
api.use((req, res) => res.status(404).json({ error: "Unknown request." }));
api.use((err, req, res, next) => {
  if (err instanceof z.ZodError) {
    const issue = err.issues[0];
    return res
      .status(400)
      .json({ error: [issue.path.join(" "), issue.message].join(" ") });
  }
  if (err.code === 11000)
    return res
      .status(409)
      .json({
        error: err.keyPattern?.email
          ? "Email already in use. Sign in instead."
          : "That time is already booked. Choose another slot.",
      });
  if (err.status)
    return res
      .status(err.status)
      .json({ error: err.type ? "Invalid request body." : err.message });
  console.error(err.message);
  res
    .status(500)
    .json({ error: "Could not complete the request. Please try again." });
});
