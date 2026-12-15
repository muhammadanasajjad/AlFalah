// Quran Foundation Content API v4 (https://api-docs.quran.com)
// Do NOT embed secrets in the app. Use a local/backend proxy (see proxy.mjs).
export const QF_API_BASE =
  process.env.EXPO_PUBLIC_QF_API_BASE || 'https://apis.quran.foundation/content/api/v4';
export const QF_AUTH_URL =
  process.env.EXPO_PUBLIC_QF_AUTH_URL || 'https://oauth2.quran.foundation/oauth2/token';
export const QF_CLIENT_ID = process.env.EXPO_PUBLIC_QF_CLIENT_ID || '';
export const QF_CLIENT_SECRET = process.env.EXPO_PUBLIC_QF_CLIENT_SECRET || '';
// Optional: point the app at a local proxy that holds credentials server-side.
export const QF_PROXY_BASE = process.env.EXPO_PUBLIC_QF_PROXY_BASE || '';

// QUL (Tarteel Quranic Universal Library) - public metadata/timestamps endpoints used for reciter discovery.
export const QUL_API_BASE = 'https://qul.tarteel.ai/api/v1';
