import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
export async function fixture({ live = false } = {}) {
  process.env.DEMO_MODE = live ? "false" : "true";
  for (const key of [
    "N8N_URL",
    "N8N_SECRET",
    "CHATWOOT_URL",
    "CHATWOOT_TOKEN",
    "ADMIN_EMAIL",
    "ADMIN_PASSWORD",
    "SMTP_HOST",
    "SMTP_USER",
    "SMTP_PASS",
    "MAIL_FROM",
    "APP_URL",
    "COOKIE_SECURE",
  ])
    delete process.env[key];
  process.env.NODE_ENV = "test";
  delete process.env.OLLAMA_URL;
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
  process.env.MONGODB_URI = db.getUri();
  const { setup } = await import("../server/data.js");
  await setup();
  return async () => {
    await mongoose.disconnect();
    await db.stop();
  };
}
