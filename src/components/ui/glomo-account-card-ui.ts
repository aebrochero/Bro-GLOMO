import { LitElement, css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { AccountModel } from '../../config/channels.js';
import { COUNTRIES, formatMoney } from '../../config/countries.js';

/**
 * Presentational account card component.
 * @element glomo-account-card-ui
 * @fires account-selected - Dispatched when the user activates the card ({ detail: { accountId } })
 * @csspart card - Interactive card button
 */
@customElement('glomo-account-card-ui')
export class GlomoAccountCardUi extends LitElement {
  static styles = css`
    :host {
      display: block;
    }

    .card {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 16px;
      background: var(--glomo-surface, #ffffff);
      border: 1px solid var(--glomo-border, #e2e8f0);
      border-radius: var(--glomo-radius-md, 12px);
      box-shadow: var(--glomo-shadow-sm, 0 1px 2px rgba(7, 33, 70, 0.06));
      cursor: pointer;
      text-align: left;
      font-family: inherit;
      color: var(--glomo-text, #0f172a);
      transition: border-color 140ms ease, transform 120ms ease;
    }

    .card:hover {
      border-color: var(--glomo-primary, #1464a5);
    }

    .card:focus-visible {
      outline: 2px solid var(--glomo-primary, #1464a5);
      outline-offset: 2px;
    }

    .meta {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .alias {
      font-size: 0.9375rem;
      font-weight: 600;
      color: var(--glomo-navy, #072146);
    }

    .sub {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.8125rem;
      color: var(--glomo-text-muted, #475569);
      font-variant-numeric: tabular-nums;
    }

    .badge {
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--glomo-surface-muted, #eef2f6);
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--glomo-navy, #072146);
    }

    .right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .balance {
      font-size: 1rem;
      font-weight: 700;
      color: var(--glomo-navy, #072146);
      font-variant-numeric: tabular-nums;
    }

    .chevron {
      color: var(--glomo-text-muted, #475569);
    }
  `;

  @property({ type: Object }) account: AccountModel | null = null;
  @property({ type: Boolean }) privacyMode = false;
  @property({ type: String }) typeLabel = '';

  private handleSelect(): void {
    if (!this.account) return;
    this.dispatchEvent(
      new CustomEvent('account-selected', {
        bubbles: true,
        composed: true,
        detail: { accountId: this.account.id },
      }),
    );
  }

  render() {
    if (!this.account) return null;
    const countryCfg = COUNTRIES[this.account.country];
    const formatted = this.privacyMode
      ? '••••••'
      : formatMoney(this.account.balance, countryCfg);

    return html`
      <button
        part="card"
        type="button"
        class="card"
        @click=${this.handleSelect}
      >
        <div class="meta">
          <span class="alias">${this.account.alias}</span>
          <span class="sub">
            <span class="badge">${this.typeLabel || this.account.type}</span>
            <span>${this.account.maskedNumber}</span>
          </span>
        </div>
        <div class="right">
          <span class="balance">${formatted}</span>
          <svg
            class="chevron"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'glomo-account-card-ui': GlomoAccountCardUi;
  }
}
