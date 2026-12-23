import { isIP } from "node:net";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedRoutes = new Set([
  "auth",
  "friends",
  "groups",
  "expenses",
  "balances",
  "settlements",
  "activity",
]);

const requestHeaders = [
  "content-type",
  "accept",
  "cookie",
  "origin",
  "idempotency-key",
  "x-idempotency-key",
];

const responseHeaders = [
  "content-type",
  "retry-after",
  "ratelimit",
  "ratelimit-policy",
  "x-content-type-options",
  "x-frame-options",
  "referrer-policy",
  "content-security-policy",
  "strict-transport-security",
  "cross-origin-opener-policy",
  "cross-origin-resource-policy",
  "origin-agent-cluster",
  "x-dns-prefetch-control",
  "x-download-options",
  "x-permitted-cross-domain-policies",
  "x-xss-protection",
];

const MAX_BODY_SIZE = 100 * 1024;

function errorResponse(message: string, status: number) {
  return Response.json(
    { message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

function getBackendConfig() {
  const hosted = process.env.VERCEL === "1";

  const backend = new URL(
    process.env.SPLITZY_API_ORIGIN ||
      "http://127.0.0.1:8001"
  );

  const secret =
    process.env.SPLITZY_PROXY_SECRET || "";

  if (
    backend.username ||
    backend.password ||
    backend.pathname !== "/" ||
    backend.search ||
    backend.hash
  ) {
    throw new Error("Invalid backend configuration");
  }

  if (hosted) {
    if (
      backend.protocol !== "https:" ||
      !/^[a-f0-9]{64}$/i.test(secret)
    ) {
      throw new Error("Invalid production proxy configuration");
    }
  } else {
    if (
      backend.protocol !== "http:" ||
      !["127.0.0.1", "localhost"].includes(backend.hostname)
    ) {
      throw new Error("Invalid local backend configuration");
    }

    if (secret && !/^[a-f0-9]{64}$/i.test(secret)) {
      throw new Error("Invalid proxy secret configuration");
    }
  }

  return { backend, secret, hosted };
}

async function proxy(
  request: Request,
  context: {
    params: Promise<{ path: string[] }>;
  }
) {
  try {
    const { path } = await context.params;

    if (
      !path.length ||
      !allowedRoutes.has(path[0]) ||
      path.some(
        (segment) =>
          segment === "." ||
          segment === ".." ||
          segment.includes("/") ||
          segment.includes("\\")
      )
    ) {
      return errorResponse("API route not found", 404);
    }

    const { backend, secret, hosted } =
      getBackendConfig();

    const clientIp = hosted
      ? request.headers.get("x-forwarded-for")
      : "127.0.0.1";

    if (!clientIp || !isIP(clientIp)) {
      return errorResponse(
        "Unable to verify client address",
        400
      );
    }

    const target =
      backend.origin +
      "/api/" +
      path.map(encodeURIComponent).join("/") +
      new URL(request.url).search;

    const headers = new Headers();

    for (const name of requestHeaders) {
      const value = request.headers.get(name);

      if (value !== null) {
        headers.set(name, value);
      }
    }

    if (secret) {
      headers.set("X-Splitzy-Proxy-Secret", secret);
      headers.set("X-Splitzy-Client-IP", clientIp);
    }

    let body: ArrayBuffer | undefined;

    if (!["GET", "HEAD"].includes(request.method)) {
      const length = Number(
        request.headers.get("content-length") || 0
      );

      if (length > MAX_BODY_SIZE) {
        return errorResponse("Request is too large", 413);
      }

      body = await request.arrayBuffer();

      if (body.byteLength > MAX_BODY_SIZE) {
        return errorResponse("Request is too large", 413);
      }
    }

    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(25000),
    });

    const outgoing = new Headers({
      "Cache-Control": "no-store",
    });

    for (const name of responseHeaders) {
      const value = upstream.headers.get(name);

      if (value !== null) {
        outgoing.set(name, value);
      }
    }

    for (const cookie of upstream.headers.getSetCookie()) {
      outgoing.append("Set-Cookie", cookie);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: outgoing,
    });
  } catch {
    return errorResponse(
      "Unable to connect to the Splitzy API",
      502
    );
  }
}

export {
  proxy as GET,
  proxy as POST,
  proxy as PATCH,
  proxy as PUT,
  proxy as DELETE,
  proxy as HEAD,
  proxy as OPTIONS,
};