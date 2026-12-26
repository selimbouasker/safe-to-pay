import { once } from "@/documents/once";

const LOGIN_URL = "https://login-sandbox.procore.com/oauth/token";
const API_URL = "https://sandbox.procore.com";

let session: { token: string; expiresAt: number } | null = null;

const ONE_MINUTE = 60_000;
const MAX_TRIES = 3;

/** Reads one address of the Procore API. There is no function to write: the agent can only read. */
export function readProcore(path: string): Promise<unknown> {
  return once(`procore ${path}`, () => askProcore(path), ONE_MINUTE);
}

/** Procore accepts about 25 requests in a short time. After that it answers 429, and says when to come back. */
async function askProcore(path: string, attempt = 1): Promise<unknown> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${await getToken()}`,
      "Procore-Company-Id": setting("PROCORE_COMPANY_ID"),
    },
  });
  if (response.status === 429 && attempt < MAX_TRIES) {
    await waitUntil(Number(response.headers.get("x-rate-limit-reset")) * 1000);
    return askProcore(path, attempt + 1);
  }
  if (!response.ok) throw new Error(`Procore answered ${response.status} for ${path}`);
  return response.json();
}

/** Waits one second more than asked, and never more than 20 seconds. */
async function waitUntil(time: number): Promise<void> {
  const delay = Math.min(Math.max(time - Date.now(), 0) + 1000, 20_000);
  await new Promise((resolve) => setTimeout(resolve, delay));
}

export function setting(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing in .env`);
  return value;
}

/** Exchanges the two app keys for a pass, and keeps it until one minute before it expires. */
async function getToken(): Promise<string> {
  if (session && session.expiresAt > Date.now()) return session.token;
  const response = await fetch(LOGIN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: setting("PROCORE_CLIENT_ID"),
      client_secret: setting("PROCORE_CLIENT_SECRET"),
    }),
  });
  if (!response.ok) throw new Error(`Procore refused the app keys (${response.status})`);
  const { access_token, expires_in } = (await response.json()) as { access_token: string; expires_in: number };
  session = { token: access_token, expiresAt: Date.now() + (expires_in - 60) * 1000 };
  return session.token;
}
