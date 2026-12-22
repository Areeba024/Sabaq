import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { SMTPServer } from "smtp-server";
import { fixture } from "./db.js";

test("loopback SMTP receives account, teacher, support and trial mail", async () => {
  const stop = await fixture({ live: true });
  const inbox = [];
  let rejectOnce = true;
  const smtp = new SMTPServer({
    disabledCommands: ["AUTH", "STARTTLS"],
    authOptional: true,
    disableReverseLookup: true,
    onData(stream, session, done) {
      let data = "";
      stream.on("data", (chunk) => (data += chunk));
      stream.on("end", () => {
        if (rejectOnce) {
          rejectOnce = false;
          return done(Object.assign(Error("Temporary"), { responseCode: 451 }));
        }
        inbox.push({
          to: session.envelope.rcptTo[0].address,
          data: data
            .replace(/=\r?\n/g, "")
            .replace(/=([\dA-F]{2})/gi, (_, h) =>
              String.fromCharCode(parseInt(h, 16)),
            ),
        });
        done();
      });
    },
  });
  try {
    await new Promise((resolve) => smtp.listen(0, "127.0.0.1", resolve));
    Object.assign(process.env, {
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: String(smtp.server.address().port),
      MAIL_FROM: "notify@example.test",
      APP_URL: "http://127.0.0.1:3000",
    });
    const { default: app } = await import("../server/app.js");
    const { deliverMail } = await import("../server/mail.js");
    const { User, Lesson, Mail } = await import("../server/data.js");
    const { enqueue, tick } = await import("../server/jobs.js");
    const a = request.agent(app),
      email = "adult@example.test",
      password = "validPass123";
    const student = (
      await a
        .post("/api/register")
        .send({ name: "Adult Test", email, password })
        .expect(200)
    ).body;
    await deliverMail();
    assert.equal(await Mail.countDocuments({ state: "queued" }), 1);
    await Mail.updateMany({ state: "queued" }, { next: new Date(0) });
    await deliverMail();
    assert.equal(
      await Mail.countDocuments({ attempts: 2, state: "accepted" }),
      1,
    );
    const link = (kind) =>
      inbox
        .filter((x) => x.to === email && x.data.includes("/" + kind + "#"))
        .at(-1)
        ?.data.match(/#([a-f0-9]{64})/)?.[1];
    const token = link("verify");
    assert.ok(token);
    await User.updateOne({ email }, { "verifyLink.expires": new Date(0) });
    await a.post("/api/verify").send({ token }).expect(400);
    await a.post("/api/resend").send({}).expect(200);
    await deliverMail();
    const fresh = link("verify");
    assert.ok(fresh && fresh !== token);
    await a.post("/api/verify").send({ token: fresh }).expect(200);
    await a.post("/api/verify").send({ token: fresh }).expect(400);
    await a.post("/api/forgot").send({ email }).expect(200);
    await deliverMail();
    const reset = { token: link("reset"), next: "updatedPass123" };
    assert.ok(reset.token);
    await a.post("/api/reset").send(reset).expect(200);
    await a.get("/api/lessons").expect(401);
    await a.post("/api/reset").send(reset).expect(400);
    await a
      .post("/api/login")
      .send({ email, password: reset.next })
      .expect(200);
    await a
      .post("/api/support")
      .send({ email, message: "Test request from the support form" })
      .expect(201);
    const teacher = (
      await request(app)
        .post("/api/register")
        .send({
          email: "teacher@example.test",
          name: "Test Teacher",
          password,
          role: "tutor",
          gender: "Female",
          courses: ["Tajweed"],
          languages: ["Urdu"],
          years: 3,
          rate: 500,
          bio: "I teach beginning and advanced readers.",
          qualification: "Certificate",
        })
        .expect(200)
    ).body;
    const { review } = await import("../server/screening.js");
    await review(await User.findById(teacher._id), {}, "rejected", "test");
    await User.updateOne({ email }, { emailReminders: true });
    const b = await Lesson.create({
      student: student._id,
      tutor: teacher._id,
      course: "Tajweed",
      status: "confirmed",
      start: new Date(Date.now() + 86400000),
    });
    await enqueue(b, "confirmed");
    await enqueue(b, "confirmed");
    await deliverMail();
    b.start = new Date(Date.now() + 1800000);
    b.revision++;
    await b.save();
    await enqueue(b, "rescheduled");
    await tick();
    await tick();
    await deliverMail();
    b.status = "cancelled";
    b.revision++;
    await b.save();
    await enqueue(b, "cancelled");
    await deliverMail();
    for (const [subject, n] of Object.entries({
      "Welcome to Sabaq": 2,
      "Verify your email": 3,
      "Reset your password": 1,
      "Your password changed": 1,
      "Teacher application received": 1,
      "Teacher application update": 1,
      "Support request received": 1,
      "Free trial confirmed": 1,
      "New trial booking": 1,
      "Trial rescheduled": 2,
      "Trial cancelled": 2,
      "Your trial starts soon": 1,
    })) {
      const received = inbox.filter((x) =>
        x.data.includes("Subject: Sabaq | " + subject),
      );
      assert.equal(received.length, n, subject);
      if (subject === "New trial booking")
        assert.equal(received[0].to, "teacher@example.test");
      if (subject === "Your trial starts soon")
        assert.equal(received[0].to, email);
    }
    assert.equal(inbox.length, 17);
    for (const { data, to } of inbox) {
      assert.ok([email, "teacher@example.test"].includes(to));
      for (const value of [
        "notify@example.test",
        "text/plain",
        "text/html",
        "http://127.0.0.1:3000/",
      ])
        assert.ok(data.includes(value), value);
      assert.ok(!data.includes(password) && !data.includes(reset.next));
    }
    assert.equal(inbox.filter((x) => x.data.includes("PKT")).length, 7);
  } finally {
    smtp.close();
    await stop();
  }
});
