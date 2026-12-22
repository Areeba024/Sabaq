import nodemailer from "nodemailer";
import { randomBytes, createHash } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Mail, User, Lesson, Session, demo } from "./data.js";
import { fmt } from "../shared.js";

const hash = (v) => createHash("sha256").update(v).digest("hex");
const escape = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function mailEnabled() {
  const e = process.env;
  if (demo || !e.SMTP_HOST || !e.MAIL_FROM || !e.APP_URL) return false;
  try {
    const url = new URL(e.APP_URL);
    return (
      !url.username &&
      !url.password &&
      url.origin === e.APP_URL.replace(/\/$/, "") &&
      (url.protocol === "https:" ||
        (e.NODE_ENV !== "production" &&
          url.protocol === "http:" &&
          ["127.0.0.1", "localhost"].includes(url.hostname)))
    );
  } catch {
    return false;
  }
}
const subjects = {
  welcome: "Welcome to Sabaq",
  verify: "Verify your email",
  reset: "Reset your password",
  password: "Your password changed",
  submitted: "Teacher application received",
  status: "Teacher application update",
  confirmed: "Free trial confirmed",
  rescheduled: "Trial rescheduled",
  cancelled: "Trial cancelled",
  reminder: "Your trial starts soon",
  support: "Support request received",
};
export async function queueMail(kind, u, key, extra = {}) {
  if (!mailEnabled() || !u.email || u.sample || u.demoProfile) return;
  try {
    await Mail.updateOne(
      { key: hash([kind, u.email, key].join("|")) },
      { $setOnInsert: { kind, to: u.email, uid: u.id, ...extra } },
      { upsert: true },
    );
  } catch (e) {
    if (e.code !== 11000) console.error("Could not queue email", kind);
  }
}
export async function bookingMail(b, kind) {
  if (!mailEnabled()) return;
  for (const user of await User.find({ _id: { $in: [b.student, b.tutor] } })) {
    if (kind === "reminder" && !user.emailReminders) continue;
    await queueMail(kind, user, b.id + "-" + b.revision, {
      lesson: b.id,
      revision: b.revision,
    });
  }
}
export async function applicationMail(user) {
  return queueMail("status", user, user.id + "-" + user.__v, {
    detail: user.listing,
  });
}
async function compose(job) {
  const user = job.uid ? await User.findById(job.uid) : null;
  if (job.kind === "status" && user?.listing !== job.detail) return;
  if (
    job.uid &&
    (!user || user.email !== job.to || user.sample || user.demoProfile)
  )
    return;
  let route = "/dashboard",
    action = "Open dashboard",
    subject = subjects[job.kind];
  let message = {
    welcome:
      "Your account is ready. Sign in to explore courses and manage your lessons.",
    password:
      "Your password has changed. If this was unexpected, reset your password and contact support immediately.",
    submitted:
      "We received your teacher application. Check your dashboard for missing requirements and next steps.",
    status:
      "Your teacher application is now " +
      job.detail +
      ". See your dashboard for the score and next steps.",
    support:
      "We received your message. Your support reference is " + job.detail + ".",
  }[job.kind];
  if (job.kind === "support") {
    route = "/support";
    action = "Open support";
  }
  if (job.lesson) {
    const b = await Lesson.findById(job.lesson);
    if (
      !b ||
      b.revision !== job.revision ||
      b.start <= new Date() ||
      (job.kind === "reminder" && !user.emailReminders)
    )
      return;
    const teaching = user.id === b.tutor;
    if (teaching && job.kind === "confirmed") subject = "New trial booking";
    const other = await User.findById(teaching ? b.student : b.tutor).select(
      "name",
    );
    message =
      subject +
      ". " +
      b.course +
      " with " +
      (other?.name || "your lesson partner") +
      ". " +
      fmt(b.start, { dateStyle: "full", timeStyle: "short" }) +
      " PKT (Pakistan time). Duration: 30 minutes.";
    route = teaching ? "/schedule" : "/classes";
    action = "View classes";
  }
  if (["verify", "reset"].includes(job.kind)) {
    if (job.kind === "verify" && user.emailVerified) return;
    const reset = job.kind === "reset",
      field = reset ? "resetLink" : "verifyLink",
      minutes = reset ? 30 : 1440;
    if (reset && user.passwordChangedAt >= job.createdAt) return;
    const token = randomBytes(32).toString("hex");
    const issued = await User.updateOne(
      {
        _id: user.id,
        ...(reset
          ? { password: user.password }
          : { emailVerified: { $ne: true } }),
      },
      {
        $set: {
          [field]: {
            hash: hash(token),
            expires: new Date(Date.now() + minutes * 60000),
          },
        },
      },
    );
    if (!issued.modifiedCount) return;
    action = subject;
    route = "/" + job.kind + "#" + token;
    message = reset
      ? "Use this single-use link within 30 minutes. If you did not request a password reset, ignore this email."
      : "Confirm your email address with this single-use link within 24 hours.";
  }
  const url = new URL(route, process.env.APP_URL).href;
  const greeting = user ? "Hello " + user.name + "," : "Hello,";
  return {
    to: job.to,
    from: { name: "Sabaq", address: process.env.MAIL_FROM },
    subject: "Sabaq | " + subject,
    messageId: "<" + job.key + "@" + process.env.MAIL_FROM.split("@")[1] + ">",
    text: [
      greeting,
      message,
      action + ": " + url,
      "Sabaq | Quran Tutor Match",
    ].join("\n\n"),
    html:
      '<main style="max-width:560px;padding:32px;background:#f8f6f0;color:#092f25;font:16px/1.6 Arial"><h1 style="font-family:Georgia;color:#164e40">Sabaq</h1><h2>' +
      subject +
      "</h2><p>" +
      escape(greeting) +
      "</p><p>" +
      escape(message) +
      '</p><a style="display:inline-block;padding:12px 18px;background:#164e40;color:#fff" href="' +
      escape(url) +
      '">' +
      action +
      "</a><p>Quran Tutor Match</p></main>",
  };
}
export async function deliverMail() {
  if (!mailEnabled()) return;
  const e = process.env,
    port = Number(e.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: e.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS:
      port !== 465 &&
      !(e.NODE_ENV !== "production" && e.SMTP_HOST === "127.0.0.1"),
    auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASS } : undefined,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  await Mail.updateMany(
    { state: "sending", updatedAt: { $lt: new Date(Date.now() - 180000) } },
    { $set: { state: "uncertain" } },
  );
  for (let i = 0; i < 12; i++) {
    const job = await Mail.findOneAndUpdate(
      { state: "queued", next: { $lte: new Date() } },
      { $set: { state: "sending" }, $inc: { attempts: 1 } },
      { sort: { createdAt: 1 }, returnDocument: "after" },
    );
    if (!job) break;
    try {
      const data = await compose(job);
      if (data) {
        await transport.sendMail(data);
        job.state = "accepted";
      } else job.state = "expired";
    } catch (err) {
      job.state =
        err.command === "DATA" && !err.responseCode
          ? "uncertain"
          : job.attempts >= 3 || err.responseCode >= 500
            ? "failed"
            : "queued";
      job.next = new Date(Date.now() + 60000 * job.attempts);
    }
    await job.save();
  }
}
export function emailRoutes(api, { check, email, password, protect }) {
  const limit = rateLimit({
    windowMs: 900000,
    limit: 15,
    message: { error: "Wait before trying again." },
  });
  const enabled = (_req, _res, next) => {
    check(mailEnabled(), "Email is not configured.", 503);
    next();
  };
  api.post("/forgot", limit, enabled, async (req, res) => {
    const u = await User.findOne({ email: email.parse(req.body.email) });
    if (u) await queueMail("reset", u, Math.floor(Date.now() / 60000));
    res.json({ ok: true });
  });
  api.post("/resend", limit, enabled, protect(), async (req, res) => {
    if (!req.user.emailVerified)
      await queueMail("verify", req.user, Math.floor(Date.now() / 60000));
    res.json({ ok: true });
  });
  for (const kind of ["reset", "verify"])
    api.post("/" + kind, limit, enabled, async (req, res) => {
      const reset = kind === "reset",
        field = reset ? "resetLink" : "verifyLink";
      const token = z
        .string()
        .regex(/^[a-f0-9]{64}$/)
        .parse(req.body.token);
      const changes = reset
        ? {
            password: await bcrypt.hash(password.parse(req.body.next), 12),
            passwordChangedAt: new Date(),
          }
        : { emailVerified: true };
      const u = await User.findOneAndUpdate(
        {
          [field + ".hash"]: hash(token),
          [field + ".expires"]: { $gt: new Date() },
        },
        { $set: changes, $unset: { [field]: 1 } },
        { returnDocument: "after" },
      );
      check(u, "This link is invalid or has expired.", 400);
      if (reset) {
        await Session.updateMany(
          { uid: u.id },
          { $set: { expires: new Date() } },
        );
        await queueMail("password", u, u.passwordChangedAt.getTime());
      }
      res.json({ ok: true });
    });
}
