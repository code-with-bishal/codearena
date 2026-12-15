import crypto from 'crypto';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const GOOGLE_CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'] as [
  string,
  ...string[],
];

interface GoogleJwk extends crypto.webcrypto.JsonWebKey {
  kid?: string;
  kty: string;
}

let cachedCerts: GoogleJwk[] | null = null;
let certsExpiresAt = 0;

function parseMaxAgeSeconds(cacheControl = ''): number {
  const match = /max-age=(\d+)/i.exec(cacheControl);
  return match ? Number.parseInt(match[1], 10) : 3600;
}

async function getGoogleJwks(forceRefresh = false): Promise<GoogleJwk[]> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < certsExpiresAt) {
    return cachedCerts;
  }

  const response = await axios.get<{ keys?: GoogleJwk[] }>(GOOGLE_CERTS_URL, { timeout: 5000 });
  const keys = response.data?.keys;
  if (!Array.isArray(keys) || keys.length === 0) {
    throw new AppError('Unable to fetch Google signing keys.', 502);
  }

  const maxAge = parseMaxAgeSeconds(String(response.headers?.['cache-control'] || ''));
  cachedCerts = keys;
  certsExpiresAt = now + maxAge * 1000;
  return keys;
}

export function clearGoogleJwksCache(): void {
  cachedCerts = null;
  certsExpiresAt = 0;
}

export interface VerifiedGoogleProfile {
  googleId: string;
  email: string;
  name: string;
  avatar: string;
}

export async function verifyGoogleIdToken(idToken: string): Promise<VerifiedGoogleProfile> {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError('Google Sign-In is not configured on the server.', 503);
  }

  const decoded = jwt.decode(idToken, { complete: true }) as {
    header?: { kid?: string; alg?: string };
  } | null;
  const kid = decoded?.header?.kid;
  const alg = decoded?.header?.alg;

  if (!kid || alg !== 'RS256') {
    throw new AppError('Invalid Google credential.', 401);
  }

  let keys = await getGoogleJwks(false);
  let jwk = keys.find((k) => k.kid === kid);

  if (!jwk) {
    keys = await getGoogleJwks(true);
    jwk = keys.find((k) => k.kid === kid);
  }

  if (!jwk) {
    throw new AppError('Google signing key not found.', 401);
  }

  let payload: jwt.JwtPayload;
  try {
    const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
    payload = jwt.verify(idToken, publicKey, {
      algorithms: ['RS256'],
      audience: env.GOOGLE_CLIENT_ID,
      issuer: GOOGLE_ISSUERS,
    }) as jwt.JwtPayload;
  } catch {
    throw new AppError('Invalid or expired Google credential.', 401);
  }

  if (!payload?.sub || !payload?.email) {
    throw new AppError('Google account is missing required profile information.', 401);
  }

  if (payload.email_verified !== true) {
    throw new AppError('Google email address must be verified.', 401);
  }

  return {
    googleId: payload.sub,
    email: String(payload.email).toLowerCase().trim(),
    name: payload.name ? String(payload.name).trim() : '',
    avatar: payload.picture ? String(payload.picture).trim() : '',
  };
}
