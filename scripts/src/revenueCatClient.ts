import { createClient } from "@replit/revenuecat-sdk/client";

interface ConnectorSettings {
  access_token?: string;
  expires_at?: string;
  oauth?: {
    credentials?: {
      access_token?: string;
    };
  };
}

interface ConnectorItem {
  settings?: ConnectorSettings;
}

interface ConnectorResponse {
  items?: ConnectorItem[];
}

let cachedItem: ConnectorItem | undefined;

async function getApiKey() {
  const settings = cachedItem?.settings;
  if (
    settings?.expires_at &&
    new Date(settings.expires_at).getTime() > Date.now()
  ) {
    const token =
      settings.access_token ??
      settings.oauth?.credentials?.access_token;
    if (token) return token;
  }

  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? "repl " + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
      ? "depl " + process.env.WEB_REPL_RENEWAL
      : null;

  if (!xReplitToken) {
    throw new Error("X-Replit-Token not found for repl/depl");
  }

  const json = (await fetch(
    "https://" +
      hostname +
      "/api/v2/connection?include_secrets=true&connector_names=revenuecat",
    {
      headers: {
        Accept: "application/json",
        "X-Replit-Token": xReplitToken,
      },
    }
  ).then((res) => res.json())) as ConnectorResponse;

  cachedItem = json.items?.[0];

  const accessToken =
    cachedItem?.settings?.access_token ??
    cachedItem?.settings?.oauth?.credentials?.access_token;

  if (!cachedItem || !accessToken) {
    throw new Error("RevenueCat not connected");
  }
  return accessToken;
}

// WARNING: Never cache this client.
// Access tokens expire, so a new client must be created each time.
export async function getUncachableRevenueCatClient() {
  const apiKey = await getApiKey();
  return createClient({
    baseUrl: "https://api.revenuecat.com/v2",
    headers: { Authorization: "Bearer " + apiKey },
  });
}
