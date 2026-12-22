import { verifyAccessToken } from "../utils/jwt.js";
import { findActiveSession } from "../utils/authSession.js";

import {
  SESSION_COOKIE,
  clearSessionCookie,
} from "../utils/sessionCookie.js";

const authMiddleware = async (req, res, next) => {
  const cookieToken = req.cookies?.[SESSION_COOKIE];

  const authorization = req.headers.authorization;

  const bearerToken = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : req.header("x-auth-token");

  const token = cookieToken || bearerToken;

  if (!token) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  let user;

  try {
    user = verifyAccessToken(token);

  } catch {
    if (cookieToken) {
      clearSessionCookie(res);
    }

    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }

  try {
    const session = await findActiveSession(
      token,
      user.id
    );

    if (!session) {
      if (cookieToken) {
        clearSessionCookie(res);
      }

      return res.status(401).json({
        message: "Session expired or revoked",
      });
    }

    req.user = user;
    req.authSessionId = session._id;

  } catch {
    return res.status(503).json({
      message: "Unable to verify session. Please try again.",
    });
  }

  next();
};

export default authMiddleware;
