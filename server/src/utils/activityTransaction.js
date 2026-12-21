import mongoose from "mongoose";

export async function withActivityTransaction(operation) {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(
      async () => {
        result = await operation(session);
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
