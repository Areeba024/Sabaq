import { chromium } from "playwright";
import { fixture } from "./db.js";
import express from "express";
import assert from "node:assert/strict";
import { resolve } from "node:path";
const close = await fixture();
const { default: app } = await import("../server/app.js");
app.use(express.static("dist"));
app.get("/{*path}", (req, res) => res.sendFile(resolve("dist/index.html")));
const server = app.listen(0, "127.0.0.1");
let browser;
try {
  browser = await chromium.launch();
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
    console.log("OK", label);
  }
  const click = (name) => page.getByText(name, { exact: true }).first().click();
  async function visit(path) {
    await page.goto("/" + path);
    await check(path);
  }
  await page.goto("/");
  await page.waitForSelector(".intro", { state: "hidden" });
  await check("desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await check("mobile");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const p of ["courses", "tutors", "match", "teach", "design", "login"])
    await visit(p);
  await click("Parent");
  await page.waitForURL("**/dashboard");
  await check("dashboard");
  await visit("tutors");
  await click("Aisha Rahman");
  await check("profile");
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
  console.log("Browser checks passed");
} finally {
  await browser?.close();
  server.close();
  await close();
}
