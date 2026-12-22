import { queueMail } from "./mail.js";
import { hasContact } from "./screening.js";
import { Feedback, Ticket } from "./data.js";

import { rateLimit } from "express-rate-limit";
import { z } from "zod";

export function communityRoutes(
  api,
  { protect, admin, str, id, email, check },
) {
  api.get("/feedback", async (req, res) => {
    const list = await Feedback.find({ consent: true, status: "approved" })
      .sort({ updatedAt: -1 })
      .limit(50)
      .select("rating comment");
    const mine = req.user
      ? await Feedback.findOne({ author: req.user.id }).select(
          "rating comment consent status",
        )
      : null;
    res.json({ list, mine });
  });
  api.post("/feedback", protect(), async (req, res) => {
    const d = z
      .object({
        rating: z.number().int().min(1).max(5),
        comment: str(800, 3),
        consent: z.boolean(),
      })
      .parse(req.body);
    check(
      !d.consent || !hasContact(d.comment),
      "Remove contact details before sharing publicly.",
      400,
    );
    await Feedback.findOneAndUpdate(
      { author: req.user.id },
      { $set: { ...d, status: "pending" }, $unset: { moderator: 1 } },
      { upsert: true },
    );
    res.status(201).json({ ok: true });
  });
  api.post(
    "/support",
    rateLimit({
      windowMs: 60000,
      limit: 6,
      message: { error: "Please wait a minute before submitting again." },
    }),
    async (req, res) => {
      const d = z.object({ email, message: str(2000, 10) }).parse(req.body);
      const ticket = await Ticket.create(d);
      await queueMail("support", { email: d.email }, ticket.id, {
        detail: ticket.id,
      });
      res.status(201).json({ reference: ticket.id });
    },
  );
  api.get("/admin/inbox", admin, async (req, res) => {
    const [feedback, tickets] = await Promise.all([
      Feedback.find().sort({ updatedAt: -1 }),
      Ticket.find().sort({ resolved: 1, createdAt: -1 }),
    ]);
    res.json({ feedback, tickets });
  });
  api.patch("/admin/feedback/:id", admin, async (req, res) => {
    const d = z
      .object({
        status: z.enum(["approved", "declined"]),
        updatedAt: z.string().datetime(),
      })
      .parse(req.body);
    const item = await Feedback.findOneAndUpdate(
      { _id: id.parse(req.params.id), updatedAt: d.updatedAt },
      { $set: { status: d.status, moderator: req.user.id } },
    );
    check(item, "This comment has changed. Refresh before reviewing.", 409);
    res.json({ ok: true });
  });
  api.patch("/admin/support/:id", admin, async (req, res) => {
    const resolved = z.boolean().parse(req.body.resolved);
    check(
      await Ticket.findByIdAndUpdate(id.parse(req.params.id), { resolved }),
      "Request not found.",
      404,
    );
    res.json({ ok: true });
  });
}
