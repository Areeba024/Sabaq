import { emailRoutes, mailEnabled, queueMail } from "./mail.js";
import mongoose from "mongoose";
import { adminRoutes } from "./admin.js";
import { lessonsRoutes, trialMessage } from "./lessons.js";
import { communityRoutes } from "./community.js";
import { certificate, types, maxBytes, review, decide } from "./screening.js";

import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { User, Session, demo, directory } from "./data.js";
import { rank, answer } from "./intelligence.js";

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
  user
    ? {
        ...user.toObject(),
        password: undefined,
        certificate: undefined,
        decisions: undefined,
      }
    : null;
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
app.get("/health/ready", (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ ready });
});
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
  check(
    mongoose.connection.readyState === 1,
    "Database unavailable. Please retry.",
    503,
  );
  if (req.method !== "GET") {
    check(
      !req.headers.origin ||
        (URL.canParse(req.headers.origin) &&
          new URL(req.headers.origin).host === req.headers.host &&
          (!process.env.APP_URL ||
            process.env.NODE_ENV !== "production" ||
            req.headers.origin === new URL(process.env.APP_URL).origin)),
      "Cross-site request blocked.",
    );
    if (req.path !== "/certificate" || req.method !== "POST")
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
    mail: mailEnabled(),
    demo,
    chat:
      chatUrl && process.env.CHATWOOT_TOKEN
        ? { url: chatUrl, token: process.env.CHATWOOT_TOKEN }
        : null,
  }),
);
api.use(
  ["/login", "/register"],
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
    u && !u.demoProfile && (await bcrypt.compare(data.password, u.password)),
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
      ...(isTutor
        ? {
            ...tutorInfo,
            phone: z
              .string()
              .regex(/^\+[1-9]\d{7,14}$/)
              .optional(),
          }
        : {}),
    })
    .parse(req.body);
  data.password = await bcrypt.hash(data.password, 12);
  const u = new User({
    ...data,
    role: isTutor ? "tutor" : "student",
    ...(isTutor ? { status: "pending", days: [], hours: [] } : {}),
  });
  if (isTutor) {
    Object.assign(u, await decide(u));
    u.decisions = [u.screening];
  }
  await u.save();
  await queueMail("welcome", u, u.id);
  await queueMail("verify", u, "registration");
  if (isTutor) await queueMail("submitted", u, u.id);
  await login(req, res, u);
});
api.post("/logout", async (req, res) => {
  if (req.sessionHash) await Session.deleteOne({ hash: req.sessionHash });
  res.clearCookie("sabaq").json({});
});
api.patch(
  "/password",
  protect(),
  rateLimit({ windowMs: 900000, limit: 10 }),
  async (req, res) => {
    check(!req.user.sample, "Shared demo passwords cannot be changed.");
    const d = z.object({ current: password, next: password }).parse(req.body);
    check(
      await bcrypt.compare(d.current, req.user.password),
      "Current password is incorrect.",
      400,
    );
    check(d.current !== d.next, "Choose a different password.", 400);
    const changed = await User.updateOne(
      { _id: req.user.id, password: req.user.password },
      {
        $set: {
          password: await bcrypt.hash(d.next, 12),
          passwordChangedAt: new Date(),
        },
        $unset: { resetLink: 1 },
      },
    );
    check(changed.modifiedCount, "Sign in again and retry.", 409);
    await Session.updateMany(
      { uid: req.user.id, hash: { $ne: req.sessionHash } },
      { $set: { expires: new Date() } },
    );
    await queueMail("password", req.user, Date.now());
    res.json({ ok: true });
  },
);
emailRoutes(api, { check, email, password, protect });
communityRoutes(api, { protect, admin, str, id, email, check });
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
      emailReminders: z.boolean().optional(),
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
  check(
    ![...req.user.children, ...req.user.adults].some(
      (n) => n.toLowerCase() === data.name.toLowerCase(),
    ),
    "Choose a name distinct from child profiles.",
    400,
  );
  if (req.user.role === "tutor" && !req.user.sample) {
    check(data.phone, "A teacher phone number is required.", 400);
    if (req.user.status !== "approved")
      return res.json(me(await review(req.user, data)));
  }
  Object.assign(req.user, data);
  res.json(me(await req.user.save()));
});
api.post("/children", student, async (req, res) => {
  const name = str(35).parse(req.body.name);
  check(
    ![...req.user.children, ...req.user.adults, req.user.name].some(
      (n) => n.toLowerCase() === name.toLowerCase(),
    ) && req.user.children.length + req.user.adults.length < 10,
    "Choose a different name. Up to 10 learner profiles.",
    400,
  );
  const kind = z
    .enum(["adult", "child"])
    .default("child")
    .parse(req.body.learnerType);
  req.user[kind === "child" ? "children" : "adults"].push(name);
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
  if (!req.user.sample && req.user.status !== "approved")
    return res.json(me(await review(req.user, data)));
  Object.assign(req.user, data);
  res.json(me(await req.user.save()));
});
api.patch("/application", tutor, async (req, res) => {
  check(
    !req.user.sample && !req.user.verified,
    "Return to review before changing a verified profile.",
    409,
  );
  const changes = z
    .object({
      phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
      bio: tutorInfo.bio,
      qualification: tutorInfo.qualification,
    })
    .parse(req.body);
  res.json(me(await review(req.user, changes)));
});
api.post(
  "/certificate",
  tutor,
  (req, res, next) => {
    check(
      !req.user.sample && !req.user.verified,
      "Return to review before replacing a verified certificate.",
      409,
    );
    check(
      Object.hasOwn(types, req.headers["content-type"]),
      "Use PDF, JPEG, PNG or WebP.",
      415,
    );
    next();
  },
  express.raw({ type: () => true, limit: maxBytes, inflate: false }),
  async (req, res) => {
    const changes = await certificate(req.body, req.headers["content-type"]);
    res.json(me(await review(req.user, changes)));
  },
);
api.get("/certificates/:id", protect("admin", "tutor"), async (req, res) => {
  const key = id.parse(req.params.id);
  check(req.user.role === "admin" || req.user.id === key);
  const owner = await User.findOne({ _id: key, role: "tutor" }).select(
    "+certificate certificateMime certificateId",
  );
  check(owner?.certificate, "No certificate uploaded.", 404);
  if (req.user.role === "admin")
    res.set("X-Review-Token", digest(req.sessionHash + owner.certificateId));
  res
    .set("Content-Security-Policy", "default-src 'none'; sandbox")
    .attachment("certificate." + types[owner.certificateMime])
    .type(owner.certificateMime)
    .send(owner.certificate);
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
        { returnDocument: "after" },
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
lessonsRoutes(api, { protect, student, tutor, str, id, check });
adminRoutes(api, { admin, str, id, check, digest, chatUrl });
api.use((req, res) => res.status(404).json({ error: "Unknown request." }));
api.use((err, req, res, next) => {
  if (err.type === "entity.too.large")
    return res.status(413).json({ error: "Upload exceeds the size limit." });
  if (err instanceof z.ZodError) {
    const issue = err.issues[0];
    return res
      .status(400)
      .json({ error: [issue.path.join(" "), issue.message].join(" ") });
  }
  if (err.code === 11000)
    return res.status(409).json({
      error: err.keyPattern?.email
        ? "Email already in use. Sign in instead."
        : err.keyPattern?.learnerKey
          ? trialMessage
          : "That time is already booked. Choose another slot.",
    });
  if (err.status)
    return res
      .status(err.status)
      .json({ error: err.type ? "Invalid request body." : err.message });
  console.error("Request failed", err.name);
  res
    .status(500)
    .json({ error: "Could not complete the request. Please try again." });
});
