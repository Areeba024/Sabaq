import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { certificate, hasContact, maxBytes } from "../server/screening.js";
import { courses } from "../shared.js";
import { answer } from "../server/intelligence.js";

test("all supported certificate images must decode and match the declared type", async () => {
  for (const format of ["png", "jpeg", "webp"]) {
    const image = await sharp({
      create: { width: 32, height: 20, channels: 3, background: "ivory" },
    })
      .toFormat(format)
      .toBuffer();
    const mime = "image/" + format;
    const stored = await certificate(image, mime);
    assert.deepEqual(stored.certificate, image);
    assert.equal(stored.certificateMime, mime);
    await assert.rejects(certificate(image.subarray(0, 15), mime), {
      status: 415,
    });
    await assert.rejects(
      certificate(image, format === "jpeg" ? "image/png" : "image/jpeg"),
      { status: 415 },
    );
  }
});
test("reject empty, corrupt and oversized documents and accept a one-page PDF", async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage();
  const bytes = Buffer.from(await pdf.save());
  const mime = "application/pdf";
  assert.ok((await certificate(bytes, mime)).certificateId);
  await assert.rejects(certificate(Buffer.alloc(0), mime), { status: 400 });
  await assert.rejects(
    certificate(Buffer.from("%PDF-1.7\ninvalid\n%%EOF"), mime),
    { status: 415 },
  );
  await assert.rejects(certificate(Buffer.alloc(maxBytes + 1), mime), {
    status: 400,
  });
});
test("screening detects common disguised contact details", () => {
  for (const text of [
    "name@example.test",
    "teacher [at] example [dot] com",
    "user (at) example (dot) org",
    "0 3 0 0 1 2 3 4 5 6 7",
    "۰۳۱۲ ۳۴۵۶۷۸۹",
    "wa.me/teacher",
    "insta​gram",
    "zero three one two three four five six",
  ])
    assert.ok(hasContact(text), text);
  assert.equal(
    hasContact("I use one short passage at a time in my lessons."),
    false,
  );
});
test("Noor handles child onboarding and religious questions independently of search", async () => {
  for (const q of [
    "Can I register my daughter?",
    "How do I add a child profile?",
    "Sign up my son",
  ]) {
    const reply = await answer(q);
    assert.match(reply.text, /child profile/);
    assert.match(reply.text, /verified/i);
    assert.ok(!reply.tutors);
  }
  for (const q of [
    "Is listening to music permissible?",
    "Can I read Quran during my period?",
    "Is it okay to recite Quran without wudu?",
    "کیا وضو ضروری ہے؟",
    "What is the ruling on fasting?",
  ]) {
    const reply = await answer(q);
    assert.match(reply.text, /qualified scholar/);
    assert.ok(!reply.tutors);
  }
  assert.equal(courses.find(([name]) => name === "Nazra")[3], "ناظرہ");
});
