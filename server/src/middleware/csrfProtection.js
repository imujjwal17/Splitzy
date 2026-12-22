import {
  SESSION_COOKIE,
  wantsCookieSession,
} from "../utils/sessionCookie.js";

export default function csrfProtection(req, res, next) {
  if (
    ["GET", "HEAD", "OPTIONS"].includes(req.method)
  ) {
    return next();
  }

  const expectedOrigin = new URL(
    process.env.CLIENT_URL ||
    "http://localhost:3000"
  ).origin;

  const origin = req.get("Origin");

  const requiresOrigin =
    Boolean(req.cookies?.[SESSION_COOKIE]) ||
    wantsCookieSession(req) ||
    origin !== undefined;

  if (
    requiresOrigin &&
    origin !== expectedOrigin
  ) {
    return res.status(403).json({
      message: "Request origin not allowed",
    });
  }

  next();
}
