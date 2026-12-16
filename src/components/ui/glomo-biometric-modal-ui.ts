import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { t, updateWhenLocaleResourcesChange } from '@open-cells/localize';
import { registerBiometricSimulator, type BiometricResult } from '../../bridge/native-bridge.js';
import { animateModalIn } from '../../utils/motion.js';
import './glomo-button-ui.js';

/**
 * Accessible Native Bridge biometric simulator dialog.
 * @element glomo-biometric-modal-ui
 */
@customElement('glomo-biometric-modal-ui')
export class GlomoBiometricModalUi extends LitElement {
  static styles = css`
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 900;
      background: rgba(7, 33, 70, 0.56);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    .dialog {
      width: 100%;
      max-width: 340px;
      background: var(--glomo-surface, #ffffff);
      border-radius: var(--glomo-radius-lg, 16px);
      padding: 20px;
      box-shadow: var(--glomo-shadow-md, 0 8px 24px rgba(7, 33, 70, 0.18));
      border: 1px solid var(--glomo-border, #e2e8f0);
      display: flex;
      flex-direction: column;
      gap: 12px;
      text-align: center;
    }

    .icon-wrap {
      width: 52px;
      height: 52px;
      margin: 0 auto;
      border-radius: 50%;
      background: var(--glomo-surface-muted, #eef2f6);
      color: var(--glomo-primary, #1464a5);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    h2 {
      margin: 0;
      font-size: 1.05rem;
      color: var(--glomo-navy, #072146);
    }

    .subtitle {
      margin: 0;
      font-size: 0.78rem;
      color: var(--glomo-text-muted, #475569);
    }

    .reason {
      margin: 4px 0;
      padding: 10px 12px;
      background: var(--glomo-bg, #f4f6f9);
      border-radius: var(--glomo-radius-sm, 8px);
      font-size: 0.85rem;
      color: var(--glomo-text, #0f172a);
    }

    .actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 4px;
    }
  `;

  @state() private open = false;
  @state() private reason = '';
  private pendingResolve: ((result: BiometricResult) => void) | null = null;

  constructor() {
    super();
    updateWhenLocaleResourcesChange(this);
  }

  connectedCallback(): void {
    super.connectedCallback();
    registerBiometricSimulator((reason) => this.prompt(reason));
    window.addEventListener('keydown', this.handleKeyDown);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('keydown', this.handleKeyDown);
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (this.open && event.key === 'Escape') {
      this.resolve(false, 'cancelled');
    }
  };

  async prompt(reason: string): Promise<BiometricResult> {
    this.reason = reason;
    this.open = true;
    await this.updateComplete;
    animateModalIn(
      this.shadowRoot?.querySelector('.dialog'),
      this.shadowRoot?.querySelector('.backdrop'),
    );
    const approveBtn = this.shadowRoot?.querySelector<HTMLElement>('[data-action="approve"]');
    approveBtn?.focus();

    return new Promise((resolve) => {
      this.pendingResolve = resolve;
    });
  }

  private resolve(verified: boolean, method: BiometricResult['method']): void {
    this.open = false;
    const cb = this.pendingResolve;
    this.pendingResolve = null;
    if (cb) {
      cb({ verified, method });
    }
  }

  render() {
    if (!this.open) return null;
    return html`
      <div class="backdrop">
        <div
          class="dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bio-title"
          aria-describedby="bio-reason"
        >
          <div class="icon-wrap" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M12 11c0-1.1.9-2 2-2s2 .9 2 2v3c0 2.2-1.8 4-4 4s-4-1.8-4-4v-3c0-2.2 1.8-4 4-4" stroke-linecap="round"/>
              <path d="M6 11c0-3.3 2.7-6 6-6s6 2.7 6 6v2" stroke-linecap="round"/>
              <path d="M12 14v2" stroke-linecap="round"/>
            </svg>
          </div>
          <h2 id="bio-title">${t('biometric.title') ?? 'Validación Biométrica'}</h2>
          <p class="subtitle">${t('biometric.subtitle') ?? 'Simulador Native Bridge'}</p>
          <p id="bio-reason" class="reason">${this.reason}</p>
          <div class="actions">
            <glomo-button-ui
              data-action="approve"
              variant="primary"
              fullWidth
              @click=${() => this.resolve(true, 'faceId')}
            >
              ${t('biometric.approve') ?? 'Aprobar Biometría'}
            </glomo-button-ui>
            <glomo-button-ui
              data-action="reject"
              variant="secondary"
              fullWidth
              @click=${() => this.resolve(false, 'cancelled')}
            >
              ${t('biometric.reject') ?? 'Simular Rechazo'}
            </glomo-button-ui>
          </div>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'glomo-biometric-modal-ui': GlomoBiometricModalUi;
  }
}
