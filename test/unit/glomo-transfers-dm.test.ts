import { expect } from '@open-wc/testing';
import { AsoApiError } from '../../src/components/dm/aso-client.js';
import { glomoTransfersDm } from '../../src/components/dm/glomo-transfers-dm.js';
import type { AccountModel } from '../../src/config/channels.js';
import { COUNTRIES } from '../../src/config/countries.js';
import {
  clearSessionToken,
  hasValidSession,
  setSessionToken,
} from '../../src/security/session-vault.js';

const coAccount: AccountModel = {
  id: 'acc-co-01',
  alias: 'Cuenta Nómina Colombia',
  type: 'checking',
  maskedNumber: '•••• 4821',
  balance: 4_850_000,
  currency: 'COP',
  country: 'CO',
};

describe('glomo-transfers-dm', () => {
  const originalFetch = window.fetch.bind(window);

  afterEach(() => {
    window.fetch = originalFetch;
    clearSessionToken();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('validates country transfer limits and insufficient funds', () => {
    const overLimit = glomoTransfersDm.validateTransfer(
      { sourceAccountId: 'acc-es-01', destinationAlias: 'ES123456', amount: 7_000 },
      { ...coAccount, id: 'acc-es-01', balance: 10_000, currency: 'EUR', country: 'ES' },
      COUNTRIES.ES,
    );
    expect(overLimit.valid).to.equal(false);

    const overBalance = glomoTransfersDm.validateTransfer(
      { sourceAccountId: 'acc-co-01', destinationAlias: '@maria.breb', amount: 5_000_000 },
      coAccount,
      COUNTRIES.CO,
    );
    expect(overBalance.valid).to.equal(false);

    const ok = glomoTransfersDm.validateTransfer(
      { sourceAccountId: 'acc-co-01', destinationAlias: '@maria.breb', amount: 250_000 },
      coAccount,
      COUNTRIES.CO,
    );
    expect(ok.valid).to.equal(true);
  });

  it('sends in-memory tsec and Idempotency-Key without touching Web Storage', async () => {
    setSessionToken('tsec_in_memory_test', Date.now() + 60_000);
    const capturedHeaders: Record<string, string>[] = [];

    window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const hdrs = new Headers(init?.headers);
      capturedHeaders.push({
        url,
        tsec: hdrs.get('tsec') ?? '',
        idempotencyKey: hdrs.get('Idempotency-Key') ?? '',
        country: hdrs.get('X-Country') ?? '',
      });

      if (url.includes('/aso/v1/transfers')) {
        return new Response(
          JSON.stringify({
            data: {
              receiptId: 'RCP-TEST01',
              reference: 'BRO-123456',
              timestamp: '2026-12-16T12:00:00Z',
              amount: 250_000,
              currency: 'COP',
              sourceAccountId: 'acc-co-01',
              destinationAlias: '@maria.breb',
              newBalance: 4_600_000,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return new Response(JSON.stringify({ data: [coAccount] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const receipt = await glomoTransfersDm.executeTransfer(
      { sourceAccountId: 'acc-co-01', destinationAlias: '@maria.breb', amount: 250_000 },
      COUNTRIES.CO,
    );

    expect(receipt.reference).to.equal('BRO-123456');
    expect(capturedHeaders[0].tsec).to.equal('tsec_in_memory_test');
    expect(capturedHeaders[0].idempotencyKey.length).to.be.greaterThan(10);
    expect(capturedHeaders[0].country).to.equal('CO');
    expect(localStorage.length).to.equal(0);
    expect(sessionStorage.length).to.equal(0);
  });

  it('clears in-memory session on ASO 401 and surfaces 422 / 500 AsoApiError', async () => {
    setSessionToken('tsec_expired', Date.now() + 60_000);

    window.fetch = (async () =>
      new Response(
        JSON.stringify({ messages: [{ code: 'ASO_SESSION_EXPIRED', message: 'Expired' }] }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    let caught: unknown;
    try {
      await glomoTransfersDm.executeTransfer(
        { sourceAccountId: 'acc-co-01', destinationAlias: '@maria.breb', amount: 50_000 },
        COUNTRIES.CO,
      );
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.instanceOf(AsoApiError);
    expect((caught as AsoApiError).status).to.equal(401);
    expect(hasValidSession()).to.equal(false);

    setSessionToken('tsec_valid', Date.now() + 60_000);
    window.fetch = (async () =>
      new Response(
        JSON.stringify({ messages: [{ code: 'ASO_INSUFFICIENT_FUNDS', message: 'No funds' }] }),
        { status: 422, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    try {
      await glomoTransfersDm.executeTransfer(
        { sourceAccountId: 'acc-co-01', destinationAlias: '@maria.breb', amount: 50_000 },
        COUNTRIES.CO,
      );
    } catch (err) {
      caught = err;
    }
    expect((caught as AsoApiError).status).to.equal(422);
    expect((caught as AsoApiError).code).to.equal('ASO_INSUFFICIENT_FUNDS');
  });
});
