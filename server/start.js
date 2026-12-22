import "dotenv/config";
import { deliverMail } from "./mail.js";
import express from "express";
import app from "./app.js";
import { setup, demo } from "./data.js";
import { tick } from "./jobs.js";
import { vector } from "./intelligence.js";
import { resolve } from "node:path";
if (process.env.NODE_ENV === "production" && (demo || !process.env.MONGODB_URI))
  throw Error("Production needs MONGODB_URI and DEMO_MODE=false");
await setup().catch((e) => {
  console.error(
    "Cannot initialise MongoDB. Check the service, database permissions and URI.",
    e.name,
    e.message.includes("demo accounts") ? "Use a separate live database." : "",
  );
  process.exit(1);
});
await vector("Quran teacher").catch(() =>
  console.warn("Local model unavailable. Search is limited."),
);
if (process.argv.includes("--dev")) {
  const vite = await (
    await import("vite")
  ).createServer({
    server: {
      middlewareMode: true,
      fs: {
        deny: [
          ".env",
          ".env.*",
          "**/.git/**",
          "**/server/**",
          "**/tempdb/**",
          "**/.local-demo/**",
        ],
      },
    },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static("dist"));
  app.get("/{*path}", (req, res) => res.sendFile(resolve("dist/index.html")));
}
async function mailWorker() {
  try {
    await deliverMail();
  } catch {
    console.error("Email queue unavailable");
  } finally {
    setTimeout(mailWorker, 5000).unref();
  }
}
mailWorker();
async function work() {
  try {
    await tick();
  } catch (e) {
    console.error("Queue unavailable", e.name);
  } finally {
    setTimeout(work, 30000).unref();
  }
}
work();
const port = Number(process.env.PORT || 3000);
app.listen(port, demo ? "127.0.0.1" : process.env.HOST || "127.0.0.1", () =>
  console.log(
    "Sabaq at http://localhost:" + port + (demo ? " · local demo" : ""),
  ),
);
