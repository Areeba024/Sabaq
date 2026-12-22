import { chromium } from "playwright";
import { SMTPServer } from "smtp-server";
import { fixture } from "./db.js";
import express from "express";
import { resolve } from "node:path";
import { once } from "node:events";
import assert from "node:assert/strict";

const stop = await fixture({ live: true });
const links = {};
const smtp = new SMTPServer({
  disabledCommands: ["AUTH", "STARTTLS"],
  authOptional: true,
  disableReverseLookup: true,
  onData(stream, session, done) {
    let data = "";
    stream.on("data", (chunk) => (data += chunk));
    stream.on("end", () => {
      const link = data
        .replace(/=\r?\n/g, "")
        .match(/http:\/\/127\.0\.0\.1:\d+\/(verify|reset)#[a-f0-9]{64}/);
      if (link) links[link[1]] = link[0];
      done();
    });
  },
});
let browser,
  server,
  stage = "startup";
try {
  await new Promise((resolve) => smtp.listen(0, "127.0.0.1", resolve));
  const { default: app } = await import("../server/app.js");
  const { deliverMail } = await import("../server/mail.js");
  app.use(express.static("dist"));
  app.get("/{*path}", (_, res) => res.sendFile(resolve("dist/index.html")));
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port,
    baseURL = "http://127.0.0.1:" + port;
  Object.assign(process.env, {
    SMTP_HOST: "127.0.0.1",
    SMTP_PORT: String(smtp.server.address().port),
    MAIL_FROM: "notify@example.test",
    APP_URL: baseURL,
  });
  browser = await chromium.launch({ executablePath: process.env.TEST_CHROME });
  const page = await browser.newPage({ baseURL, reducedMotion: "reduce" });
  page.setDefaultTimeout(15000);
  const fill = (name, value) => page.fill("input[name=" + name + "]", value);
  const submit = () => page.click("form button.btn");
  const email = "browser@example.test";
  stage = "register";
  await page.goto("/login?signup");
  await fill("name", "Browser Parent");
  await fill("email", email);
  await fill("password", "ExamplePass123");
  await submit();
  await page.waitForURL("**/dashboard");
  stage = "verification";
  await deliverMail();
  assert.ok(links.verify);
  await page.goto(links.verify);
  await submit();
  await page.getByText("Email verified.", { exact: true }).waitFor();
  assert.ok(!page.url().includes("#"));
  console.log("PASS registration and mailbox verification");
  stage = "learner";
  await page.goto("/dashboard");
  await page.getByLabel("Learner name").fill("Learner One");
  await page.getByText("Add learner", { exact: true }).click();
  await page
    .getByText(/Learner One \/ Child/)
    .first()
    .waitFor();
  stage = "restart";
  await new Promise((resolve) => server.close(resolve));
  server = app.listen(port, "127.0.0.1");
  await once(server, "listening");
  await page.reload();
  await page
    .getByText(/Learner One \/ Child/)
    .first()
    .waitFor();
  console.log("PASS learner and session after HTTP listener restart");
  stage = "forgot";
  await page.click(".logout");
  await page.waitForURL(baseURL + "/");
  await page.goto("/forgot");
  await fill("email", email);
  await submit();
  await page.getByText(/If a matching account exists/).waitFor();
  await deliverMail();
  assert.ok(links.reset);
  stage = "reset";
  await page.goto(links.reset);
  await fill("next", "SecondExample123");
  await fill("confirm", "SecondExample123");
  await submit();
  await page.getByText(/Password changed. Sign in again/).waitFor();
  stage = "login";
  await page.goto("/login");
  await fill("email", email);
  await fill("password", "SecondExample123");
  await submit();
  await page.waitForURL("**/dashboard");
  console.log("PASS recovery link and login");
  stage = "timeout";
  page.setDefaultTimeout(30000);
  await page.route(
    "**/api/me",
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 21000));
      await route.abort().catch(() => {});
    },
    { times: 1 },
  );
  await page.goto("/dashboard");
  await page
    .getByText(/Connection lost/)
    .first()
    .waitFor();
  await page.getByText("Reload", { exact: true }).click();
  await page.getByLabel("Learner name").waitFor();
  console.log("PASS 20 second API timeout and recovery");
} catch (e) {
  console.error("FAIL", stage, e.name);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.close();
  smtp.close();
  await stop();
}
