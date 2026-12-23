export function assertProductionConfig(
  env = process.env
) {
  if (env.NODE_ENV !== "production") {
    return;
  }

  if (!env.MONGODB_URI?.startsWith("mongodb+srv://")) {
    throw new Error(
      "Production requires a MongoDB Atlas connection URI"
    );
  }

  let client;

  try {
    client = new URL(env.CLIENT_URL);
  } catch {
    throw new Error(
      "Production CLIENT_URL must be a valid HTTPS origin"
    );
  }

  if (
    client.protocol !== "https:" ||
    env.CLIENT_URL !== client.origin
  ) {
    throw new Error(
      "Production CLIENT_URL must be an HTTPS origin without a trailing slash"
    );
  }

  if (
    !/^[a-f0-9]{64}$/i.test(
      env.SPLITZY_PROXY_SECRET || ""
    )
  ) {
    throw new Error(
      "SPLITZY_PROXY_SECRET must be a 64-character hexadecimal secret"
    );
  }
}
