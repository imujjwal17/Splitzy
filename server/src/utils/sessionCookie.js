export const SESSION_COOKIE = "splitzy_session";

const ONE_HOUR = 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api",
  };
}

export function wantsCookieSession(req) {
  return req.get("X-Splitzy-Session") === "cookie";
}

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, {
    ...cookieOptions(),
    maxAge: ONE_HOUR,
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(
    SESSION_COOKIE,
    cookieOptions()
  );
}
