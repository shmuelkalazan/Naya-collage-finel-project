import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export const TOKEN_COOKIE = 'token';

// Create a signed token that identifies the user.
// The one algorithm we sign with, and the only one verify accepts, so a token can't
// pick a different (weaker) algorithm for itself in its header
const ALGORITHM = 'HS256';

export function signToken(userId) {
  return jwt.sign({ sub: userId }, config.jwtSecret, {
    algorithm: ALGORITHM,
    expiresIn: config.jwtExpiresIn,
  });
}

// Check a token and return its payload. Throws if it is invalid or expired.
export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: [ALGORITHM] });
}

// Cookie settings shared by "set" and "clear" (they must match to clear it).
const cookieOptions = {
  httpOnly: true, // JavaScript in the browser can't read it -> safe from XSS token theft
  secure: config.nodeEnv === 'production', // HTTPS only in production
  sameSite: 'lax', // not sent on cross-site POSTs -> basic CSRF protection
  path: '/',
};

// Put the token in an httpOnly cookie. It expires together with the token.
export function setTokenCookie(res, token) {
  const { exp } = jwt.decode(token);
  res.cookie(TOKEN_COOKIE, token, { ...cookieOptions, expires: new Date(exp * 1000) });
}

export function clearTokenCookie(res) {
  res.clearCookie(TOKEN_COOKIE, cookieOptions);
}
