import type { AccountModel } from '../../config/channels.js';
import { formatMoney, type CountryConfig } from '../../config/countries.js';
import type { AsoTransferReceiptDto } from '../../mocks/aso-data.js';
import { asoRequest } from './aso-client.js';
import { glomoAccountsDm } from './glomo-accounts-dm.js';

export interface TransferInput {
  sourceAccountId: string;
  destinationAlias: string;
  amount: number;
}

export interface TransferValidationResult {
  valid: boolean;
  error?: string;
}

export type TransferReceipt = AsoTransferReceiptDto;

export const glomoTransfersDm = {
  validateTransfer(
    input: TransferInput,
    account: AccountModel | undefined,
    country: CountryConfig,
  ): TransferValidationResult {
    if (!account) {
      return { valid: false, error: 'Selecciona una cuenta origen.' };
    }
    const alias = input.destinationAlias.trim();
    if (alias.length < 3 || alias.length > 64) {
      return { valid: false, error: 'Ingresa un destinatario válido (mín. 3 caracteres).' };
    }
    if (!Number.isFinite(input.amount) || input.amount < country.minTransferAmount) {
      return {
        valid: false,
        error: `El monto mínimo es ${formatMoney(country.minTransferAmount, country)}.`,
      };
    }
    if (input.amount > country.maxTransferLimit) {
      return {
        valid: false,
        error: `Supera el límite máximo de ${formatMoney(country.maxTransferLimit, country)}.`,
      };
    }
    if (input.amount > account.balance) {
      return { valid: false, error: 'Saldo insuficiente en la cuenta origen.' };
    }
    return { valid: true };
  },

  async executeTransfer(input: TransferInput, country: CountryConfig): Promise<TransferReceipt> {
    const idempotencyKey = crypto.randomUUID();

    const { payload } = await asoRequest<AsoTransferReceiptDto>('/aso/v1/transfers', {
      method: 'POST',
      country: country.code,
      idempotencyKey,
      body: {
        sourceAccountId: input.sourceAccountId,
        destinationAlias: input.destinationAlias.trim(),
        amount: input.amount,
      },
    });

    await glomoAccountsDm.fetchAccounts(country.code, true);
    return payload.data;
  },
};
