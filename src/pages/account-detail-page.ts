import { LitElement, css, html, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { PageController } from '@open-cells/page-controller';
import { t, updateWhenLocaleResourcesChange } from '@open-cells/localize';
import { glomoAccountsDm } from '../components/dm/glomo-accounts-dm.js';
import {
  CH_ACCOUNTS,
  CH_COUNTRY_CONFIG,
  unwrapChannelValue,
  type AccountModel,
  type TransactionModel,
} from '../config/channels.js';
import { COUNTRIES, formatMoney, type CountryConfig } from '../config/countries.js';
import { animateStagger } from '../utils/motion.js';
import '../components/ui/glomo-button-ui.js';
import '../components/ui/glomo-transaction-item-ui.js';

@customElement('account-detail-page')
export class AccountDetailPage extends LitElement {
  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      background: var(--glomo-bg, #f4f6f9);
    }

    .header {
      background: var(--glomo-navy, #072146);
      color: #ffffff;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .nav-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .back-btn {
      background: transparent;
      border: 1px solid rgba(255, 255, 255, 0.28);
      color: #ffffff;
      border-radius: 6px;
      padding: 6px 10px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }

    .acc-name {
      font-size: 1rem;
      font-weight: 600;
    }

    .acc-balance {
      font-size: 1.5rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .body {
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .filters {
      display: flex;
      gap: 8px;
    }

    .filter-btn {
      flex: 1;
      min-height: 36px;
      border-radius: 999px;
      border: 1px solid var(--glomo-border, #e2e8f0);
      background: var(--glomo-surface, #ffffff);
      color: var(--glomo-text, #0f172a);
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }

    .filter-btn[data-active='true'] {
      background: var(--glomo-navy, #072146);
      color: #ffffff;
      border-color: var(--glomo-navy, #072146);
    }

    .tx-card {
      background: var(--glomo-surface, #ffffff);
      border: 1px solid var(--glomo-border, #e2e8f0);
      border-radius: var(--glomo-radius-md, 12px);
      padding: 4px 14px;
    }

    .empty {
      padding: 20px 0;
      text-align: center;
      font-size: 0.85rem;
      color: var(--glomo-text-muted, #475569);
    }
  `;

  private pageController = new PageController(this);

  @property({ type: Object }) params: Record<string, string> = {};
  @state() private country: CountryConfig = COUNTRIES.CO;
  @state() private account: AccountModel | null = null;
  @state() private transactions: TransactionModel[] = [];
  @state() private filter: 'all' | 'credit' | 'debit' = 'all';

  constructor() {
    super();
    updateWhenLocaleResourcesChange(this);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.pageController.subscribe(CH_COUNTRY_CONFIG, (p: unknown) => {
      const cfg = unwrapChannelValue<CountryConfig>(p);
      if (cfg?.code) this.country = cfg;
    });
    this.pageController.subscribe(CH_ACCOUNTS, (p: unknown) => {
      const list = unwrapChannelValue<AccountModel[]>(p);
      if (Array.isArray(list) && this.params.id) {
        this.account = list.find((a) => a.id === this.params.id) ?? null;
      }
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.pageController.unsubscribe([CH_COUNTRY_CONFIG, CH_ACCOUNTS]);
  }

  async onPageEnter(): Promise<void> {
    const id = this.params.id;
    if (!id) return;
    const accounts = await glomoAccountsDm.fetchAccounts(this.country.code);
    this.account = accounts.find((a) => a.id === id) ?? null;
    this.transactions = await glomoAccountsDm.fetchTransactions(id, this.country.code);
  }

  protected updated(changed: PropertyValues): void {
    if (changed.has('transactions') || changed.has('filter')) {
      animateStagger(this.shadowRoot?.querySelectorAll('glomo-transaction-item-ui'));
    }
  }

  render() {
    const filtered =
      this.filter === 'all'
        ? this.transactions
        : this.transactions.filter((tx) => tx.direction === this.filter);

    return html`
      <header class="header">
        <div class="nav-row">
          <button
            type="button"
            class="back-btn"
            @click=${() => this.pageController.navigate('dashboard')}
          >
            ← ${t('detail.back') ?? 'Volver'}
          </button>
          <span>${this.account?.maskedNumber ?? ''}</span>
        </div>
        <div class="acc-name">${this.account?.alias ?? ''}</div>
        <div class="acc-balance">
          ${this.account ? formatMoney(this.account.balance, this.country) : ''}
        </div>
      </header>

      <section class="body">
        <glomo-button-ui
          variant="primary"
          fullWidth
          @click=${() => this.pageController.navigate('transfer')}
        >
          ${t('detail.transferFrom') ?? 'Transferir desde aquí'}
        </glomo-button-ui>

        <div class="filters" role="group" aria-label=${t('detail.movements') ?? 'Movimientos'}>
          <button
            type="button"
            class="filter-btn"
            data-active=${this.filter === 'all'}
            @click=${() => {
              this.filter = 'all';
            }}
          >
            ${t('detail.filterAll') ?? 'Todos'}
          </button>
          <button
            type="button"
            class="filter-btn"
            data-active=${this.filter === 'credit'}
            @click=${() => {
              this.filter = 'credit';
            }}
          >
            ${t('detail.filterCredit') ?? 'Ingresos'}
          </button>
          <button
            type="button"
            class="filter-btn"
            data-active=${this.filter === 'debit'}
            @click=${() => {
              this.filter = 'debit';
            }}
          >
            ${t('detail.filterDebit') ?? 'Egresos'}
          </button>
        </div>

        <div class="tx-card">
          ${filtered.length === 0
            ? html`<p class="empty">${t('detail.empty') ?? 'Sin movimientos.'}</p>`
            : filtered.map(
                (tx) => html`
                  <glomo-transaction-item-ui
                    .transaction=${tx}
                    .country=${this.country.code}
                  ></glomo-transaction-item-ui>
                `,
              )}
        </div>
      </section>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'account-detail-page': AccountDetailPage;
  }
}
