import { createHash } from "node:crypto";

import { AuthSession } from "../models/authSessionModel.js";
import { signAccessToken } from "./jwt.js";

export function hashToken(token) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export async function createSession(userId) {
  const token = signAccessToken(userId);

  await AuthSession.create({
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(
      Date.now() + 60 * 60 * 1000
    ),
  });

  return token;
}

export async function findActiveSession(token, userId) {
  return AuthSession.findOne({
    tokenHash: hashToken(token),
    userId,
    expiresAt: { $gt: new Date() },
  })
    .select("_id")
    .lean();
}

export async function revokeSession(sessionId, userId) {
  await AuthSession.deleteOne({
    _id: sessionId,
    userId,
  });
}
