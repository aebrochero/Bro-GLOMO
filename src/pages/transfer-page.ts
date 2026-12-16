import { LitElement, css, html, type PropertyValues } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { PageController } from '@open-cells/page-controller';
import { t, updateWhenLocaleResourcesChange } from '@open-cells/localize';
import { nativeBridge } from '../bridge/native-bridge.js';
import { glomoAccountsDm } from '../components/dm/glomo-accounts-dm.js';
import { glomoTransfersDm, type TransferReceipt } from '../components/dm/glomo-transfers-dm.js';
import {
  CH_ACCOUNTS,
  CH_COUNTRY_CONFIG,
  notifyToast,
  unwrapChannelValue,
  type AccountModel,
} from '../config/channels.js';
import { COUNTRIES, formatMoney, type CountryConfig } from '../config/countries.js';
import { animateEnter } from '../utils/motion.js';
import '../components/ui/glomo-button-ui.js';

@customElement('transfer-page')
export class TransferPage extends LitElement {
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
      gap: 12px;
    }

    .top {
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

    h1 {
      margin: 0;
      font-size: 1.05rem;
    }

    .steps {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      font-size: 0.75rem;
    }

    .step {
      padding: 6px;
      border-radius: 6px;
      text-align: center;
      background: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      font-weight: 600;
    }

    .step[data-active='true'] {
      background: #ffffff;
      color: var(--glomo-navy, #072146);
    }

    .card {
      margin: 16px;
      padding: 18px;
      background: var(--glomo-surface, #ffffff);
      border-radius: var(--glomo-radius-md, 12px);
      border: 1px solid var(--glomo-border, #e2e8f0);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    label {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--glomo-text-muted, #475569);
    }

    select,
    input {
      min-height: 44px;
      padding: 10px 12px;
      border-radius: var(--glomo-radius-sm, 8px);
      border: 1px solid var(--glomo-border, #e2e8f0);
      font-size: 0.95rem;
      font-family: inherit;
      background: #ffffff;
      color: var(--glomo-text, #0f172a);
    }

    .hint {
      margin: 0;
      font-size: 0.76rem;
      color: var(--glomo-text-muted, #475569);
    }

    .error {
      margin: 0;
      font-size: 0.82rem;
      color: var(--glomo-danger, #b91c1c);
    }

    .summary {
      padding: 12px;
      border-radius: var(--glomo-radius-sm, 8px);
      background: var(--glomo-bg, #f4f6f9);
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 0.88rem;
    }

    .sum-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }

    .sum-val {
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--glomo-navy, #072146);
    }

    .receipt-badge {
      padding: 10px 12px;
      border-radius: var(--glomo-radius-sm, 8px);
      background: var(--glomo-success-bg, #dcfce7);
      color: var(--glomo-success, #15803d);
      font-weight: 700;
      text-align: center;
    }
  `;

  private pageController = new PageController(this);

  @state() private step: 1 | 2 | 3 = 1;
  @state() private country: CountryConfig = COUNTRIES.CO;
  @state() private accounts: AccountModel[] = [];
  @state() private sourceAccountId = '';
  @state() private destinationAlias = '@maria.breb';
  @state() private amountRaw = '250000';
  @state() private errorMessage = '';
  @state() private submitting = false;
  @state() private receipt: TransferReceipt | null = null;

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
      if (Array.isArray(list)) {
        this.accounts = list;
        if (!this.sourceAccountId && list.length > 0) {
          this.sourceAccountId = list[0].id;
        }
      }
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.pageController.unsubscribe([CH_COUNTRY_CONFIG, CH_ACCOUNTS]);
  }

  async onPageEnter(): Promise<void> {
    this.step = 1;
    this.receipt = null;
    this.errorMessage = '';
    const list = await glomoAccountsDm.fetchAccounts(this.country.code);
    if (list.length > 0) {
      this.sourceAccountId = list[0].id;
    }
  }

  protected updated(changed: PropertyValues): void {
    if (changed.has('step')) {
      animateEnter(this.shadowRoot?.querySelector('.card'));
    }
  }

  private get selectedAccount(): AccountModel | undefined {
    return this.accounts.find((a) => a.id === this.sourceAccountId);
  }

  private handleNextStep(event: Event): void {
    event.preventDefault();
    const amount = Number(this.amountRaw);
    const check = glomoTransfersDm.validateTransfer(
      {
        sourceAccountId: this.sourceAccountId,
        destinationAlias: this.destinationAlias,
        amount,
      },
      this.selectedAccount,
      this.country,
    );

    if (!check.valid) {
      this.errorMessage = check.error ?? 'Datos inválidos';
      return;
    }
    this.errorMessage = '';
    this.step = 2;
  }

  private async handleConfirmBiometric(): Promise<void> {
    const amount = Number(this.amountRaw);
    const reason = `Transferir ${formatMoney(amount, this.country)} a ${this.destinationAlias.trim()}`;
    const bio = await nativeBridge.authenticateBiometric(reason);

    if (!bio.verified) {
      await nativeBridge.triggerHaptic('warning');
      notifyToast(
        'warning',
        t('toast.biometricRejected') ?? 'Validación biométrica cancelada. Operación no ejecutada.',
      );
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    try {
      this.receipt = await glomoTransfersDm.executeTransfer(
        {
          sourceAccountId: this.sourceAccountId,
          destinationAlias: this.destinationAlias,
          amount,
        },
        this.country,
      );
      await nativeBridge.triggerHaptic('success');
      this.step = 3;
    } catch (err) {
      await nativeBridge.triggerHaptic('error');
      this.errorMessage = err instanceof Error ? err.message : 'Error al ejecutar transferencia';
    } finally {
      this.submitting = false;
    }
  }

  private async handleShareReceipt(): Promise<void> {
    if (!this.receipt) return;
    const res = await nativeBridge.shareReceipt({
      reference: this.receipt.reference,
      amountFormatted: formatMoney(this.receipt.amount, this.country),
      recipient: this.receipt.destinationAlias,
    });
    if (res.shared) {
      notifyToast('success', `Comprobante ${this.receipt.reference} compartido (${res.channel})`);
    }
  }

  render() {
    const amountNum = Number(this.amountRaw) || 0;
    const limitFormatted = formatMoney(this.country.maxTransferLimit, this.country);

    return html`
      <header class="header">
        <div class="top">
          <button
            type="button"
            class="back-btn"
            @click=${() => this.pageController.navigate('dashboard')}
          >
            ← ${t('detail.back') ?? 'Volver'}
          </button>
          <h1>${t('transfer.title') ?? 'Nueva Transferencia'}</h1>
          <span>${this.country.code}</span>
        </div>
        <div class="steps">
          <div class="step" data-active=${this.step === 1}>${t('transfer.step1') ?? '1. Datos'}</div>
          <div class="step" data-active=${this.step === 2}>
            ${t('transfer.step2') ?? '2. Biometría'}
          </div>
          <div class="step" data-active=${this.step === 3}>
            ${t('transfer.step3') ?? '3. Comprobante'}
          </div>
        </div>
      </header>

      ${this.step === 1
        ? html`
            <form class="card" @submit=${this.handleNextStep}>
              <div class="field">
                <label for="src-account">${t('transfer.sourceAccount') ?? 'Cuenta origen'}</label>
                <select
                  id="src-account"
                  .value=${this.sourceAccountId}
                  @change=${(e: Event) => {
                    this.sourceAccountId = (e.target as HTMLSelectElement).value;
                  }}
                >
                  ${this.accounts.map(
                    (a) => html`
                      <option value=${a.id}>
                        ${a.alias} (${a.maskedNumber}) · ${formatMoney(a.balance, this.country)}
                      </option>
                    `,
                  )}
                </select>
              </div>

              <div class="field">
                <label for="dest-alias">${t('transfer.recipient') ?? 'Destinatario'}</label>
                <input
                  id="dest-alias"
                  type="text"
                  placeholder=${this.country.defaultAliasPlaceholder}
                  .value=${this.destinationAlias}
                  @input=${(e: InputEvent) => {
                    this.destinationAlias = (e.target as HTMLInputElement).value;
                  }}
                  required
                />
              </div>

              <div class="field">
                <label for="tx-amount">
                  ${t('transfer.amount') ?? 'Monto'} (${this.country.currency})
                </label>
                <input
                  id="tx-amount"
                  type="number"
                  step="any"
                  .value=${this.amountRaw}
                  @input=${(e: InputEvent) => {
                    this.amountRaw = (e.target as HTMLInputElement).value;
                  }}
                  required
                />
                <p class="hint">
                  ${t('transfer.maxLimit', { limit: limitFormatted }) ??
                  `Límite máximo: ${limitFormatted}`}
                </p>
              </div>

              ${this.errorMessage ? html`<p class="error" role="alert">${this.errorMessage}</p>` : null}

              <glomo-button-ui
                type="submit"
                variant="primary"
                fullWidth
                @click=${this.handleNextStep}
              >
                ${t('transfer.continue') ?? 'Continuar'}
              </glomo-button-ui>
            </form>
          `
        : null}

      ${this.step === 2
        ? html`
            <div class="card">
              <h2 style="margin:0;font-size:1rem;color:var(--glomo-navy)">
                ${t('transfer.confirmTitle') ?? 'Confirma tu operación'}
              </h2>
              <div class="summary">
                <div class="sum-row">
                  <span>${t('transfer.sourceAccount') ?? 'Origen'}</span>
                  <span class="sum-val">${this.selectedAccount?.maskedNumber ?? ''}</span>
                </div>
                <div class="sum-row">
                  <span>${t('transfer.recipient') ?? 'Destinatario'}</span>
                  <span class="sum-val">${this.destinationAlias}</span>
                </div>
                <div class="sum-row">
                  <span>${t('transfer.amount') ?? 'Monto'}</span>
                  <span class="sum-val">${formatMoney(amountNum, this.country)}</span>
                </div>
              </div>

              ${this.errorMessage ? html`<p class="error" role="alert">${this.errorMessage}</p>` : null}

              <glomo-button-ui
                variant="primary"
                fullWidth
                ?loading=${this.submitting}
                @click=${this.handleConfirmBiometric}
              >
                ${t('transfer.confirmBiometric') ?? 'Confirmar con Biometría'}
              </glomo-button-ui>
              <glomo-button-ui
                variant="secondary"
                fullWidth
                ?disabled=${this.submitting}
                @click=${() => {
                  this.step = 1;
                }}
              >
                ${t('transfer.backEdit') ?? 'Editar datos'}
              </glomo-button-ui>
            </div>
          `
        : null}

      ${this.step === 3 && this.receipt
        ? html`
            <div class="card">
              <div class="receipt-badge" data-testid="transfer-receipt">
                ${t('transfer.receiptTitle') ?? 'Transferencia exitosa'}
              </div>
              <div class="summary">
                <div class="sum-row">
                  <span>${t('transfer.reference') ?? 'Referencia'}</span>
                  <span class="sum-val">${this.receipt.reference}</span>
                </div>
                <div class="sum-row">
                  <span>${t('transfer.recipient') ?? 'Destinatario'}</span>
                  <span class="sum-val">${this.receipt.destinationAlias}</span>
                </div>
                <div class="sum-row">
                  <span>${t('transfer.amount') ?? 'Monto'}</span>
                  <span class="sum-val">${formatMoney(this.receipt.amount, this.country)}</span>
                </div>
                <div class="sum-row">
                  <span>${t('transfer.newBalance') ?? 'Nuevo saldo'}</span>
                  <span class="sum-val">${formatMoney(this.receipt.newBalance, this.country)}</span>
                </div>
              </div>

              <glomo-button-ui variant="secondary" fullWidth @click=${this.handleShareReceipt}>
                ${t('transfer.share') ?? 'Compartir comprobante'}
              </glomo-button-ui>
              <glomo-button-ui
                variant="primary"
                fullWidth
                @click=${() => this.pageController.navigate('dashboard')}
              >
                ${t('transfer.done') ?? 'Volver a Posición Global'}
              </glomo-button-ui>
            </div>
          `
        : null}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'transfer-page': TransferPage;
  }
}
