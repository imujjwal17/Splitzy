import mongoose from "mongoose";
import { Group } from "../models/groupModel.js";

export class FinancialError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "FinancialError";
    this.status = status;
  }
}

export async function withFinancialTransaction({
  groupId,
  userId,
  operation,
}) {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(
      async () => {
        const group = await Group.findOneAndUpdate(
          {
            _id: groupId,
            members: userId,
          },
          {
            $inc: { financialVersion: 1 },
          },
          {
            returnDocument: "after",
            session,
            timestamps: false,
          }
        ).select("_id members name");

        if (!group) {
          throw new FinancialError(
            404,
            "Group not found or access denied"
          );
        }

        result = await operation({
          session,
          group,
        });
      },
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
        readPreference: "primary",
      }
    );

    return result;
  } finally {
    await session.endSession();
  }
}
