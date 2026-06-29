import crypto from 'crypto';

export const REST_BASE = process.env.INX_REST_BASE ?? 'https://gw-client-api-rest.uat.inx.co';

function buildSignedHeaders() {
  const apiKeyId = process.env.API_KEY_ID!;
  const apiSecret = process.env.API_SECRET!;
  const now = Date.now();
  const context = { nonce: now, timestamp: now, apiKeyId };
  const data = Buffer.from(JSON.stringify(context));
  const signedContext = crypto.sign('sha256', data, apiSecret).toString('base64');
  return { ...context, signedContext };
}

async function post(url: string, headers: Record<string, string | number>): Promise<unknown> {
  const res = await fetch(url, { method: 'POST', headers: headers as Record<string, string> });
  const body = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${body}`);
  return body ? JSON.parse(body) : null;
}

export async function createToken(): Promise<string> {
  const parsed = await post(`${REST_BASE}/api/createToken`, buildSignedHeaders()) as Record<string, unknown>;
  if (!parsed.websocketToken) throw new Error(`Token creation failed: ${JSON.stringify(parsed)}`);
  return parsed.websocketToken as string;
}

export async function revokeToken(): Promise<void> {
  await post(`${REST_BASE}/api/revokeToken`, buildSignedHeaders()).catch((err: Error) => {
    console.warn('[INX] Token revocation failed (ignored):', err.message);
  });
}
