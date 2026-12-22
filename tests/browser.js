import { chromium } from "playwright";
import { fixture } from "./db.js";
import express from "express";
import assert from "node:assert/strict";
import { resolve } from "node:path";
const screenshots = process.env.SABAQ_SCREENSHOTS || "docs/verification";
const close = await fixture();
const { default: app } = await import("../server/app.js");
app.use(express.static("dist"));
app.get("/{*path}", (req, res) => res.sendFile(resolve("dist/index.html")));
const server = app.listen(0, "127.0.0.1");
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.TEST_CHROME });
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:" + server.address().port,
    viewport: { width: 1366, height: 820 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(7500);
  async function check(label) {
    await page.waitForSelector(".route");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(280);
    const width = await page.evaluate(
      () => document.body.scrollWidth - innerWidth,
    );
    assert.ok(width <= 1, label + " overflow by " + width);
    assert.equal(await page.locator(".route").count(), 1);
    assert.deepEqual(errors, []);
    if (["desktop", "mobile"].includes(label))
      await page.screenshot({
        path: screenshots + "/phase2-" + label + ".png",
      });
    console.log("OK", label);
  }
  const click = (name) => page.getByText(name, { exact: true }).first().click();
  async function visit(path) {
    await page.goto("/" + path);
    await check(path);
  }
  await page.goto("/");
  await page.waitForSelector(".intro .gaze");
  await page.waitForTimeout(850);
  await page.screenshot({ path: screenshots + "/phase2-intro.png" });
  await page.waitForSelector(".intro", { state: "hidden" });
  await check("desktop");
  async function capture(part, selector) {
    const target = page.locator(selector).first();
    await target.scrollIntoViewIfNeeded();
    await page.evaluate(async () =>
      Promise.all(
        [...document.images]
          .filter((i) => i.currentSrc.includes("/portraits/"))
          .map((i) => i.decode()),
      ),
    );
    await page.waitForTimeout(950);
    await target.screenshot({
      path:
        (part === "screening-mobile"
          ? screenshots + "/phase3-"
          : screenshots + "/phase2-") +
        part +
        ".png",
    });
  }
  await capture("books", ".showcase");
  const box = await page.locator(".books").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 90, box.y + box.height / 2, {
    steps: 6,
  });
  await page.mouse.up();
  await page.locator(".book[aria-label=Tajweed][aria-pressed=true]").waitFor();
  await page.click('[aria-label="Previous course"]');
  await capture("teachers", ".cast");
  await page.click('[aria-label="Next teacher"]');
  await page.waitForSelector(".actor.center");
  await page.locator(".book[aria-pressed=true]").press("ArrowRight");
  await page.locator(".book[aria-label=Tajweed][aria-pressed=true]").waitFor();
  await page
    .locator(".book[aria-label=Nazra] span")
    .getByText("\u0646\u0627\u0638\u0631\u06c1")
    .waitFor();
  await page.click(".showcopy .btn");
  await page.waitForURL("**/courses/tajweed");
  await check("course detail");
  await page.goto("/");
  await page.waitForSelector(".route");
  assert.equal(await page.locator(".intro").count(), 0);
  await page.click(".chatbtn");
  await page.fill('input[aria-label="Ask Noor"]', "Can I register my child?");
  await page.click('button[aria-label="Send to Noor"]');
  await page.getByText(/create a child profile/).waitFor();
  await page.evaluate(() => {
    history.pushState({}, "", "/courses");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await page.locator(".route").waitFor();
  await page.getByText(/create a child profile/).waitFor();
  await page.click(".chatbtn");
  await page.goto("/");
  await page.setViewportSize({ width: 390, height: 844 });
  await check("mobile");
  await capture("mobile-books", ".showcase");
  await capture("mobile-teachers", ".cast");
  const before = await page.locator(".cast h3").innerText();
  const stage = await page.locator(".stage").boundingBox();
  const cdp = await page.context().newCDPSession(page);
  for (const [type, offset] of [
    ["touchStart", 0],
    ["touchMove", 45],
    ["touchMove", 90],
    ["touchEnd", 0],
  ]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        type === "touchEnd"
          ? []
          : [{ x: stage.x + 180 - offset, y: stage.y + 135 }],
    });
  }
  await page.waitForFunction(
    (name) => document.querySelector(".cast h3").innerText !== name,
    before,
  );
  await page.route("**/api/tutors?*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 950));
    await route.continue();
  });
  await page.goto("/tutors");
  await page.waitForSelector(".discover");
  assert.equal(await page.locator(".turning").count(), 0);
  await page.waitForSelector(".turning img");
  await page.waitForSelector(".grid .teacher");
  await page.unroute("**/api/tutors?*");
  await check("tutors");
  await page.screenshot({
    path: screenshots + "/phase2-discovery.png",
    animations: "disabled",
  });
  await page.click(".mobileFilters");
  await page.selectOption("dialog select[aria-label=course]", "Tafseer");
  await page.selectOption("dialog select[aria-label=language]", "Pashto");
  await page.click("dialog .btn");
  await click("Clear filters");
  await page.locator(".grid .teacher").first().waitFor();
  await visit("match");
  await capture("wizard", ".wizard");
  for (const option of ["My child", "Tajweed", "Urdu", "Evening", "Female"])
    await click(option);
  await page
    .getByText(/Why this match/)
    .first()
    .waitFor();
  await check("AI results");
  await page.click(".grid .teacher a");
  await page.locator("a.choice").first().click();
  await page.locator(".booking [aria-pressed=true]").waitFor();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const p of ["courses", "tutors", "match", "teach", "design", "login"])
    await visit(p);
  await click("Parent");
  await page.waitForURL("**/dashboard");
  await check("dashboard");
  await visit("tutors");
  await click("Aisha Rahman");
  await check("profile");
  const bookmark = page
    .locator('[aria-label="Save tutor"],[aria-label="Remove bookmark"]')
    .first();
  await bookmark.waitFor();
  if ((await bookmark.getAttribute("aria-pressed")) === "false")
    await bookmark.click();
  await page.getByLabel("Remove bookmark").first().waitFor();
  await page.reload();
  await page.getByLabel("Remove bookmark").first().waitFor();
  console.log("OK bookmark persisted");
  await click("Book a free trial");
  await page.locator(".booking .choice").first().click();
  await check("booking");
  await click("Confirm free trial");
  await click("Message tutor");
  await page.fill("[name=text]", "Salam");
  await page.click("button[aria-label=Send]");
  await page.waitForSelector(".mine");
  for (const p of ["classes", "progress", "settings"]) await visit(p);
  async function role(name) {
    await page.click(".logout");
    await page.click('a[href="/login"]');
    await click(name);
    await page.waitForURL("**/dashboard");
    await check(name);
  }
  await role("Tutor");
  await click("Messages");
  await page.locator(".bubble").filter({ hasText: "Salam" }).first().waitFor();
  await check("messages");
  for (const p of ["schedule", "students"]) await visit(p);
  await role("Parent");
  await visit("classes");
  await click("Reschedule");
  await page.locator(".booking .choice").first().click();
  await click("Confirm new time");
  await page.getByText("Lesson updated.").waitFor();
  await click("Cancel");
  await click("Yes, cancel trial");
  await page.getByText("cancelled", { exact: true }).first().waitFor();
  await check("reschedule and cancel");
  await role("Admin");
  await visit("users");
  await click("Check course fit with AI");
  await page
    .getByText(/Noor suggests/)
    .first()
    .waitFor();
  await visit("automation");
  await page.click(".chatbtn");
  await click("Trial fees");
  await page.waitForSelector(".bubble small");
  await check("assistant");
  await page.click(".chatbtn");
  await page.click(".logout");
  await page.setViewportSize({ width: 320, height: 700 });
  for (const p of ["", "courses", "tutors"]) await visit(p);
  await page.setViewportSize({ width: 390, height: 844 });
  await visit("teach");
  const sample = {
    name: "Test Applicant",
    email: "screening@example.test",
    phone: "+12025550109",
    password: "validPass123",
    qualification: "Example course for testing",
    years: "4",
    rate: "900",
    bio: "I teach Quran recitation, Tajweed and Arabic letters with guided lessons and patient correction.",
  };
  for (const [name, value] of Object.entries(sample))
    await page.fill('form [name="' + name + '"]', value);
  await click("Tajweed");
  await click("Urdu");
  await click("Submit application");
  await page.waitForURL("**/dashboard");
  await page.locator(".report").first().waitFor();
  await check("pending application");
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("TEST ONLY - no credentials");
  await page.setInputFiles("input[type=file]", {
    name: "test.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await pdf.save()),
  });
  await click("Upload certificate");
  await page.getByText("Download my certificate").waitFor();
  await visit("schedule");
  await click("Mon");
  await page.locator(".choice").filter({ hasText: "10:00 AM" }).first().click();
  await click("Save times");
  await page.getByText("Availability saved.").waitFor();
  await visit("dashboard");
  await page.getByText("Auto-screened", { exact: true }).waitFor();
  await capture("screening-mobile", ".screening");
  await page.setViewportSize({ width: 1366, height: 900 });
  await check("screening desktop");
  await page.screenshot({ path: screenshots + "/phase3-desktop.png" });
  await role("Admin");
  await visit("users");
  const review = page.locator("article").filter({ hasText: "Test Applicant" });
  await review.scrollIntoViewIfNeeded();
  await review.getByText("Download certificate").click();
  await review.getByRole("checkbox").check();
  await review.screenshot({ path: screenshots + "/phase3-review.png" });
  await review.getByText("Verify for children and adults").click();
  await review.locator(".report h3").first().getByText("Verified").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await check("admin mobile");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: screenshots + "/phase3-mobile.png" });
  await visit("inbox");
  await page.getByText("No feedback to review yet.").waitFor();
  await visit("support");
  await page.fill("[name=message]", "Offline request for browser testing");
  await click("Send request");
  await page.getByText(/Your request is in/).waitFor();
  await visit("feedback");
  await page.click('[aria-label="4 out of 5"]');
  await page.fill("[name=comment]", "Browser test for approval workflow");
  await page.check("[name=consent]");
  await click("Submit feedback");
  await page.getByText(/Review status/).waitFor();
  await visit("inbox");
  await click("Mark resolved");
  await click("Approve");
  await page.getByText("Reopen").waitFor();
  await page.getByText(/4 .*approved/).waitFor();
  await visit("settings");
  await page.selectOption("[name=theme]", "cedar");
  await page.selectOption("[name=motion]", "reduce");
  await page.uncheck("[name=pen]");
  await click("Save appearance");
  await page.reload();
  await page
    .locator("html[data-theme=cedar][data-motion=reduce]")
    .waitFor({ state: "attached" });
  assert.equal(await page.isChecked("[name=pen]"), false);
  await page.selectOption("[name=theme]", "emerald");
  await click("Save appearance");
  await visit("help");
  for (const name of ["Parents", "Teachers", "Admins"]) {
    await click(name);
    const v = page.locator('video[aria-label="' + name + ' guide"]');
    await v.evaluate(async (video) => {
      video.muted = true;
      await video.play();
    });
    await page.waitForFunction(() => {
      const v = document.querySelector("video");
      return (
        v.currentTime > 0.2 &&
        v.videoWidth > 0 &&
        v.textTracks[0]?.cues?.length >= 5
      );
    });
    await v.evaluate((video) => video.pause());
  }
  await click("Parents");
  await page.waitForSelector('video[aria-label="Parents guide"]');
  await page.locator("video").evaluate(async (v) => {
    v.muted = true;
    await v.play();
    v.currentTime = 2.4;
  });
  await page.waitForFunction(() => {
    const v = document.querySelector("video");
    return (
      !v.seeking && v.readyState >= 3 && v.textTracks[0].activeCues?.length > 0
    );
  });
  await page.locator("video").evaluate((v) => v.pause());
  await page.waitForTimeout(650);
  await page.screenshot({ path: screenshots + "/phase4-mobile.png" });
  await page.setViewportSize({ width: 1366, height: 900 });
  await check("desktop help");
  await page.screenshot({ path: screenshots + "/phase4-desktop.png" });
  await visit("support");
  await page.screenshot({ path: screenshots + "/phase4-support.png" });
  await page.route(
    "**/api/me",
    (route) => route.abort("internetdisconnected"),
    { times: 1 },
  );
  await page.goto("/tutors");
  await page
    .getByText(/Connection lost/)
    .first()
    .waitFor();
  await page.route(
    "**/api/me",
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.continue();
    },
    { times: 1 },
  );
  await click("Reload");
  await page.locator(".teacher").first().waitFor();
  await check("network recovery");
  await page.route("**/portraits/*.webp", (route) => route.abort());
  await page.reload();
  await page.locator('[aria-label$="profile initials"]').first().waitFor();
  await check("portrait fallback");
  console.log("Browser checks passed");
} finally {
  await browser?.close();
  server.close();
  await close();
}
