import { LitElement, css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';

/**
 * Accessible banking button component.
 * @element glomo-button-ui
 * @csspart button - Native button element
 */
@customElement('glomo-button-ui')
export class GlomoButtonUi extends LitElement {
  static styles = css`
    :host {
      display: inline-block;
    }

    :host([fullwidth]) {
      display: block;
      width: 100%;
    }

    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      min-height: 44px;
      padding: 10px 16px;
      border-radius: var(--glomo-radius-sm, 8px);
      border: 1px solid transparent;
      font-family: inherit;
      font-size: 0.9375rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease, opacity 140ms ease;
    }

    button:focus-visible {
      outline: 2px solid var(--glomo-primary, #1464a5);
      outline-offset: 2px;
    }

    button[data-variant='primary'] {
      background: var(--glomo-primary, #1464a5);
      color: #ffffff;
    }

    button[data-variant='primary']:hover:not(:disabled) {
      background: var(--glomo-primary-hover, #0f4e82);
    }

    button[data-variant='secondary'] {
      background: var(--glomo-surface, #ffffff);
      color: var(--glomo-navy, #072146);
      border-color: var(--glomo-border, #e2e8f0);
    }

    button[data-variant='secondary']:hover:not(:disabled) {
      background: var(--glomo-surface-muted, #eef2f6);
    }

    button[data-variant='ghost'] {
      background: transparent;
      color: var(--glomo-primary, #1464a5);
    }

    button[data-variant='ghost']:hover:not(:disabled) {
      background: rgba(20, 100, 165, 0.08);
    }

    button[data-variant='danger'] {
      background: var(--glomo-danger, #b91c1c);
      color: #ffffff;
    }

    button:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .spinner {
      width: 15px;
      height: 15px;
      border: 2px solid currentColor;
      border-top-color: transparent;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
  `;

  @property({ type: String }) variant: 'primary' | 'secondary' | 'ghost' | 'danger' = 'primary';
  @property({ type: Boolean }) disabled = false;
  @property({ type: Boolean }) loading = false;
  @property({ type: Boolean, reflect: true }) fullWidth = false;
  @property({ type: String }) type: 'button' | 'submit' = 'button';

  private handleClick(event: MouseEvent): void {
    if (this.disabled || this.loading) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (this.type === 'submit') {
      this.closest('form')?.requestSubmit();
    }
  }

  render() {
    const isBlocked = this.disabled || this.loading;
    return html`
      <button
        part="button"
        type=${this.type}
        data-variant=${this.variant}
        ?disabled=${isBlocked}
        aria-busy=${this.loading ? 'true' : 'false'}
        @click=${this.handleClick}
      >
        ${this.loading ? html`<span class="spinner" aria-hidden="true"></span>` : null}
        <slot></slot>
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'glomo-button-ui': GlomoButtonUi;
  }
}
