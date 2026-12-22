import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { fixture } from "./db.js";

test("readiness and isolated sessions recover after disconnection, missing model can retry", async () => {
  const stop = await fixture();
  try {
    const { default: app } = await import("../server/app.js");
    const { env } = await import("@huggingface/transformers");
    const { vector } = await import("../server/intelligence.js");
    const path = env.localModelPath;
    env.localModelPath = path + "missing/";
    await assert.rejects(vector("sample"), { status: 503 });
    env.localModelPath = path;
    const v = await vector("sample");
    assert.equal(v.length, 384);
    assert.ok(Math.abs(v.reduce((s, x) => s + x * x, 0) - 1) < 0.001);
    const agent = request.agent(app);
    await agent.post("/api/demo").send({ role: "student" }).expect(200);
    await agent.get("/health/ready").expect(200);
    await mongoose.disconnect();
    await agent.get("/health/ready").expect(503);
    await agent.get("/api/me").expect(503);
    await mongoose.connect(process.env.MONGODB_URI);
    await agent.get("/health/ready").expect(200);
    await agent.get("/api/lessons").expect(200);
  } finally {
    await stop();
  }
});
