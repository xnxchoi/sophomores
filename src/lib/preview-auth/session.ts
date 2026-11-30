import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { shopHostSetting } from '../auth/shop-host';
export interface PreviewAuthConfig {
  readonly origin: 'https://preview.sophomores.co';
  readonly username: 'team';
  readonly passwordSalt: string;
  readonly passwordHash: string;
  readonly signingSecret: string;
}

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}
export const SESSION_SECONDS = 12 * 60 * 60;
export const REMEMBER_SECONDS = 30 * 24 * 60 * 60;
export const COOKIE_NAME = '__Host-sophomores-preview';
/** The gate cookie shared with the preview shop host: `__Host-` forbids a Domain, so it takes the `__Secure-` form. */
export const SHARED_COOKIE_NAME = '__Secure-sophomores-preview';
const PREVIEW_HOST = 'preview.sophomores.co';

/**
 * The gate cookie for this runtime. With SHOP_HOST under the preview host (shop.preview.sophomores.co), one cookie with
 * Domain=preview.sophomores.co admits staff on both hosts; otherwise the host-only `__Host-` cookie, exactly as before.
 */
export function gateCookie(env: Readonly<Record<string, string | undefined>> = process.env): { name: string; attributes: string } {
  return shopHostSetting(env)?.endsWith(`.${PREVIEW_HOST}`)
    ? { name: SHARED_COOKIE_NAME, attributes: `; Domain=${PREVIEW_HOST}; Path=/; Secure; HttpOnly; SameSite=Lax` }
    : { name: COOKIE_NAME, attributes: '; Path=/; Secure; HttpOnly; SameSite=Lax' };
}
const keys = ['origin', 'passwordHash', 'passwordSalt', 'signingSecret', 'username'];
const hex = (value: unknown, length: number): value is string => typeof value === 'string' && new RegExp(`^[a-f0-9]{${length}}$`).test(value);

export function validateConfig(value: unknown): PreviewAuthConfig {
  const config = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
  if (!config || Object.keys(config).sort().join(',') !== keys.join(',')
    || config.origin !== 'https://preview.sophomores.co' || config.username !== 'team'
    || !hex(config.passwordSalt, 32) || !hex(config.passwordHash, 128) || !hex(config.signingSecret, 64)) {
    throw new Error('Invalid preview authentication configuration');
  }
  return Object.freeze({
    origin: config.origin, username: config.username, passwordSalt: config.passwordSalt,
    passwordHash: config.passwordHash, signingSecret: config.signingSecret,
  });
}

export function loadConfig(env: Readonly<Record<string, string | undefined>> = process.env): PreviewAuthConfig {
  if (typeof env.PREVIEW_AUTH_CONFIG !== 'string' || !env.PREVIEW_AUTH_CONFIG.startsWith('/')) {
    throw new Error('PREVIEW_AUTH_CONFIG must identify an absolute configuration path');
  }
  try { return validateConfig(JSON.parse(readFileSync(env.PREVIEW_AUTH_CONFIG, 'utf8'))); }
  catch { throw new Error('Cannot load preview authentication configuration'); }
}

export async function verifyCredentials(config: PreviewAuthConfig, username: unknown, password: unknown): Promise<boolean> {
  if (typeof username !== 'string' || typeof password !== 'string' || password.length > 1024) return false;
  const result = await derive(password, Buffer.from(config.passwordSalt, 'hex'));
  const validPassword = timingSafeEqual(result, Buffer.from(config.passwordHash, 'hex'));
  return validPassword && username === config.username;
}

function signature(config: PreviewAuthConfig, body: string): string {
  return createHmac('sha256', Buffer.from(config.signingSecret, 'hex')).update(body).digest('base64url');
}

export function issueSession(config: PreviewAuthConfig, remember: boolean, now: number): string {
  const payload = { v: 1, iat: now, exp: now + (remember ? REMEMBER_SECONDS : SESSION_SECONDS), nonce: randomBytes(16).toString('hex') };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${body}.${signature(config, body)}`;
}

export function verifySession(config: PreviewAuthConfig, token: unknown, now: number): boolean {
  if (typeof token !== 'string' || token.length > 1024) return false;
  const match = /^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match || !timingSafeEqual(Buffer.from(match[2]), Buffer.from(signature(config, match[1])))) return false;
  try {
    const payload: unknown = JSON.parse(Buffer.from(match[1], 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
    const { v, iat, exp, nonce } = payload as Record<string, unknown>;
    const canonical = Buffer.from(JSON.stringify({ v, iat, exp, nonce })).toString('base64url');
    return canonical === match[1] && v === 1 && typeof iat === 'number' && Number.isSafeInteger(iat) && iat >= 0
      && typeof exp === 'number' && Number.isSafeInteger(exp) && iat <= now + 60 && exp > now
      && [SESSION_SECONDS, REMEMBER_SECONDS].includes(exp - iat) && hex(nonce, 32);
  } catch { return false; }
}

export function cookieToken(header: unknown, name = gateCookie().name): string | null {
  if (typeof header !== 'string' || header.length > 4096) return null;
  const prefix = `${name}=`;
  const values = header.split(';').map(value => value.trim()).filter(value => value.startsWith(prefix));
  if (values.length !== 1) return null;
  const token = values[0].slice(prefix.length);
  return token && /^[A-Za-z0-9_.-]+$/.test(token) ? token : null;
}

export function sessionCookie(token: string, remember: boolean, now: number): string {
  const persistent = remember ? `; Max-Age=${REMEMBER_SECONDS}; Expires=${new Date((now + REMEMBER_SECONDS) * 1000).toUTCString()}` : '';
  const { name, attributes } = gateCookie();
  return `${name}=${token}${attributes}${persistent}`;
}

/**
 * Sliding remembered sign-in (owner, 29 Nov: once in, don't ask again on this browser): a remembered session with less
 * than half of its 30 days left gets a fresh 30-day cookie on the next valid navigation. Null when it isn't due, isn't
 * remembered (the 12-hour session ends with the browser), or isn't valid.
 */
export function renewedSessionCookie(config: PreviewAuthConfig, token: string | null, now: number): string | null {
  if (!token || !verifySession(config, token, now)) return null;
  const { iat, exp } = JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString('utf8')) as { iat: number; exp: number };
  if (exp - iat !== REMEMBER_SECONDS || exp - now >= REMEMBER_SECONDS / 2) return null;
  return sessionCookie(issueSession(config, true, now), true, now);
}

export function clearCookie(): string {
  const { name, attributes } = gateCookie();
  return `${name}=${attributes}; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}
