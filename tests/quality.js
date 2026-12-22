import assert from "node:assert/strict";
import { chromium } from "playwright";
import axe from "axe-core";
import { fixture } from "./db.js";
import express from "express";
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
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript({ content: axe.source });
  const audit = async (label) => {
    const issues = await page.evaluate(async () =>
      (
        await window.axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          },
        })
      ).violations.map((v) => [
        v.id,
        v.nodes
          .slice(0, 3)
          .map((n) => [n.target, n.failureSummary?.slice(-225)]),
      ]),
    );
    console.log(label, JSON.stringify(issues));
    if (issues.length) errors.push(label);
  };
  async function visit(path, ready) {
    await page.goto(path);
    await page.locator(ready).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
  }
  await visit("/", ".cast");
  await page.keyboard.press("Tab");
  assert.ok(await page.locator(".skipLink:focus").count());
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "content");
  await page.locator(".hamburger").focus();
  await page.keyboard.press("Enter");
  await page.waitForSelector("nav.open a:focus");
  await page.keyboard.press("Escape");
  await page.waitForSelector(".hamburger:focus");
  await page.locator(".chatbtn").press("Enter");
  await page.waitForSelector(".noor input:focus");
  await page.keyboard.press("Escape");
  await page.waitForSelector(".chatbtn:focus");
  for (const [path, ready] of [
    ["/", ".cast"],
    ["/tutors", ".grid .teacher"],
    ["/match", ".option"],
    ["/help", "video"],
    ["/support", "form"],
    ["/feedback", ".community"],
    ["/teach", "form"],
    ["/login", "form"],
    ["/courses/nazra", ".syllabus"],
    ["/missing", ".lost"],
  ]) {
    await visit(path, ready);
    for (const width of [390, 768, 925, 1024, 1366]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (overflow > 1) errors.push(path + " overflow at " + width);
      if (path === "/" && [390, 1366].includes(width)) {
        await page.evaluate(() => document.querySelector(".art img").decode());
        await page.screenshot({
          path:
            screenshots + "/final-" + (width === 390 ? "mobile" : "desktop") + ".png",
        });
      }
      if (width === 390 || (width === 1366 && ["/", "/tutors"].includes(path)))
        await audit(path + " " + width);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await visit("/tutors", ".grid .teacher");
  await page.locator(".mobileFilters").press("Enter");
  await page.waitForSelector("dialog[open]");
  await page.keyboard.press("Escape");
  await page.waitForSelector(".mobileFilters:focus");
  await visit("/design", ".swatch");
  for (const theme of ["Indigo", "Cedar", "Emerald"]) {
    await page.getByText(theme, { exact: true }).click();
    await audit("theme " + theme);
  }
  let attempts = 0;
  await page.route("**/api/tutors?*", (route) =>
    ++attempts === 1 ? route.abort() : route.continue(),
  );
  await visit("/tutors", "[role=alert]");
  await page.getByText("Retry", { exact: true }).click();
  await page.waitForSelector(".grid .teacher");
  await page.unroute("**/api/tutors?*");
  let submissions = 0;
  await page.route("**/api/support", async (route) => {
    submissions++;
    await new Promise((r) => setTimeout(r, 550));
    await route.continue();
  });
  await visit("/support", "form");
  await page.fill("[name=email]", "qa@example.test");
  await page.fill("[name=message]", "Test double submission");
  await page.locator("form").evaluate((f) => {
    f.requestSubmit();
    f.requestSubmit();
  });
  await page.getByText("Your request is in the support inbox.").waitFor();
  assert.equal(submissions, 1);
  for (const [role, path, selector] of [
    ["student", "/dashboard", ".metrics"],
    ["student", "/settings", "form"],
    ["tutor", "/schedule", ".choice"],
    ["admin", "/users", ".screening"],
    ["admin", "/inbox", ".work article"],
  ]) {
    const r = await page.request.post("/api/demo", { data: { role } });
    assert.ok(r.ok());
    await visit(path, selector);
    await audit(role + " " + path);
  }
  assert.deepEqual(errors, []);
  console.log("Quality checks passed");
} finally {
  await browser?.close();
  server.close();
  await close();
}
