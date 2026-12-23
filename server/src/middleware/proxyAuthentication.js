import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

export function createProxyAuthentication(
  env = process.env
) {
  const secret = env.SPLITZY_PROXY_SECRET;

  if (
    !secret &&
    env.NODE_ENV !== "production"
  ) {
    return (req, res, next) => next();
  }

  if (!/^[a-f0-9]{64}$/i.test(secret || "")) {
    throw new Error("Invalid proxy configuration");
  }

  const expected = Buffer.from(secret, "hex");

  return function proxyAuthentication(req, res, next) {
    const supplied = req.get("X-Splitzy-Proxy-Secret");

    if (
      typeof supplied !== "string" ||
      !/^[a-f0-9]{64}$/i.test(supplied) ||
      !timingSafeEqual(
        Buffer.from(supplied, "hex"),
        expected
      )
    ) {
      return res.status(403).json({
        message: "Direct API access is not allowed",
      });
    }

    const clientIp = req.get("X-Splitzy-Client-IP");

    if (!clientIp || !isIP(clientIp)) {
      return res.status(400).json({
        message: "Invalid client address",
      });
    }

    req.splitzyClientIp = clientIp;

    next();
  };
}
