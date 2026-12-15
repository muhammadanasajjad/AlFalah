import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

function loadEnv(file) {
  try {
    const txt = fs.readFileSync(file, 'utf8');
    for (const line of txt.split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let v = m[2];
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (!(m[1] in process.env)) process.env[m[1]] = v;
    }
  } catch {}
}

loadEnv(path.resolve('.env'));

const PORT = Number(process.env.QF_PROXY_PORT || 8787);
const CLIENT_ID = process.env.QF_CLIENT_ID || process.env.EXPO_PUBLIC_QF_CLIENT_ID || '';
const CLIENT_SECRET = process.env.QF_CLIENT_SECRET || process.env.EXPO_PUBLIC_QF_CLIENT_SECRET || '';
const AUTH_URL = process.env.QF_AUTH_URL || 'https://oauth2.quran.foundation/oauth2/token';
const API_BASE = process.env.QF_API_BASE || 'https://apis.quran.foundation/content/api/v4';
const SCOPES = process.env.QF_SCOPES || 'content.quran.read content.translations.read content.metadata.read content.audio.read';

let cached = { token: null, exp: 0 };

async function getToken() {
  if (cached.token && cached.exp > Date.now() + 30000) return cached.token;
  if (!CLIENT_ID || !CLIENT_SECRET) throw new Error('Missing QF_CLIENT_ID/QF_CLIENT_SECRET in .env');
  const basic = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
  const body = new URLSearchParams({ grant_type: 'client_credentials', scope: SCOPES });
  const res = await fetch(AUTH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${basic}`,
      Accept: 'application/json',
    },
    body: body.toString(),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Token ${res.status}: ${text.slice(0, 200)}`);
  const json = JSON.parse(text);
  if (!json.access_token) throw new Error('No access_token returned');
  cached = { token: json.access_token, exp: Date.now() + (Number(json.expires_in) || 3600) * 1000 };
  return cached.token;
}

function send(res, status, body, headers = {}) {
  const data = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    ...headers,
  });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, '');
  try {
    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    if (url.pathname === '/' || url.pathname === '/health') {
      return send(res, 200, { ok: true, proxy: true, hasCredentials: !!(CLIENT_ID && CLIENT_SECRET) });
    }
    // Proxy any /chapters, /verses/*, /resources/* etc. to QF content API
    const target = new URL(API_BASE.replace(/\/$/, '') + url.pathname);
    url.searchParams.forEach((v, k) => target.searchParams.set(k, v));
    const token = await getToken();
    const upstream = await fetch(target.toString(), {
      headers: {
        Accept: 'application/json',
        'x-auth-token': token,
        'x-client-id': CLIENT_ID,
      },
    });
    const text = await upstream.text();
    // If token expired/invalid, clear and retry once
    if (upstream.status === 401) {
      cached = { token: null, exp: 0 };
      const token2 = await getToken();
      const up2 = await fetch(target.toString(), {
        headers: { Accept: 'application/json', 'x-auth-token': token2, 'x-client-id': CLIENT_ID },
      });
      const text2 = await up2.text();
      return send(res, up2.status, text2);
    }
    return send(res, upstream.status, text);
  } catch (e) {
    return send(res, 502, { error: String(e?.message || e) });
  }
});

server.listen(PORT, () => {
  console.log(`QF proxy listening on http://localhost:${PORT}`);
  console.log(`API base: ${API_BASE}`);
  console.log(`Auth URL: ${AUTH_URL}`);
  console.log(`Credentials: ${CLIENT_ID ? 'set' : 'MISSING'}`);
});
