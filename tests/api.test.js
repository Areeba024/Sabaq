import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { fixture } from "./db.js";
let app, student, tutor, admin, teacher, b, stop, db;
before(async () => {
  stop = await fixture();
  app = (await import("../server/app.js")).default;
  db = await import("../server/data.js");
  async function sign(role) {
    const a = request.agent(app);
    await a.post("/api/demo").send({ role }).expect(200);
    return a;
  }
  student = await sign("student");
  tutor = await sign("tutor");
  admin = await sign("admin");
});
after(async () => {
  await stop?.();
});
test("session and role boundaries", async () => {
  await request(app).get("/api/lessons").expect(401);
  await student.get("/api/admin").expect(403);
  await tutor.post("/api/lessons").send({}).expect(403);
  await request(app)
    .post("/api/login")
    .set("Origin", "https://other.example")
    .send({})
    .expect(403);
  await student.post("/api/lessons").send({ tutor: "invalid" }).expect(400);
  await student.post("/api/children").send({ name: "Rayyan" }).expect(400);
});
test("local model, semantic results, private information excluded and grounded answers", async () => {
  const { vector } = await import("../server/intelligence.js");
  assert.equal((await vector("teacher")).length, 384);
  const { body } = await student
    .get("/api/tutors")
    .query({
      q: "patient female Tajweed teacher for my child in Urdu evenings",
    })
    .expect(200);
  teacher = body[0];
  assert.equal(teacher.name, "Aisha Rahman");
  assert.ok(!teacher.email && !teacher.password);
  let answer = await student
    .post("/api/ask")
    .send({ text: "How much does a trial cost?" })
    .expect(200);
  assert.match(answer.body.text, /free/);
  await admin
    .post("/api/admin/articles")
    .send({ title: "Book club", body: "Our book club meets on Mondays." })
    .expect(200);
  answer = await student
    .post("/api/ask")
    .send({ text: "When does the book club meet?" })
    .expect(200);
  assert.match(answer.body.text, /Monday/);
});
test("race for the same slot, time validation and message access", async () => {
  const payload = {
    tutor: teacher._id,
    learner: "Rayyan",
    start: teacher.slots[0],
    course: "Tajweed",
  };
  await student
    .post("/api/lessons")
    .send({ ...payload, start: new Date(0).toISOString() })
    .expect(409);
  const results = await Promise.all(
    [1, 2].map(() => student.post("/api/lessons").send(payload)),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  b = results.find((r) => r.status === 201).body;
  await student
    .post("/api/messages")
    .send({ to: b.tutor, text: "Salam" })
    .expect(200);
  const messages = await tutor.get("/api/messages").expect(200);
  assert.equal(messages.body[0].text, "Salam");
  await student
    .post("/api/messages")
    .send({ to: b.student, text: "self" })
    .expect(403);
  const other = request.agent(app);
  await other
    .post("/api/register")
    .send({
      name: "Other family",
      password: "sampletest123",
      email: "other@example.test",
      role: "admin",
    })
    .expect(200);
  await other.get("/api/admin").expect(403);
  await other
    .patch("/api/lessons/" + b._id)
    .send({ action: "cancel" })
    .expect(404);
  await other
    .post("/api/lessons")
    .send({ ...payload, learner: "Other family" })
    .expect(409);
});
test("rescheduling, notification jobs, cancellation and stale requests", async () => {
  const url = "/api/lessons/" + b._id;
  await student
    .patch(url)
    .send({ action: "reschedule", start: teacher.slots[1] })
    .expect(200);
  await tutor
    .patch(url)
    .send({ action: "completed", note: "Future" })
    .expect(409);
  await student.patch(url).send({ action: "cancel" }).expect(200);
  await student.patch(url).send({ action: "cancel" }).expect(409);
  await (await import("../server/jobs.js")).tick();
  assert.equal(await db.Job.countDocuments({ status: "expired" }), 4);
  assert.equal(await db.Job.countDocuments({ status: "no consent" }), 2);
});
test("attendance and reviews are limited to participants", async () => {
  const l = await db.Lesson.create({
    student: b.student,
    tutor: b.tutor,
    course: "Tajweed",
    learner: "Rayyan",
    start: new Date(Date.now() - 3600000),
    status: "confirmed",
  });
  const url = "/api/lessons/" + l.id;
  await tutor
    .patch(url)
    .send({ action: "completed", note: "Good work" })
    .expect(200);
  const review = { action: "review", rating: 5, review: "Helpful guidance." };
  await student.patch(url).send(review).expect(200);
  await student.patch(url).send(review).expect(409);
});
test("tutor registration, approval and login", async () => {
  const a = request.agent(app);
  const d = {
    name: "New Tutor",
    email: "new@example.test",
    password: "validPass123",
    role: "tutor",
    gender: "Female",
    courses: ["Tajweed"],
    languages: ["Urdu"],
    years: 3,
    rate: 500,
    bio: "I teach beginning and advanced readers.",
    qualification: "Certificate",
  };
  const u = (await a.post("/api/register").send(d).expect(200)).body;
  await a.get("/api/tutors/" + u._id).expect(404);
  await admin
    .patch("/api/admin/tutors/" + u._id)
    .send({ status: "approved" })
    .expect(200);
  await a.get("/api/tutors/" + u._id).expect(200);
  await a.post("/api/logout").send({}).expect(200);
  await a
    .post("/api/login")
    .send({ ...d, password: "badpass123" })
    .expect(401);
  await a.post("/api/login").send(d).expect(200);
  await a
    .patch("/api/availability")
    .send({ hours: [8, 9], days: [0] })
    .expect(200);
});
test("Noor recommends study preparation and assists tutor review without changing status", async () => {
  assert.match(b.preparation, /pronunciation/);
  const r = await admin.get("/api/admin/fit/" + teacher._id).expect(200);
  assert.equal(r.body.suggestions.length, 2);
  await tutor.get("/api/admin/fit/" + teacher._id).expect(403);
});
test("data protection and reminders in demo mode", async () => {
  const soon = await db.Lesson.create({
    student: b.student,
    tutor: b.tutor,
    learner: "Rayyan",
    course: "Tajweed",
    status: "confirmed",
    start: new Date(Date.now() + 1200000),
  });
  await student
    .patch("/api/settings")
    .send({ phone: "", name: "Amina", optIn: true })
    .expect(400);
  await student
    .patch("/api/settings")
    .send({ phone: "+12025550109", name: "Amina", optIn: true })
    .expect(200);
  const { tick } = await import("../server/jobs.js");
  await tick();
  await tick();
  assert.equal(
    await db.Job.countDocuments({ lesson: soon.id, event: "reminder" }),
    2,
  );
  assert.equal(
    await db.Job.countDocuments({ lesson: soon.id, status: "demo only" }),
    1,
  );
});
