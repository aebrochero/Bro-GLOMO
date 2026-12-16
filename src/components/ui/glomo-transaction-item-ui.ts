import { LitElement, css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { TransactionModel } from '../../config/channels.js';
import { COUNTRIES, formatMoney, type CountryCode } from '../../config/countries.js';

/**
 * Presentational transaction row component.
 * @element glomo-transaction-item-ui
 */
@customElement('glomo-transaction-item-ui')
export class GlomoTransactionItemUi extends LitElement {
  static styles = css`
    :host {
      display: block;
    }

    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 0;
      border-bottom: 1px solid var(--glomo-border, #e2e8f0);
    }

    .info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .concept {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--glomo-text, #0f172a);
    }

    .meta {
      font-size: 0.78rem;
      color: var(--glomo-text-muted, #475569);
    }

    .amount {
      flex-shrink: 0;
      font-size: 0.9375rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .credit {
      color: var(--glomo-success, #15803d);
    }

    .debit {
      color: var(--glomo-text, #0f172a);
    }
  `;

  @property({ type: Object }) transaction: TransactionModel | null = null;
  @property({ type: String }) country: CountryCode = 'CO';
  @property({ type: Boolean }) privacyMode = false;

  render() {
    if (!this.transaction) return null;
    const cfg = COUNTRIES[this.country];
    const sign = this.transaction.direction === 'credit' ? '+' : '-';
    const formatted = this.privacyMode
      ? '••••'
      : `${sign}${formatMoney(this.transaction.amount, cfg)}`;
    const dateText = new Date(this.transaction.dateIso).toLocaleDateString(cfg.locale, {
      day: '2-digit',
      month: 'short',
    });

    return html`
      <div class="row">
        <div class="info">
          <span class="concept">${this.transaction.concept}</span>
          <span class="meta">${this.transaction.category} · ${dateText}</span>
        </div>
        <span class="amount ${this.transaction.direction}">${formatted}</span>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'glomo-transaction-item-ui': GlomoTransactionItemUi;
  }
}
