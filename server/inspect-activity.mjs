import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "./src/db/index.js";
import { Activity } from "./src/models/activityModel.js";

dotenv.config();

try {
  await connectDB();

  const activities = await Activity.find()
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  console.log("\nTotal activity records:", activities.length);

  console.table(
    activities.map((activity) => ({
      action: activity.actionType,
      category: activity.category,
      title: activity.entityTitle,
      group: activity.groupName,
      amount:
        activity.amountPaise === null
          ? "-"
          : activity.amountPaise / 100,
      audience: activity.audience.length,
    }))
  );

  console.log("\nFull activity records:");

  console.log(
    JSON.stringify(activities, null, 2)
  );

} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
