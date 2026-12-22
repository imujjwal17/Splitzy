import type { NextConfig } from "next";

const backend = new URL(
  process.env.SPLITZY_API_ORIGIN ||
  "http://127.0.0.1:8001"
);

if (
  !["http:", "https:"].includes(backend.protocol) ||
  backend.username ||
  backend.password ||
  backend.pathname !== "/" ||
  backend.search ||
  backend.hash
) {
  throw new Error("Invalid SPLITZY_API_ORIGIN");
}

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backend.origin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
