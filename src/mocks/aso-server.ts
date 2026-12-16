import type { IncomingMessage, ServerResponse } from 'node:http';
import crypto from 'node:crypto';
import type { Plugin, ViteDevServer, PreviewServer } from 'vite';
import { COUNTRIES, isCountryCode, type CountryCode } from '../config/countries.js';
import {
  createSeedAccounts,
  createSeedTransactions,
  type AsoAccountDto,
  type AsoTransactionDto,
  type AsoTransferReceiptDto,
} from './aso-data.js';

interface ActiveSession {
  userId: string;
  holderName: string;
  expiresAt: number;
}

const MAX_BODY_BYTES = 16 * 1024;

function applySecurityHeaders(res: ServerResponse): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

function sendJson(res: ServerResponse, status: number, body: unknown, extraHeaders?: Record<string, string>): void {
  applySecurityHeaders(res);
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      res.setHeader(k, v);
    }
  }
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      raw += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          resolve(parsed as Record<string, unknown>);
        } else {
          reject(new Error('INVALID_JSON'));
        }
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getHeader(req: IncomingMessage, name: string): string {
  const val = req.headers[name.toLowerCase()];
  return Array.isArray(val) ? val[0] ?? '' : val ?? '';
}

function createAsoHandler() {
  const sessions = new Map<string, ActiveSession>();
  const accounts: AsoAccountDto[] = createSeedAccounts();
  const transactions: AsoTransactionDto[] = createSeedTransactions();
  const idempotencyStore = new Map<string, AsoTransferReceiptDto>();

  const requireSession = (req: IncomingMessage, res: ServerResponse): ActiveSession | null => {
    const tsec = getHeader(req, 'tsec');
    if (!tsec) {
      sendJson(res, 401, {
        messages: [{ code: 'ASO_UNAUTHORIZED', message: 'Missing tsec session header' }],
      });
      return null;
    }
    const session = sessions.get(tsec);
    if (!session || Date.now() >= session.expiresAt) {
      sessions.delete(tsec);
      sendJson(res, 401, {
        messages: [{ code: 'ASO_SESSION_EXPIRED', message: 'Session token expired or invalid' }],
      });
      return null;
    }
    return session;
  };

  return async (req: IncomingMessage, res: ServerResponse, next: () => void): Promise<void> => {
    const url = req.url ?? '';
    if (!url.startsWith('/aso/v1/')) {
      next();
      return;
    }

    const pathname = url.split('?')[0];
    const method = (req.method ?? 'GET').toUpperCase();

    try {
      if (method === 'POST' && pathname === '/aso/v1/security/tsec') {
        const body = await readJsonBody(req);
        const rawDoc = typeof body.documentId === 'string' ? body.documentId.trim() : '';
        const rawCountry = typeof body.country === 'string' ? body.country : 'CO';
        const country: CountryCode = isCountryCode(rawCountry) ? rawCountry : 'CO';

        if (rawDoc.length < 4 || rawDoc.length > 20 || !/^[a-zA-Z0-9-]+$/.test(rawDoc)) {
          sendJson(res, 422, {
            messages: [{ code: 'ASO_INVALID_DOCUMENT', message: 'Documento inválido' }],
          });
          return;
        }

        const token = `tsec_${crypto.randomUUID()}`;
        const expiresAt = Date.now() + 30 * 60 * 1000;
        const session: ActiveSession = {
          userId: `usr-${rawDoc.slice(-4)}`,
          holderName: 'Andrés Brochero',
          expiresAt,
        };
        sessions.set(token, session);

        sendJson(
          res,
          200,
          {
            data: {
              userId: session.userId,
              holderName: session.holderName,
              country,
              expiresAt,
            },
          },
          { tsec: token },
        );
        return;
      }

      if (method === 'POST' && pathname === '/aso/v1/security/logout') {
        const tsec = getHeader(req, 'tsec');
        if (tsec) sessions.delete(tsec);
        sendJson(res, 200, { data: { loggedOut: true } });
        return;
      }

      if (method === 'GET' && pathname === '/aso/v1/accounts') {
        if (!requireSession(req, res)) return;
        const countryHeader = getHeader(req, 'x-country') || 'CO';
        if (!isCountryCode(countryHeader)) {
          sendJson(res, 400, {
            messages: [{ code: 'ASO_INVALID_COUNTRY', message: 'Unsupported X-Country header' }],
          });
          return;
        }
        const filtered = accounts.filter((acc) => acc.country === countryHeader);
        sendJson(res, 200, {
          data: filtered,
          pagination: { totalElements: filtered.length, page: 0, pageSize: 20 },
        });
        return;
      }

      const txMatch = pathname.match(/^\/aso\/v1\/accounts\/([a-zA-Z0-9-]+)\/transactions$/);
      if (method === 'GET' && txMatch) {
        if (!requireSession(req, res)) return;
        const accountId = txMatch[1];
        const exists = accounts.some((a) => a.id === accountId);
        if (!exists) {
          sendJson(res, 404, {
            messages: [{ code: 'ASO_ACCOUNT_NOT_FOUND', message: 'Account not found' }],
          });
          return;
        }
        const list = transactions
          .filter((tx) => tx.accountId === accountId)
          .sort((a, b) => b.dateIso.localeCompare(a.dateIso));
        sendJson(res, 200, {
          data: list,
          pagination: { totalElements: list.length, page: 0, pageSize: 50 },
        });
        return;
      }

      if (method === 'POST' && pathname === '/aso/v1/transfers') {
        if (!requireSession(req, res)) return;

        const idempotencyKey = getHeader(req, 'idempotency-key').trim();
        if (!idempotencyKey || idempotencyKey.length < 8) {
          sendJson(res, 400, {
            messages: [{ code: 'ASO_MISSING_IDEMPOTENCY', message: 'Idempotency-Key header is required' }],
          });
          return;
        }

        const cachedReceipt = idempotencyStore.get(idempotencyKey);
        if (cachedReceipt) {
          sendJson(res, 200, { data: cachedReceipt });
          return;
        }

        const body = await readJsonBody(req);
        const sourceAccountId = typeof body.sourceAccountId === 'string' ? body.sourceAccountId.trim() : '';
        const destinationAlias = typeof body.destinationAlias === 'string' ? body.destinationAlias.trim() : '';
        const amount = typeof body.amount === 'number' ? body.amount : Number(body.amount);

        const account = accounts.find((a) => a.id === sourceAccountId);
        if (!account) {
          sendJson(res, 404, {
            messages: [{ code: 'ASO_ACCOUNT_NOT_FOUND', message: 'Source account not found' }],
          });
          return;
        }

        const countryCfg = COUNTRIES[account.country];
        if (!Number.isFinite(amount) || amount < countryCfg.minTransferAmount) {
          sendJson(res, 422, {
            messages: [{ code: 'ASO_INVALID_AMOUNT', message: 'Monto inválido o inferior al mínimo' }],
          });
          return;
        }
        if (amount > countryCfg.maxTransferLimit) {
          sendJson(res, 422, {
            messages: [{ code: 'ASO_LIMIT_EXCEEDED', message: 'Supera el límite máximo por operación' }],
          });
          return;
        }
        if (amount > account.balance) {
          sendJson(res, 422, {
            messages: [{ code: 'ASO_INSUFFICIENT_FUNDS', message: 'Saldo insuficiente en la cuenta origen' }],
          });
          return;
        }
        if (destinationAlias.length < 3 || destinationAlias.length > 64) {
          sendJson(res, 422, {
            messages: [{ code: 'ASO_INVALID_RECIPIENT', message: 'Destinatario inválido' }],
          });
          return;
        }

        account.balance = Number((account.balance - amount).toFixed(2));
        const nowIso = new Date().toISOString();
        transactions.unshift({
          id: `tx-${crypto.randomUUID().slice(0, 8)}`,
          accountId: account.id,
          concept: `Transferencia a ${destinationAlias}`,
          category: 'Transferencia',
          amount,
          direction: 'debit',
          dateIso: nowIso,
        });

        const receipt: AsoTransferReceiptDto = {
          receiptId: `RCP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          reference: `BRO-${Math.floor(100000 + Math.random() * 900000)}`,
          timestamp: nowIso,
          amount,
          currency: account.currency,
          sourceAccountId: account.id,
          destinationAlias,
          newBalance: account.balance,
        };
        idempotencyStore.set(idempotencyKey, receipt);

        sendJson(res, 200, { data: receipt });
        return;
      }

      sendJson(res, 404, {
        messages: [{ code: 'ASO_NOT_FOUND', message: 'Endpoint not found' }],
      });
    } catch {
      sendJson(res, 400, {
        messages: [{ code: 'ASO_BAD_REQUEST', message: 'Malformed request body' }],
      });
    }
  };
}

export function asoMockPlugin(): Plugin {
  const handler = createAsoHandler();
  return {
    name: 'bro-glomo-aso-mock',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server: PreviewServer) {
      server.middlewares.use(handler);
    },
  };
}
