import { LitElement, css, html, type PropertyValues } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { PageController } from '@open-cells/page-controller';
import { t, updateWhenLocaleResourcesChange } from '@open-cells/localize';
import { glomoAccountsDm } from '../components/dm/glomo-accounts-dm.js';
import { glomoAuthDm } from '../components/dm/glomo-auth-dm.js';
import {
  CH_ACCOUNTS,
  CH_COUNTRY_CONFIG,
  CH_SESSION,
  notifyToast,
  unwrapChannelValue,
  type AccountModel,
  type SessionState,
} from '../config/channels.js';
import { COUNTRIES, COUNTRY_LIST, formatMoney, type CountryCode, type CountryConfig } from '../config/countries.js';
import { animateBalancePulse, animateStagger } from '../utils/motion.js';
import '../components/ui/glomo-account-card-ui.js';
import '../components/ui/glomo-button-ui.js';

@customElement('dashboard-page')
export class DashboardPage extends LitElement {
  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      background: var(--glomo-bg, #f4f6f9);
    }

    .topbar {
      background: var(--glomo-navy, #072146);
      color: #ffffff;
      padding: 16px 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .greeting {
      font-size: 0.95rem;
      font-weight: 600;
    }

    .top-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .chip-btn {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 0.74rem;
      font-weight: 600;
      cursor: pointer;
    }

    .chip-btn[data-active='true'] {
      background: #ffffff;
      color: var(--glomo-navy, #072146);
    }

    .hero-balance {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .hero-label {
      font-size: 0.78rem;
      color: #cbd5e1;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .hero-amount {
      font-size: 1.75rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
    }

    .content {
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .quick-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .feature-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 10px 12px;
      border-radius: var(--glomo-radius-sm, 8px);
      border: 1px solid var(--glomo-country-accent, #028484);
      background: var(--glomo-surface, #ffffff);
      color: var(--glomo-country-accent, #028484);
      font-family: inherit;
      font-size: 0.875rem;
      font-weight: 600;
      cursor: pointer;
    }

    .section-title {
      margin: 0;
      font-size: 0.85rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--glomo-text-muted, #475569);
    }

    .accounts {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .author-badge {
      margin-top: auto;
      padding: 12px 16px;
      text-align: center;
      font-size: 0.72rem;
      color: var(--glomo-text-muted, #475569);
    }
  `;

  private pageController = new PageController(this);

  @state() private session: SessionState | null = null;
  @state() private country: CountryConfig = COUNTRIES.CO;
  @state() private accounts: AccountModel[] = [];
  @state() private privacyMode = false;

  constructor() {
    super();
    updateWhenLocaleResourcesChange(this);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.pageController.subscribe(CH_SESSION, (p: unknown) => {
      this.session = unwrapChannelValue<SessionState>(p);
    });
    this.pageController.subscribe(CH_COUNTRY_CONFIG, (p: unknown) => {
      const cfg = unwrapChannelValue<CountryConfig>(p);
      if (cfg?.code) this.country = cfg;
    });
    this.pageController.subscribe(CH_ACCOUNTS, (p: unknown) => {
      const list = unwrapChannelValue<AccountModel[]>(p);
      if (Array.isArray(list)) this.accounts = list;
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.pageController.unsubscribe([CH_SESSION, CH_COUNTRY_CONFIG, CH_ACCOUNTS]);
  }

  async onPageEnter(): Promise<void> {
    await glomoAccountsDm.fetchAccounts(this.country.code);
  }

  protected updated(changed: PropertyValues): void {
    if (changed.has('accounts') || changed.has('country')) {
      animateBalancePulse(this.shadowRoot?.querySelector('[data-testid="total-balance"]'));
      animateStagger(this.shadowRoot?.querySelectorAll('glomo-account-card-ui'));
    }
  }

  private async handleCountrySwitch(code: CountryCode): Promise<void> {
    await glomoAuthDm.switchCountry(code, this.session);
  }

  private async handleLogout(): Promise<void> {
    await glomoAuthDm.logout(this.country.code);
    this.pageController.navigate('login');
  }

  private handleFeatureAction(): void {
    notifyToast(
      'info',
      t('toast.featureReady', {
        feature: this.country.instantPayFeature.label,
        country: this.country.name,
      }) ?? `${this.country.instantPayFeature.label} activo para ${this.country.name}`,
    );
  }

  render() {
    const total = this.accounts.reduce((sum, acc) => sum + acc.balance, 0);
    const totalFormatted = this.privacyMode ? '••••••••' : formatMoney(total, this.country);

    return html`
      <header class="topbar">
        <div class="top-row">
          <span class="greeting">
            ${t('dashboard.greeting', { name: this.session?.holderName || 'Andrés Brochero' }) ??
            `Hola, ${this.session?.holderName || 'Andrés Brochero'}`}
          </span>
          <div class="top-actions">
            ${COUNTRY_LIST.map(
              (c) => html`
                <button
                  type="button"
                  class="chip-btn"
                  data-switch-country=${c.code}
                  data-active=${this.country.code === c.code}
                  @click=${() => this.handleCountrySwitch(c.code)}
                >
                  ${c.code}
                </button>
              `,
            )}
            <button type="button" class="chip-btn" @click=${this.handleLogout}>
              ${t('dashboard.logout') ?? 'Salir'}
            </button>
          </div>
        </div>

        <div class="hero-balance">
          <div class="hero-label">
            <span>${t('dashboard.totalBalance') ?? 'Posición Global Consolidada'}</span>
            <button
              type="button"
              class="chip-btn"
              @click=${() => {
                this.privacyMode = !this.privacyMode;
              }}
            >
              ${this.privacyMode
                ? (t('dashboard.privacyShow') ?? 'Mostrar')
                : (t('dashboard.privacyHide') ?? 'Ocultar')}
            </button>
          </div>
          <div class="hero-amount" data-testid="total-balance">${totalFormatted}</div>
        </div>
      </header>

      <section class="content">
        <div class="quick-actions">
          <glomo-button-ui
            variant="primary"
            fullWidth
            @click=${() => this.pageController.navigate('transfer')}
          >
            ${t('dashboard.transfer') ?? 'Transferir'}
          </glomo-button-ui>
          <button
            type="button"
            class="feature-pill"
            data-testid="instant-pay-flag"
            @click=${this.handleFeatureAction}
          >
            ${this.country.instantPayFeature.label}
          </button>
        </div>

        <h2 class="section-title">${t('dashboard.accountsTitle') ?? 'Tus cuentas'}</h2>

        <div class="accounts">
          ${this.accounts.map(
            (account) => html`
              <glomo-account-card-ui
                .account=${account}
                .privacyMode=${this.privacyMode}
                .typeLabel=${account.type === 'checking'
                  ? (t('account.checking') ?? 'Corriente')
                  : (t('account.savings') ?? 'Ahorros')}
                @account-selected=${(e: CustomEvent<{ accountId: string }>) => {
                  this.pageController.navigate('account-detail', { id: e.detail.accountId });
                }}
              ></glomo-account-card-ui>
            `,
          )}
        </div>
      </section>

      <div class="author-badge">Bro-GLOMO · Andrés Brochero</div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'dashboard-page': DashboardPage;
  }
}
