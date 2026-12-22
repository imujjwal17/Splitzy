import dotenv from "dotenv";
import mongoose from "mongoose";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import connectDB from "./src/db/index.js";
import { User } from "./src/models/userModel.js";
import { Group } from "./src/models/groupModel.js";
import { Friendship } from "./src/models/friendshipModel.js";
import { Expense } from "./src/models/expenseModel.js";

dotenv.config();

let session;
let testUserId;

const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
const password = randomUUID();

function pass(message) {
  console.log(`PASS: ${message}`);
}

try {
  await connectDB();

  console.log("Mongoose version:", mongoose.version);

  session = await mongoose.startSession();
  session.startTransaction();

  const [userA, userB] = await User.create(
    [
      {
        username: `migrationa${suffix}`,
        fullname: "Migration Test A",
        email: `migrationa${suffix}@example.com`,
        password,
        avatar: "https://example.com/avatar.png",
      },
      {
        username: `migrationb${suffix}`,
        fullname: "Migration Test B",
        email: `migrationb${suffix}@example.com`,
        password,
        avatar: "https://example.com/avatar.png",
      },
    ],
    { session, ordered: true }
  );

  testUserId = userA._id;

  assert.notEqual(userA.password, password);
  assert.equal(
    await userA.isPasswordCorrect(password),
    true
  );

  assert.equal(
    await userA.isPasswordCorrect("wrong-password"),
    false
  );

  pass("Password hashing and comparison");

  const originalHash = userA.password;

  userA.fullname = "Updated Migration User";

  await userA.save({ session });

  assert.equal(userA.password, originalHash);

  pass("Password is not hashed again on profile update");

  const publicUser = await User.findById(userA._id)
    .session(session)
    .lean();

  assert.equal(publicUser.password, undefined);

  pass("Password excluded from normal queries");

  const [group] = await Group.create(
    [
      {
        name: "Migration Test Group",
        category: "friends",
        createdBy: userA._id,
        members: [userB._id],
      },
    ],
    { session, ordered: true }
  );

  assert.equal(group.members.length, 2);

  assert.ok(
    group.members.some(
      (id) => String(id) === String(userA._id)
    )
  );

  pass("Group creator automatically included");

  const [friendship] = await Friendship.create(
    [
      {
        requester: userA._id,
        recipient: userB._id,
        status: "accepted",
      },
    ],
    { session, ordered: true }
  );

  assert.equal(
    friendship.pairKey,
    [String(userA._id), String(userB._id)]
      .sort()
      .join(":")
  );

  pass("Friendship pair key generated correctly");

  await assert.rejects(
    new Friendship({
      requester: userA._id,
      recipient: userA._id,
    }).validate()
  );

  pass("Self-friendship rejected");

  const [expense] = await Expense.create(
    [
      {
        title: "Migration Test Expense",
        amountPaise: 10000,
        paidBy: userA._id,
        createdBy: userA._id,
        groupId: group._id,
        splitType: "equal",
        splits: [
          {
            userId: userA._id,
            amountPaise: 5000,
          },
          {
            userId: userB._id,
            amountPaise: 5000,
          },
        ],
      },
    ],
    { session, ordered: true }
  );

  assert.equal(expense.amountPaise, 10000);

  pass("Expense created successfully");

  await assert.rejects(
    new Expense({
      title: "Invalid Expense",
      amountPaise: 10000,
      paidBy: userA._id,
      createdBy: userA._id,
      groupId: group._id,
      splitType: "exact",
      splits: [
        {
          userId: userA._id,
          amountPaise: 1000,
        },
      ],
    }).validate()
  );

  pass("Invalid expense shares rejected");

  await session.abortTransaction();

  const remainingUser = await User.findById(testUserId);

  assert.equal(remainingUser, null);

  pass("Transaction rolled back successfully");

  console.log("");
  console.log("ALL MIGRATION INTEGRATION TESTS PASSED");

} catch (error) {
  console.error("FAIL:", error.message);
  process.exitCode = 1;
} finally {
  if (session) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    await session.endSession();
  }

  await mongoose.disconnect();
}

