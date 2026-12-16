import type { CountryCode } from '../config/countries.js';

export interface AsoAccountDto {
  id: string;
  alias: string;
  type: 'checking' | 'savings';
  maskedNumber: string;
  balance: number;
  currency: 'COP' | 'MXN' | 'EUR';
  country: CountryCode;
}

export interface AsoTransactionDto {
  id: string;
  accountId: string;
  concept: string;
  category: string;
  amount: number;
  direction: 'credit' | 'debit';
  dateIso: string;
}

export interface AsoTransferReceiptDto {
  receiptId: string;
  reference: string;
  timestamp: string;
  amount: number;
  currency: 'COP' | 'MXN' | 'EUR';
  sourceAccountId: string;
  destinationAlias: string;
  newBalance: number;
}

export function createSeedAccounts(): AsoAccountDto[] {
  return [
    {
      id: 'acc-co-01',
      alias: 'Cuenta Nómina Colombia',
      type: 'checking',
      maskedNumber: '•••• 4821',
      balance: 4_850_000,
      currency: 'COP',
      country: 'CO',
    },
    {
      id: 'acc-co-02',
      alias: 'Ahorro Meta Bro-GLOMO',
      type: 'savings',
      maskedNumber: '•••• 9104',
      balance: 12_300_000,
      currency: 'COP',
      country: 'CO',
    },
    {
      id: 'acc-mx-01',
      alias: 'Cuenta Digital Libretón',
      type: 'checking',
      maskedNumber: '•••• 3319',
      balance: 38_450.5,
      currency: 'MXN',
      country: 'MX',
    },
    {
      id: 'acc-mx-02',
      alias: 'Apartados MX',
      type: 'savings',
      maskedNumber: '•••• 7742',
      balance: 92_100,
      currency: 'MXN',
      country: 'MX',
    },
    {
      id: 'acc-es-01',
      alias: 'Cuenta Online Sin Comisiones',
      type: 'checking',
      maskedNumber: '•••• 6018',
      balance: 4_620.75,
      currency: 'EUR',
      country: 'ES',
    },
    {
      id: 'acc-es-02',
      alias: 'Cuenta Metas Europa',
      type: 'savings',
      maskedNumber: '•••• 1580',
      balance: 11_800,
      currency: 'EUR',
      country: 'ES',
    },
  ];
}

export function createSeedTransactions(): AsoTransactionDto[] {
  return [
    {
      id: 'tx-co-1',
      accountId: 'acc-co-01',
      concept: 'Abono Nómina Ingeniería',
      category: 'Nómina',
      amount: 6_200_000,
      direction: 'credit',
      dateIso: '2026-12-15T09:15:00Z',
    },
    {
      id: 'tx-co-2',
      accountId: 'acc-co-01',
      concept: 'Transferencia Bre-B · Café Quindío',
      category: 'Pagos',
      amount: 42_000,
      direction: 'debit',
      dateIso: '2026-12-14T16:40:00Z',
    },
    {
      id: 'tx-co-3',
      accountId: 'acc-co-02',
      concept: 'Rendimientos Ahorro Mensual',
      category: 'Intereses',
      amount: 95_000,
      direction: 'credit',
      dateIso: '2026-12-10T06:00:00Z',
    },
    {
      id: 'tx-mx-1',
      accountId: 'acc-mx-01',
      concept: 'Depósito SPEI Cliente',
      category: 'Transferencia',
      amount: 14_500,
      direction: 'credit',
      dateIso: '2026-12-15T14:20:00Z',
    },
    {
      id: 'tx-mx-2',
      accountId: 'acc-mx-01',
      concept: 'Pago CoDi · Supermercado',
      category: 'Compras',
      amount: 1_280.5,
      direction: 'debit',
      dateIso: '2026-12-13T19:05:00Z',
    },
    {
      id: 'tx-es-1',
      accountId: 'acc-es-01',
      concept: 'Bizum recibido · Carlos M.',
      category: 'Bizum',
      amount: 125,
      direction: 'credit',
      dateIso: '2026-12-15T11:30:00Z',
    },
    {
      id: 'tx-es-2',
      accountId: 'acc-es-01',
      concept: 'Suscripción Cloud Infra',
      category: 'Servicios',
      amount: 49.9,
      direction: 'debit',
      dateIso: '2026-12-12T08:10:00Z',
    },
  ];
}
