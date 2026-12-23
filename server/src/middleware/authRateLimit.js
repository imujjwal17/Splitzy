import {
  rateLimit,
  ipKeyGenerator,
} from "express-rate-limit";

function visitorKey(req) {
  return ipKeyGenerator(
    req.splitzyClientIp || req.ip
  );
}

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,

  keyGenerator: visitorKey,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    message: "Too many login requests. Please try again in 15 minutes.",
  },
});

export const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,

  keyGenerator: visitorKey,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    message: "Too many registration requests. Please try again later.",
  },
});
