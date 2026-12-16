import { CH_ASO_LOG, safePublish, type AsoLogEntry } from '../../config/channels.js';
import type { CountryCode } from '../../config/countries.js';
import { clearSessionToken, getSessionToken } from '../../security/session-vault.js';

export class AsoApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'AsoApiError';
    this.status = status;
    this.code = code;
  }
}

export interface AsoEnvelope<T> {
  data: T;
  pagination?: {
    totalElements: number;
    page: number;
    pageSize: number;
  };
  messages?: Array<{ code: string; message: string }>;
}

export interface AsoRequestOptions {
  method?: 'GET' | 'POST';
  country: CountryCode;
  body?: unknown;
  idempotencyKey?: string;
  skipAuth?: boolean;
}

const asoLogs: AsoLogEntry[] = [];

function recordAsoLog(entry: Omit<AsoLogEntry, 'id' | 'timestamp'>): void {
  asoLogs.unshift({
    ...entry,
    id: `aso-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  });
  if (asoLogs.length > 20) {
    asoLogs.pop();
  }
  safePublish(CH_ASO_LOG, [...asoLogs]);
}

export async function asoRequest<T>(
  endpoint: string,
  options: AsoRequestOptions,
): Promise<{ payload: AsoEnvelope<T>; headers: Headers }> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Country': options.country,
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let hasToken = false;
  if (!options.skipAuth) {
    const token = getSessionToken();
    if (!token) {
      throw new AsoApiError(401, 'ASO_NO_SESSION', 'Sesión no activa');
    }
    headers['tsec'] = token;
    hasToken = true;
  }

  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }

  const response = await fetch(endpoint, {
    method,
    headers,
    credentials: 'same-origin',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  recordAsoLog({
    method,
    endpoint,
    status: response.status,
    country: options.country,
    tsecMasked: hasToken ? '•••••••• (in-memory)' : 'none',
    idempotencyKey: options.idempotencyKey ? `${options.idempotencyKey.slice(0, 8)}…` : undefined,
  });

  const json = (await response.json()) as AsoEnvelope<T>;

  if (!response.ok) {
    if (response.status === 401) {
      clearSessionToken();
    }
    const errMsg = json.messages?.[0];
    throw new AsoApiError(
      response.status,
      errMsg?.code ?? 'ASO_ERROR',
      errMsg?.message ?? `Error HTTP ${response.status}`,
    );
  }

  return { payload: json, headers: response.headers };
}
