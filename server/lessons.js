import { z } from "zod";

import { User, Lesson, Message, slots } from "./data.js";
import { prepareTrial } from "./intelligence.js";
import { enqueue } from "./jobs.js";
import { subjects } from "../shared.js";
export const trialMessage =
  "This learner already has a trial with this teacher. Check My classes or choose another teacher.";
export function lessonsRoutes(
  api,
  { protect, student, tutor, str, id, check },
) {
  const when = z.string().datetime();
  async function available(key, start, course) {
    const u = await User.findOne({
      _id: key,
      role: "tutor",
      status: "approved",
    });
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
      console.error("Notification enqueue failed for", b.id, e.name);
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
      [req.user.name, ...req.user.adults, ...req.user.children].includes(
        d.learner,
      ),
      "Select a current learner.",
      400,
    );
    const teacher = await available(d.tutor, d.start, d.course);
    const learnerType = req.user.children.includes(d.learner)
      ? "child"
      : "adult";
    check(
      learnerType === "adult" || teacher.verified,
      "Only verified teachers can teach children.",
    );
    const learnerKey =
      d.learner === req.user.name ? "self" : learnerType + ":" + d.learner;
    const trial = {
      student: req.user.id,
      tutor: d.tutor,
      $or: [
        { learnerKey },
        { learnerKey: { $exists: false }, learner: d.learner },
      ],
    };
    check(
      !(await Lesson.exists({ ...trial, status: { $ne: "cancelled" } })),
      trialMessage,
      409,
    );
    const preparation = await prepareTrial(d.course, teacher.bio).catch(()=>"Bring one question about your learning goal.");
    const b = await Lesson.create({
      ...d,
      preparation,
      learnerKey,
      learnerType,
      trialClaim: true,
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
          data = { status: "cancelled", trialClaim: false };
          event = "cancelled";
        } else {
          check(action === "reschedule" && req.user.role === "student");
          const start = when.parse(req.body.start);
          check(start !== b.start.toISOString(), "Pick another time.", 400);
          const t = await available(b.tutor, start, b.course);
          check(
            t.verified ||
              (b.learnerType
                ? b.learnerType === "adult"
                : !req.user.children.includes(b.learner)),
            "Only verified teachers can teach children.",
          );
          data = { start, reminded: false };
          event = "rescheduled";
        }
      }
    }
    const updated = await Lesson.findOneAndUpdate(
      { _id: b.id, revision: b.revision },
      { $set: data, $inc: { revision: 1 } },
      { returnDocument: "after" },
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
}
