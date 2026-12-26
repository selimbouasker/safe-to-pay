const LOGIN_URL = "https://login-sandbox.procore.com/oauth/token";
const API_URL = "https://sandbox.procore.com";

let session: { token: string; expiresAt: number } | null = null;

/** Reads one address of the Procore API. There is no function to write: the agent can only read. */
export async function readProcore(path: string): Promise<unknown> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${await getToken()}`,
      "Procore-Company-Id": setting("PROCORE_COMPANY_ID"),
    },
  });
  if (!response.ok) throw new Error(`Procore answered ${response.status} for ${path}`);
  return response.json();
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
