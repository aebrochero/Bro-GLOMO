export type CountryCode = 'CO' | 'MX' | 'ES';

export interface CountryConfig {
  code: CountryCode;
  name: string;
  locale: 'es-CO' | 'es-MX' | 'es-ES';
  currency: 'COP' | 'MXN' | 'EUR';
  maxTransferLimit: number;
  minTransferAmount: number;
  instantPayFeature: {
    key: 'breb' | 'codi' | 'bizum';
    label: string;
  };
  defaultAliasPlaceholder: string;
}

export const COUNTRIES: Record<CountryCode, CountryConfig> = {
  CO: {
    code: 'CO',
    name: 'Colombia',
    locale: 'es-CO',
    currency: 'COP',
    maxTransferLimit: 15_000_000,
    minTransferAmount: 1_000,
    instantPayFeature: {
      key: 'breb',
      label: 'Bre-B / Transfiya',
    },
    defaultAliasPlaceholder: '@llave.breb o celular',
  },
  MX: {
    code: 'MX',
    name: 'México',
    locale: 'es-MX',
    currency: 'MXN',
    maxTransferLimit: 80_000,
    minTransferAmount: 10,
    instantPayFeature: {
      key: 'codi',
      label: 'CoDi / DiMo',
    },
    defaultAliasPlaceholder: 'CLABE o celular 10 dígitos',
  },
  ES: {
    code: 'ES',
    name: 'España',
    locale: 'es-ES',
    currency: 'EUR',
    maxTransferLimit: 6_000,
    minTransferAmount: 1,
    instantPayFeature: {
      key: 'bizum',
      label: 'Bizum',
    },
    defaultAliasPlaceholder: 'IBAN ES o móvil Bizum',
  },
};

export const COUNTRY_LIST: CountryConfig[] = [COUNTRIES.CO, COUNTRIES.MX, COUNTRIES.ES];

export function isCountryCode(value: string): value is CountryCode {
  return value === 'CO' || value === 'MX' || value === 'ES';
}

export function formatMoney(amount: number, country: CountryConfig): string {
  return new Intl.NumberFormat(country.locale, {
    style: 'currency',
    currency: country.currency,
    maximumFractionDigits: country.currency === 'COP' ? 0 : 2,
  }).format(amount);
}
