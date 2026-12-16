/**
 * In-memory security vault for the ASO `tsec` session token.
 * Never persists tokens to localStorage, sessionStorage, cookies, or window globals.
 */

let tsecToken: string | null = null;
let tsecExpiresAt = 0;

export function setSessionToken(token: string, expiresAt: number): void {
  tsecToken = token;
  tsecExpiresAt = expiresAt;
}

export function getSessionToken(): string | null {
  if (!tsecToken) return null;
  if (Date.now() >= tsecExpiresAt) {
    clearSessionToken();
    return null;
  }
  return tsecToken;
}

export function hasValidSession(): boolean {
  return getSessionToken() !== null;
}

export function clearSessionToken(): void {
  tsecToken = null;
  tsecExpiresAt = 0;
}

export function maskAccountNumber(raw: string): string {
  const digits = raw.replace(/\s+/g, '');
  const last4 = digits.slice(-4);
  return `•••• ${last4}`;
}
