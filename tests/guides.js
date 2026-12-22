import { chromium } from "playwright";
import { fixture } from "./db.js";
import { PDFDocument } from "pdf-lib";
import express from "express";
import { resolve } from "node:path";
import { mkdir, writeFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const close = await fixture();
const { default: app } = await import("../server/app.js");
app.use(express.static("dist"));
app.get("/{*path}", (req, res) => res.sendFile(resolve("dist/index.html")));
const server = app.listen(0, "127.0.0.1");
const folder = "public/guides";
await mkdir(folder, { recursive: true });
const dir = await mkdtemp(resolve(tmpdir(), "sabaq-guides-"));
const size = { width: 1280, height: 720 };
const stamp = (ms) => new Date(Math.round(ms)).toISOString().slice(11, 23);
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.TEST_CHROME });
  const baseURL = "http://127.0.0.1:" + server.address().port;
  const setup = await browser.newContext({ baseURL });
  const post = async (url, data, method = "POST", headers = {}) => {
    const r = await setup.request.fetch("/api/" + url, {
      data,
      method,
      headers,
    });
    assert.ok(r.ok(), url + " returned " + r.status());
  };
  await post("register", {
    role: "tutor",
    name: "Training Applicant",
    email: "training@example.test",
    password: "Example123456",
    gender: "Female",
    courses: ["Tajweed"],
    languages: ["English"],
    years: 2,
    rate: 900,
    bio: "I teach Quran recitation and Tajweed using guided reading and regular feedback.",
    qualification: "Training example only",
    phone: "+12025550109",
  });
  await post("availability", { hours: [10, 11], days: [1, 3] }, "PATCH");
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("Training sample only - no credentials");
  await post("certificate", Buffer.from(await pdf.save()), "POST", {
    "Content-Type": "application/pdf",
  });
  await setup.close();
  for (const [slug, role] of [
    ["parent", "student"],
    ["teacher", "tutor"],
    ["admin", "admin"],
  ]) {
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      reducedMotion: "reduce",
      recordVideo: { dir, size },
    });
    await ctx.request.post("/api/demo", { data: { role } });
    const p = await ctx.newPage();
    const start = performance.now();
    const cues = [];
    p.setDefaultTimeout(10000);
    const click = (label) =>
      p.getByText(label, { exact: true }).first().click();
    async function show(message, ms = 3550) {
      cues.push([performance.now() - start, message]);
      await p.waitForTimeout(ms);
    }
    const focus = (loc) =>
      loc.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const poster = () => p.screenshot({ path: folder + "/" + slug + ".png" });
    await p.goto("/dashboard");
    await p.waitForSelector(".metrics");
    await p.evaluate(() => document.fonts.ready);
    if (role === "student") {
      await poster();
      await show("Open Overview to manage your family’s learner profiles.");
      await focus(p.locator("[name=learnerType]"));
      await p.selectOption("[name=learnerType]", "child");
      await p
        .locator('[aria-label="Learner name"]')
        .pressSequentially("Hana", { delay: 140 });
      await show("Choose Child or Adult and enter the learner’s first name.");
      await click("Add learner");
      await p.locator(".tag").filter({ hasText: "Hana" }).waitFor();
      await show(
        "Select Add learner. Children can only book verified teachers.",
      );
      await click("My classes");
      await p.waitForSelector(".work h3");
      await show("Use My classes to check lesson times or change a booking.");
      await click("Progress");
      await p.waitForSelector(".milestone");
      await show("Progress shows completed trials and your teacher’s notes.");
    } else if (role === "tutor") {
      await show("Open Schedule in your teaching dashboard.");
      await click("Schedule");
      await p.waitForSelector(".work .choice");
      await poster();
      await show("Select the weekdays you want to offer.");
      await click("Sun");
      await click("10:00 AM");
      await show("Choose start times. All times are in Pakistan time.");
      await click("Save times");
      await show(
        "Save times to update open slots. Existing bookings stay in place.",
        4100,
      );
      await click("My students");
      await p.waitForSelector(".work h3");
      await show("My students lists learners who have booked with you.");
    } else {
      await show("Open People to review applications and screening scores.");
      await click("People");
      await p.waitForSelector('[name="threshold"]');
      await poster();
      await show(
        "The threshold applies to future screenings for adult lessons.",
      );
      const card = p
        .locator("article")
        .filter({ hasText: "Training Applicant" });
      await focus(card.locator(".report").first());
      await show("Review the score breakdown and any missing requirements.");
      await focus(card.getByText("Download certificate"));
      await card.getByText("Download certificate").click();
      await show(
        "Download the certificate. Check the document and qualifications.",
        4200,
      );
      await show(
        "Only confirm and verify after genuine checks. This example is a training file.",
        4900,
      );
      await card.locator("summary").first().click();
      await focus(card.locator("details").first());
      await show("Open Decision history to see prior scores and decisions.");
    }
    const end = performance.now() - start;
    const video = p.video();
    await ctx.close();
    await video.saveAs(folder + "/" + slug + ".webm");
    await writeFile(
      folder + "/" + slug + ".vtt",
      "WEBVTT\n\n" +
        cues
          .map(
            ([ms, msg], i) =>
              stamp(ms) +
              " --> " +
              stamp((cues[i + 1]?.[0] ?? end) - 50) +
              "\n" +
              msg +
              "\n\n",
          )
          .join(""),
    );
    console.log("Recorded", slug, Math.round(end / 1000), "seconds");
  }
} finally {
  await browser?.close();
  server.close();
  await close();
}
