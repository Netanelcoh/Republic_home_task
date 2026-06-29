import crypto from 'crypto';
import https from 'https';

const REST_BASE = 'https://gw-client-api-rest.uat.inx.co';

function buildSignedHeaders(apiKeyId: string, apiSecret: string) {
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

export async function createToken(apiKeyId: string, apiSecret: string): Promise<string> {
  try {
    const headers = buildSignedHeaders(apiKeyId, apiSecret);
    const body = await post(`${REST_BASE}/api/createToken`, headers);
    const parsed = JSON.parse(body);
    if (!parsed.websocketToken) throw new Error(`Token creation failed: ${body}`);
    return parsed.websocketToken;
    
  } catch (error) {
    console.log(error);
    return '';
  }
}

export async function revokeToken(apiKeyId: string, apiSecret: string): Promise<void> {
  const headers = buildSignedHeaders(apiKeyId, apiSecret);
  await post(`${REST_BASE}/api/revokeToken`, headers).catch((err) => {
    // ignore revocation errors
    console.log(err);
  });
  console.log("finsih")
}
