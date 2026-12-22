import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";

import {
  assertJwtSecret,
  signAccessToken,
  verifyAccessToken,
} from "../src/utils/jwt.js";

const TEST_SECRET = randomBytes(48).toString("hex");
const USER_ID = "507f1f77bcf86cd799439011";

process.env.JWT_SECRET = TEST_SECRET;

function createToken(overrides = {}, options = {}, secret = TEST_SECRET) {
  const now = Math.floor(Date.now() / 1000);

  const claims = Object.fromEntries(
    Object.entries({
      user: { id: USER_ID },
      iss: "splitzy-api",
      aud: "splitzy-client",
      iat: now,
      exp: now + 3600,
      ...overrides,
    }).filter(([, value]) => value !== undefined)
  );

  return jwt.sign(claims, secret, {
    algorithm: "HS256",
    ...options,
  });
}

test("JWT 01 - Accepts valid access token", () => {
  const token = signAccessToken(USER_ID);

  assert.deepEqual(verifyAccessToken(token), {
    id: USER_ID,
  });
});

test("JWT 02 - Rejects invalid user ID", () => {
  assert.throws(() =>
    verifyAccessToken(
      createToken({ user: { id: "invalid-id" } })
    )
  );
});

test("JWT 03 - Rejects incorrect issuer", () => {
  assert.throws(() =>
    verifyAccessToken(
      createToken({ iss: "another-api" })
    )
  );
});

test("JWT 04 - Rejects incorrect audience", () => {
  assert.throws(() =>
    verifyAccessToken(
      createToken({ aud: "another-client" })
    )
  );
});

test("JWT 05 - Rejects expired token", () => {
  const now = Math.floor(Date.now() / 1000);

  const token = createToken({
    iat: now - 3601,
    exp: now - 1,
  });

  assert.throws(() => verifyAccessToken(token));
});

test("JWT 06 - Rejects future issue date", () => {
  const now = Math.floor(Date.now() / 1000);

  const token = createToken({
    iat: now + 600,
    exp: now + 4200,
  });

  assert.throws(() => verifyAccessToken(token));
});

test("JWT 07 - Rejects token without expiration", () => {
  const token = createToken({ exp: undefined });

  assert.throws(() => verifyAccessToken(token));
});

test("JWT 08 - Rejects token without issue date", () => {
  const token = createToken(
    { iat: undefined },
    { noTimestamp: true }
  );

  assert.throws(() => verifyAccessToken(token));
});

test("JWT 09 - Rejects excessive token lifetime", () => {
  const now = Math.floor(Date.now() / 1000);

  const token = createToken({
    iat: now,
    exp: now + 86400,
  });

  assert.throws(() => verifyAccessToken(token));
});

test("JWT 10 - Rejects tampered signature", () => {
  const parts = signAccessToken(USER_ID).split(".");

  parts[2] =
    (parts[2][0] === "A" ? "B" : "A") +
    parts[2].slice(1);

  assert.throws(() =>
    verifyAccessToken(parts.join("."))
  );
});

test("JWT 11 - Rejects different signing secret", () => {
  const token = createToken(
    {},
    {},
    randomBytes(48).toString("hex")
  );

  assert.throws(() => verifyAccessToken(token));
});

test("JWT 12 - Rejects unsupported algorithm", () => {
  const token = createToken(
    {},
    { algorithm: "HS384" }
  );

  assert.throws(() => verifyAccessToken(token));
});

test("JWT 13 - Rejects malformed token", () => {
  assert.throws(() =>
    verifyAccessToken("invalid.jwt.token")
  );
});

test("JWT 14 - Rejects oversized token", () => {
  assert.throws(() =>
    verifyAccessToken("a".repeat(4097))
  );
});

test("JWT 15 - Rejects weak or missing secret", () => {
  try {
    process.env.JWT_SECRET = "weak-secret";

    assert.throws(() => assertJwtSecret());

    delete process.env.JWT_SECRET;

    assert.throws(() => assertJwtSecret());
  } finally {
    process.env.JWT_SECRET = TEST_SECRET;
  }
});
