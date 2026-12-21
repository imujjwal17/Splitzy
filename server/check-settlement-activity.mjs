import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "./src/db/index.js";
import { Settlement } from "./src/models/settlementModel.js";
import { Activity } from "./src/models/activityModel.js";

dotenv.config();

try {
  await connectDB();

  const settlements = await Settlement.find({
    groupId: "6b26b6e7e3abe6539e8f1fcf"
  })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  console.log("\nRecent settlements:");

  console.table(
    settlements.map((s) => ({
      id: String(s._id),
      amount: s.amountPaise / 100,
      note: s.note,
      status: s.status,
      createdAt: s.createdAt.toISOString(),
    }))
  );

  const activities = await Activity.find({
    category: "payments"
  }).lean();

  console.log("\nPayment activities:", activities.length);

  console.log(JSON.stringify(activities, null, 2));

} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
