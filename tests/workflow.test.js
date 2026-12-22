import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { readFileSync } from "node:fs";
test("workflow uses header authentication, WAHA first and a fallback route", () => {
  const wf = JSON.parse(
    readFileSync("workflows/Sabaq-notifications.json", "utf8"),
  );
  assert.equal(wf.nodes[0].parameters.authentication, "headerAuth");
  assert.equal(
    wf.connections["WhatsApp via WAHA"].main[1][0].node,
    "SMS fallback",
  );
});
test("notification worker passes an opt-in notice to an authenticated test webhook and retries on failure", async () => {
  const db = await MongoMemoryServer.create({
    binary: { version: "7.0.14" },
    instance: {
      args:
        process.platform === "win32"
          ? []
          : [
              "--nounixsocket",
              "--setParameter",
              "diagnosticDataCollectionEnabled=false",
            ],
    },
  });
  const received = [];
  const server = http.createServer(async (req, res) => {
    let payload = "";
    for await (const chunk of req) payload += chunk;
    received.push([req.headers["x-sabaq-key"], JSON.parse(payload)]);
    res.writeHead(
      received.length === 1 ? 503 : received.length === 3 ? 500 : 200,
      {
        "Content-Type": "application/json",
      },
    );
    res.end(JSON.stringify({ accepted: true }));
  });
  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    Object.assign(process.env, {
      DEMO_MODE: "false",
      MONGODB_URI: db.getUri(),
      N8N_SECRET: "test-only",
      N8N_URL: "http://127.0.0.1:" + server.address().port,
    });
    delete process.env.ADMIN_EMAIL;
    delete process.env.SMTP_HOST;
    const { setup, User, Job, Lesson } = await import("../server/data.js");
    await setup();
    const { tick, enqueue } = await import("../server/jobs.js");
    const student = await User.create({
      email: "learner@example.test",
      phone: "+12025550109",
      optIn: true,
    });
    const tutor = await User.create({ email: "teacher@example.test" });
    const lesson = await Lesson.create({
      learner: "Private name",
      start: new Date(Date.now() + 86400000),
      student: student.id,
      tutor: tutor.id,
      status: "confirmed",
      course: "Tajweed",
    });
    await enqueue(lesson, "confirmed");
    await tick();
    assert.equal(await Job.countDocuments({ status: "queued" }), 1);
    await Job.updateOne({ status: "queued" }, { next: new Date() });
    await tick();
    assert.equal(received.length, 2);
    assert.equal(received[1][0], "test-only");
    assert.ok(!received[1][1].text.includes("Private name"));
    assert.equal(await Job.countDocuments({ status: "accepted" }), 1);
    await enqueue(lesson, "rescheduled");
    await tick();
    const uncertain = await Job.findOne({
      event: "rescheduled",
      recipient: student.id,
    });
    assert.equal(uncertain.status, "failed");
    assert.match(uncertain.reason, /Uncertain delivery/);
    await Job.updateMany({}, { next: new Date(0) });
    await tick();
    assert.equal(received.length, 3);
  } finally {
    server.close();
    await mongoose.disconnect();
    await db.stop();
  }
});
