import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
export async function fixture() {
  process.env.DEMO_MODE = "true";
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
