import "dotenv/config";
import mongoose from "mongoose";
import { User, teachers, demo } from "./data.js";

try {
  if (demo || !process.env.MONGODB_URI)
    throw Error("Live configuration required");
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 6000,
    autoCreate: false,
    autoIndex: false,
  });
  await User.createIndexes();
  let inserted = 0;
  for (const teacher of teachers.slice(0, 4)) {
    const email =
      "demo-" + teacher.name.toLowerCase().replace(" ", "-") + "@sabaq.invalid";
    const result = await User.updateOne(
      { email, demoProfile: true },
      {
        $setOnInsert: {
          ...teacher,
          email,
          demoProfile: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { upsert: true, timestamps: false },
    );
    inserted += result.upsertedCount;
  }
  console.log("Added", inserted, "demo profiles.");
} catch {
  console.error(
    "Seed incomplete. Check live mode, MongoDB connectivity and reserved email conflicts.",
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
