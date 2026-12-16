import { LitElement, css, html, type PropertyValues } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { ElementController } from '@open-cells/element-controller';
import { CH_TOAST, unwrapChannelValue, type ToastMessage } from '../../config/channels.js';
import { animateToastIn } from '../../utils/motion.js';

/**
 * Global toast notification banner subscribed to CH_TOAST.
 * @element glomo-toast-ui
 */
@customElement('glomo-toast-ui')
export class GlomoToastUi extends LitElement {
  static styles = css`
    .wrap {
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: 16px;
      z-index: 800;
      pointer-events: none;
    }

    .toast {
      pointer-events: auto;
      padding: 11px 14px;
      border-radius: var(--glomo-radius-sm, 8px);
      font-size: 0.85rem;
      font-weight: 500;
      box-shadow: var(--glomo-shadow-md, 0 8px 24px rgba(7, 33, 70, 0.16));
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: var(--glomo-navy, #072146);
      color: #ffffff;
    }

    .toast[data-kind='success'] {
      background: var(--glomo-success, #15803d);
    }

    .toast[data-kind='warning'] {
      background: var(--glomo-warning, #b45309);
    }

    .toast[data-kind='error'] {
      background: var(--glomo-danger, #b91c1c);
    }

    button {
      background: transparent;
      border: none;
      color: inherit;
      cursor: pointer;
      font-size: 1rem;
      line-height: 1;
      padding: 2px 6px;
    }
  `;

  private elementController = new ElementController(this);
  @state() private current: ToastMessage | null = null;
  private timer: number | undefined;

  connectedCallback(): void {
    super.connectedCallback();
    this.elementController.subscribe(CH_TOAST, (payload: unknown) => {
      const msg = unwrapChannelValue<ToastMessage | null>(payload);
      if (!msg?.text) return;
      this.current = msg;
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => {
        this.current = null;
      }, 4200);
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.clearTimeout(this.timer);
    this.elementController.unsubscribe(CH_TOAST);
  }

  protected updated(changed: PropertyValues): void {
    if (changed.has('current') && this.current) {
      animateToastIn(this.shadowRoot?.querySelector('.toast'));
    }
  }

  render() {
    if (!this.current) return null;
    return html`
      <div class="wrap" role="status" aria-live="polite">
        <div class="toast" data-kind=${this.current.kind}>
          <span>${this.current.text}</span>
          <button
            type="button"
            aria-label="Cerrar notificación"
            @click=${() => {
              this.current = null;
            }}
          >
            ×
          </button>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'glomo-toast-ui': GlomoToastUi;
  }
}
