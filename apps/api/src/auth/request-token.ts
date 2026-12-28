import type { Request } from 'express';

export const SESSION_COOKIE = 'plms_session';

/** The web app sends a cookie, and the mobile app an Authorization header. */
export function readToken(
  request: Request,
): { token: string; from: 'cookie' | 'header' } | undefined {
  const [scheme, bearer] = request.headers.authorization?.split(' ') ?? [];
  if (scheme?.toLowerCase() === 'bearer' && bearer) {
    return { token: bearer, from: 'header' };
  }
  const prefix = `${SESSION_COOKIE}=`;
  const cookie = request.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  const token = cookie?.slice(prefix.length);
  return token ? { token, from: 'cookie' } : undefined;
}
