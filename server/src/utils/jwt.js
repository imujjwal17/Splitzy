import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

const ISSUER = "splitzy-api";
const AUDIENCE = "splitzy-client";
const TOKEN_LIFETIME = 3600;

export function assertJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (
    !secret ||
    Buffer.byteLength(secret, "utf8") < 32
  ) {
    throw new Error(
      "JWT_SECRET must contain at least 32 bytes"
    );
  }

  return secret;
}

export function signAccessToken(userId) {
  return jwt.sign(
    {
      user: {
        id: String(userId),
      },
    },
    assertJwtSecret(),
    {
      algorithm: "HS256",
      issuer: ISSUER,
      audience: AUDIENCE,
      expiresIn: TOKEN_LIFETIME,
      jwtid: randomUUID(),
    }
  );
}

export function verifyAccessToken(token) {
  if (
    typeof token !== "string" ||
    token.length > 4096
  ) {
    throw new Error("Invalid token");
  }

  const decoded = jwt.verify(
    token,
    assertJwtSecret(),
    {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
      maxAge: "1h",
    }
  );

  const now = Math.floor(Date.now() / 1000);

  if (
    !decoded ||
    typeof decoded !== "object" ||
    typeof decoded.user?.id !== "string" ||
    !/^[a-f0-9]{24}$/i.test(decoded.user.id) ||
    !Number.isSafeInteger(decoded.iat) ||
    !Number.isSafeInteger(decoded.exp) ||
    decoded.iat > now ||
    decoded.exp <= decoded.iat ||
    decoded.exp - decoded.iat > TOKEN_LIFETIME
  ) {
    throw new Error("Invalid token claims");
  }

  return {
    id: decoded.user.id,
  };
}

