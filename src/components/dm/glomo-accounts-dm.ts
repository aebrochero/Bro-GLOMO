import {
  CH_ACCOUNTS,
  safePublish,
  type AccountModel,
  type TransactionModel,
} from '../../config/channels.js';
import type { CountryCode } from '../../config/countries.js';
import type { AsoAccountDto, AsoTransactionDto } from '../../mocks/aso-data.js';
import { maskAccountNumber } from '../../security/session-vault.js';
import { asoRequest } from './aso-client.js';

const accountsCache = new Map<CountryCode, AccountModel[]>();

function mapAccountDto(dto: AsoAccountDto): AccountModel {
  return {
    id: dto.id,
    alias: dto.alias,
    type: dto.type,
    maskedNumber: maskAccountNumber(dto.maskedNumber),
    balance: dto.balance,
    currency: dto.currency,
    country: dto.country,
  };
}

function mapTransactionDto(dto: AsoTransactionDto): TransactionModel {
  return {
    id: dto.id,
    accountId: dto.accountId,
    concept: dto.concept,
    category: dto.category,
    amount: dto.amount,
    direction: dto.direction,
    dateIso: dto.dateIso,
  };
}

export const glomoAccountsDm = {
  async fetchAccounts(country: CountryCode, forceRefresh = false): Promise<AccountModel[]> {
    const cached = accountsCache.get(country);
    if (cached && !forceRefresh) {
      safePublish(CH_ACCOUNTS, cached);
      return cached;
    }

    const { payload } = await asoRequest<AsoAccountDto[]>('/aso/v1/accounts', {
      method: 'GET',
      country,
    });

    const models = payload.data.map(mapAccountDto);
    accountsCache.set(country, models);
    safePublish(CH_ACCOUNTS, models);
    return models;
  },

  async fetchTransactions(accountId: string, country: CountryCode): Promise<TransactionModel[]> {
    const safeId = encodeURIComponent(accountId);
    const { payload } = await asoRequest<AsoTransactionDto[]>(
      `/aso/v1/accounts/${safeId}/transactions`,
      {
        method: 'GET',
        country,
      },
    );
    return payload.data.map(mapTransactionDto);
  },

  clearCache(): void {
    accountsCache.clear();
  },
};
