export interface JwtHeader {
  alg: string;
  typ?: string;
  kid?: string;
  [key: string]: any;
}

export interface JwtPayload {
  iss?: string;  // Issuer
  sub?: string;  // Subject
  aud?: string | string[];  // Audience
  exp?: number;  // Expiration time
  nbf?: number;  // Not before
  iat?: number;  // Issued at
  jti?: string;  // JWT ID
  [key: string]: any;
}

export interface DecodedJwt {
  header: JwtHeader;
  payload: JwtPayload;
  signature: string;
  isExpired: boolean;
  expiresIn: string | null;
  issuedAt: string | null;
  raw: {
    header: string;
    payload: string;
    signature: string;
  };
}

/**
 * Decode base64url to string
 */
function base64UrlDecode(str: string): string {
  // Convert base64url to base64
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  
  // Add padding
  const padding = 4 - (base64.length % 4);
  if (padding !== 4) {
    base64 += '='.repeat(padding);
  }
  
  return Buffer.from(base64, 'base64').toString('utf-8');
}

/**
 * Format a timestamp to human readable
 */
function formatTimestamp(ts: number): string {
  return new Date(ts * 1000).toISOString();
}

/**
 * Calculate time difference from now
 */
function getTimeDiff(ts: number): string {
  const now = Date.now() / 1000;
  const diff = ts - now;
  
  const absDiff = Math.abs(diff);
  const isPast = diff < 0;
  
  if (absDiff < 60) {
    const s = Math.round(absDiff);
    return isPast ? `${s} seconds ago` : `in ${s} seconds`;
  }
  
  if (absDiff < 3600) {
    const m = Math.round(absDiff / 60);
    return isPast ? `${m} minutes ago` : `in ${m} minutes`;
  }
  
  if (absDiff < 86400) {
    const h = Math.round(absDiff / 3600);
    return isPast ? `${h} hours ago` : `in ${h} hours`;
  }
  
  const d = Math.round(absDiff / 86400);
  return isPast ? `${d} days ago` : `in ${d} days`;
}

/**
 * Decode a JWT token
 */
export function decodeJwt(token: string): DecodedJwt {
  // Clean the token
  let cleanToken = token.trim();
  
  // Remove "Bearer " prefix if present
  if (cleanToken.toLowerCase().startsWith('bearer ')) {
    cleanToken = cleanToken.slice(7);
  }
  
  // Split into parts
  const parts = cleanToken.split('.');
  
  if (parts.length !== 3) {
    throw new Error('Invalid JWT format. Expected 3 parts separated by dots.');
  }
  
  const [headerB64, payloadB64, signatureB64] = parts;
  
  // Decode header
  let header: JwtHeader;
  try {
    header = JSON.parse(base64UrlDecode(headerB64));
  } catch {
    throw new Error('Failed to decode JWT header. Invalid base64 or JSON.');
  }
  
  // Decode payload
  let payload: JwtPayload;
  try {
    payload = JSON.parse(base64UrlDecode(payloadB64));
  } catch {
    throw new Error('Failed to decode JWT payload. Invalid base64 or JSON.');
  }
  
  // Check expiration
  const now = Date.now() / 1000;
  const isExpired = payload.exp ? payload.exp < now : false;
  const expiresIn = payload.exp ? getTimeDiff(payload.exp) : null;
  const issuedAt = payload.iat ? formatTimestamp(payload.iat) : null;
  
  return {
    header,
    payload,
    signature: signatureB64,
    isExpired,
    expiresIn,
    issuedAt,
    raw: {
      header: headerB64,
      payload: payloadB64,
      signature: signatureB64
    }
  };
}

/**
 * Validate JWT structure (not signature)
 */
export function isValidJwtStructure(token: string): boolean {
  try {
    decodeJwt(token);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get expiration status
 */
export function getJwtExpiration(token: string): {
  isExpired: boolean;
  expiresAt: Date | null;
  timeRemaining: string | null;
} {
  const decoded = decodeJwt(token);
  
  return {
    isExpired: decoded.isExpired,
    expiresAt: decoded.payload.exp ? new Date(decoded.payload.exp * 1000) : null,
    timeRemaining: decoded.expiresIn
  };
}

/**
 * Extract specific claim from JWT
 */
export function getJwtClaim<T = any>(token: string, claim: string): T | undefined {
  const decoded = decodeJwt(token);
  return decoded.payload[claim] as T;
}
