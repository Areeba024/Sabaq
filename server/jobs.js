import { Job, Lesson, User, demo } from "./data.js";
import { fmt } from "../shared.js";
export async function enqueue(b, event) {
  for (const recipient of [b.student, b.tutor]) {
    const key = { lesson: b.id, revision: b.revision, recipient, event };
    await Job.updateOne(
      key,
      { $setOnInsert: { ...key, status: "queued", next: new Date() } },
      { upsert: true },
    );
  }
}
const opts = () => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  signal: AbortSignal.timeout(18000),
});
async function send(phone, text) {
  const env = process.env;
  if (!env.N8N_URL || !env.N8N_SECRET) throw Error("Configure n8n");
  const r = await fetch(env.N8N_URL, {
    ...opts(),
    headers: { ...opts().headers, "x-sabaq-key": env.N8N_SECRET },
    body: JSON.stringify({ phone, text }),
  });
  if (!r.ok || (await r.json()).accepted !== true)
    throw Error("Workflow unconfirmed");
}
export async function tick() {
  for (const b of await Lesson.find({
    status: "confirmed",
    reminded: { $ne: true },
    start: { $gt: new Date(), $lte: new Date(Date.now() + 3600000) },
  })) {
    await enqueue(b, "reminder");
    await Lesson.updateOne(
      { _id: b.id, revision: b.revision },
      { reminded: true },
    );
  }
  await Job.updateMany(
    { status: "sending", updatedAt: { $lt: new Date(Date.now() - 180000) } },
    {
      $set: {
        status: "failed",
        reason: "Uncertain delivery. Check provider before retry.",
      },
    },
  );
  for (let i = 0; i < 20; i++) {
    const j = await Job.findOneAndUpdate(
      { status: "queued", next: { $lte: new Date() } },
      { $set: { status: "sending" }, $inc: { attempts: 1 } },
      { new: true },
    );
    if (!j) break;
    const [b, u] = await Promise.all([
      Lesson.findById(j.lesson),
      User.findById(j.recipient),
    ]);
    if (!b || b.revision !== j.revision || b.start <= new Date())
      j.status = "expired";
    else if (!u?.optIn || !u.phone) j.status = "no consent";
    else if (demo) j.status = "demo only";
    else {
      try {
        await send(
          u.phone,
          "Sabaq • " +
            b.course +
            " trial " +
            j.event +
            " — " +
            fmt(b.start) +
            " PKT. " +
            (j.event === "reminder" && u.role === "student" && b.preparation
              ? b.preparation
              : "Sign in to see your classes."),
        );
        j.status = "accepted";
        j.reason = "";
      } catch (e) {
        j.reason =
          e.message === "Configure n8n"
            ? e.message
            : "Check workflow and delivery logs";
        j.status = j.attempts >= 3 ? "failed" : "queued";
        j.next = new Date(Date.now() + 60000 * j.attempts);
      }
    }
    await j.save();
  }
}
