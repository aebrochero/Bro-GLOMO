import { setLang } from '@open-cells/localize';
import {
  CH_ACCOUNTS,
  CH_COUNTRY_CONFIG,
  CH_SESSION,
  safePublish,
  type SessionState,
} from '../../config/channels.js';
import { COUNTRIES, type CountryCode } from '../../config/countries.js';
import { clearSessionToken, setSessionToken } from '../../security/session-vault.js';
import { asoRequest } from './aso-client.js';
import { glomoAccountsDm } from './glomo-accounts-dm.js';

interface TsecLoginDto {
  userId: string;
  holderName: string;
  country: CountryCode;
  expiresAt: number;
}

export interface LoginInput {
  documentId: string;
  country: CountryCode;
  authMethod: 'credentials' | 'biometric';
}

export const glomoAuthDm = {
  async login(input: LoginInput): Promise<SessionState> {
    const { payload, headers } = await asoRequest<TsecLoginDto>('/aso/v1/security/tsec', {
      method: 'POST',
      country: input.country,
      skipAuth: true,
      body: {
        documentId: input.documentId.trim(),
        country: input.country,
        authMethod: input.authMethod,
      },
    });

    const tsec = headers.get('tsec');
    if (!tsec) {
      throw new Error('Missing tsec header from ASO security endpoint');
    }

    setSessionToken(tsec, payload.data.expiresAt);
    this.applyCountryContext(input.country);

    const session: SessionState = {
      authenticated: true,
      userId: payload.data.userId,
      holderName: payload.data.holderName,
      country: input.country,
      expiresAt: payload.data.expiresAt,
    };
    safePublish(CH_SESSION, session);
    return session;
  },

  applyCountryContext(country: CountryCode): void {
    const config = COUNTRIES[country];
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.country = country;
    }
    setLang(config.locale);
    safePublish(CH_COUNTRY_CONFIG, config);
  },

  async switchCountry(country: CountryCode, currentSession: SessionState | null): Promise<void> {
    this.applyCountryContext(country);
    if (currentSession?.authenticated) {
      safePublish<SessionState>(CH_SESSION, {
        ...currentSession,
        country,
      });
      await glomoAccountsDm.fetchAccounts(country, true);
    }
  },

  async logout(country: CountryCode): Promise<void> {
    try {
      await asoRequest('/aso/v1/security/logout', {
        method: 'POST',
        country,
      });
    } catch {
      // Clear local session even if server session already expired
    } finally {
      clearSessionToken();
      glomoAccountsDm.clearCache();
      safePublish(CH_ACCOUNTS, []);
      safePublish<SessionState>(CH_SESSION, {
        authenticated: false,
        userId: '',
        holderName: '',
        country,
        expiresAt: 0,
      });
    }
  },
};
