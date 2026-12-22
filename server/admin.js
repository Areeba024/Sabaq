import { mailEnabled } from "./mail.js";
import { Mail } from "./data.js";
import { review, threshold } from "./screening.js";
import { Policy } from "./data.js";

import { z } from "zod";

import { User, Article, Job, demo } from "./data.js";
import { suggestCourses } from "./intelligence.js";

export function adminRoutes(api, { admin, str, id, check, digest, chatUrl }) {
  api.get("/admin", admin, async (req, res) => {
    const [users, articles, jobs] = await Promise.all([
      User.find().select(
        "name email status role bio qualification years courses verified screening decisions certificateId listing sample demoProfile",
      ),
      Article.find(),
      Job.find().sort({ updatedAt: -1 }).limit(60),
    ]);
    res.json({
      threshold: await threshold(),
      users,
      articles,
      jobs,
      mailJobs: await Mail.find()
        .sort({ updatedAt: -1 })
        .limit(30)
        .select("kind state attempts updatedAt"),
      configured: {
        Email: mailEnabled(),
        "Local embeddings": true,
        "n8n workflow":
          !!(process.env.N8N_URL && process.env.N8N_SECRET) && !demo,
        Chatwoot: !!(chatUrl && process.env.CHATWOOT_TOKEN),
        Ollama: !!process.env.OLLAMA_URL,
      },
    });
  });
  api.get("/admin/fit/:id", admin, async (req, res) => {
    const t = await User.findOne({
      _id: id.parse(req.params.id),
      role: "tutor",
    });
    check(t, "Unknown tutor.", 404);
    res.json({ suggestions: await suggestCourses(t.bio) });
  });
  api.patch("/admin/threshold", admin, async (req, res) => {
    const value = z.number().int().min(0).max(100).parse(req.body.threshold);
    await Policy.updateOne(
      { _id: "screening" },
      {
        $set: { threshold: value },
        $push: { changes: { value, actor: req.user.id, at: new Date() } },
      },
      { upsert: true },
    );
    res.json({ threshold: value });
  });
  api.patch("/admin/tutors/:id", admin, async (req, res) => {
    const action = z
      .enum(["approved", "verified", "pending", "rejected"])
      .parse(req.body.status);
    const t = await User.findOne({
      _id: id.parse(req.params.id),
      role: "tutor",
    });
    check(t, "Unknown tutor.", 404);
    check(
      !t.sample && !t.demoProfile,
      "Demo profiles cannot be screened.",
      409,
    );
    if (action === "verified")
      check(
        t.certificateId &&
          req.body.checked === true &&
          req.body.token === digest(req.sessionHash + t.certificateId),
        "Download and check the current certificate first.",
      );
    const updated = await review(t, {}, action, req.user.id);
    res.json({ listing: updated.listing });
  });
  api.post("/admin/articles", admin, async (req, res) => {
    const d = z.object({ title: str(80), body: str(800) }).parse(req.body);
    res.json(
      await Article.findOneAndUpdate({ title: d.title }, d, {
        upsert: true,
        returnDocument: "after",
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
}
