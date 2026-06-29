import crypto from 'crypto';
import https from 'https';

const REST_BASE = 'https://gw-client-api-rest.uat.inx.co';

function buildSignedHeaders() {
  const apiKeyId = process.env.API_KEY_ID!;
  const apiSecret = process.env.API_SECRET!;
  const context = {
    nonce: Date.now(),
    timestamp: Date.now(),
    apiKeyId,
  };
  const data = Buffer.from(JSON.stringify(context));
  const signedContext = crypto.sign('sha256', data, apiSecret).toString('base64');
  return { ...context, signedContext };
}

function post(url: string, headers: Record<string, any>): Promise<string> {
  return new Promise((resolve, reject) => {
    const options = {
      method: 'POST',
      headers: headers
    };
    const req = https.request(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 400) {
          reject(new Error(`HTTP ${res.statusCode}: ${data}`));
        } else {
          resolve(data);
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

export async function createToken(): Promise<string> {
  const headers = buildSignedHeaders();
  const body = await post(`${REST_BASE}/api/createToken`, headers);
  const parsed = JSON.parse(body);
  if (!parsed.websocketToken) throw new Error(`Token creation failed: ${body}`);
  return parsed.websocketToken;
}

export async function revokeToken(): Promise<void> {
  const headers = buildSignedHeaders();
  await post(`${REST_BASE}/api/revokeToken`, headers).catch((err) => {
    console.warn('[INX] Token revocation failed (ignored):', err.message);
  });
}
