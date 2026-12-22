import { bookingMail } from "./mail.js";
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
  await bookingMail(b, event);
}
async function send(phone, text) {
  const env = process.env;
  if (!env.N8N_URL || !env.N8N_SECRET) throw Error("Configure n8n");
  const r = await fetch(env.N8N_URL, {
    method: "POST",
    signal: AbortSignal.timeout(90000),
    redirect: "error",
    headers: {
      "content-type": "application/json",
      "x-sabaq-key": env.N8N_SECRET,
    },
    body: JSON.stringify({ phone, text }),
  });
  if ([401, 403].includes(r.status))
    throw Error("Check n8n Header Auth and x-sabaq-key");
  if (r.status === 503) throw Error("Workflow unavailable");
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
      { returnDocument: "after" },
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
          e.message === "Configure n8n" || e.message.startsWith("Check n8n")
            ? e.message
            : "Check workflow and delivery logs";
        // A timed-out webhook can still deliver the message.
        const retry =
          e.message === "Workflow unavailable" ||
          e.cause?.code === "ECONNREFUSED";
        if (
          !retry &&
          !e.message.startsWith("Check n8n") &&
          e.message !== "Configure n8n"
        )
          j.reason = "Uncertain delivery. Check provider before retry.";
        j.status = retry && j.attempts < 3 ? "queued" : "failed";
        j.next = new Date(Date.now() + 60000 * j.attempts);
      }
    }
    await j.save();
  }
}
