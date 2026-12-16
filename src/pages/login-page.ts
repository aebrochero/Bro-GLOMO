import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { PageMixin } from '@open-cells/page-mixin';
import { setLang, t, updateWhenLocaleResourcesChange } from '@open-cells/localize';
import { nativeBridge } from '../bridge/native-bridge.js';
import { glomoAuthDm } from '../components/dm/glomo-auth-dm.js';
import { notifyToast } from '../config/channels.js';
import { COUNTRY_LIST, type CountryCode } from '../config/countries.js';
import { animateEnter } from '../utils/motion.js';
import '../components/ui/glomo-button-ui.js';

@customElement('login-page')
export class LoginPage extends PageMixin(LitElement) {
  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      background: var(--glomo-bg, #f4f6f9);
    }

    .hero {
      background: var(--glomo-navy, #072146);
      color: #ffffff;
      padding: 28px 20px 24px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .hero-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .brand {
      font-size: 1.25rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .lang-btn {
      background: rgba(255, 255, 255, 0.14);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.24);
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
    }

    .subtitle {
      font-size: 0.82rem;
      color: #cbd5e1;
      margin: 0;
    }

    .card {
      margin: -12px 16px 16px;
      padding: 20px;
      background: var(--glomo-surface, #ffffff);
      border-radius: var(--glomo-radius-lg, 16px);
      border: 1px solid var(--glomo-border, #e2e8f0);
      box-shadow: var(--glomo-shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    h1 {
      margin: 0;
      font-size: 1.2rem;
      color: var(--glomo-navy, #072146);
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

    .country-pills {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }

    .pill {
      min-height: 40px;
      border-radius: var(--glomo-radius-sm, 8px);
      border: 1px solid var(--glomo-border, #e2e8f0);
      background: var(--glomo-surface, #ffffff);
      color: var(--glomo-text, #0f172a);
      font-weight: 600;
      font-size: 0.82rem;
      cursor: pointer;
    }

    .pill[data-active='true'] {
      background: var(--glomo-navy, #072146);
      color: #ffffff;
      border-color: var(--glomo-navy, #072146);
    }

    input {
      min-height: 44px;
      padding: 10px 12px;
      border-radius: var(--glomo-radius-sm, 8px);
      border: 1px solid var(--glomo-border, #e2e8f0);
      font-size: 0.95rem;
      font-family: inherit;
      color: var(--glomo-text, #0f172a);
    }

    input:focus-visible {
      outline: 2px solid var(--glomo-primary, #1464a5);
      outline-offset: 1px;
    }

    .error {
      margin: 0;
      font-size: 0.82rem;
      color: var(--glomo-danger, #b91c1c);
    }

    .actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .security-note {
      margin: 0;
      padding: 10px 12px;
      border-radius: var(--glomo-radius-sm, 8px);
      background: var(--glomo-surface-muted, #eef2f6);
      font-size: 0.75rem;
      color: var(--glomo-text-muted, #475569);
    }

    footer {
      margin-top: auto;
      padding: 16px;
      text-align: center;
      font-size: 0.75rem;
      color: var(--glomo-text-muted, #475569);
    }
  `;

  @state() private country: CountryCode = 'CO';
  @state() private documentId = '1047482910';
  @state() private loading = false;
  @state() private errorMessage = '';
  @state() private isEnglish = false;

  constructor() {
    super();
    updateWhenLocaleResourcesChange(this);
  }

  onPageEnter(): void {
    this.errorMessage = '';
    this.loading = false;
    animateEnter(this.shadowRoot?.querySelector('.card'));
  }

  protected firstUpdated(): void {
    animateEnter(this.shadowRoot?.querySelector('.card'));
  }

  private handleCountrySelect(code: CountryCode): void {
    this.country = code;
    this.isEnglish = false;
    glomoAuthDm.applyCountryContext(code);
  }

  private toggleEnglish(): void {
    this.isEnglish = !this.isEnglish;
    if (this.isEnglish) {
      setLang('en-US');
    } else {
      glomoAuthDm.applyCountryContext(this.country);
    }
  }

  private async submitCredentials(event: Event): Promise<void> {
    event.preventDefault();
    await this.performLogin('credentials');
  }

  private async submitBiometric(): Promise<void> {
    const bio = await nativeBridge.authenticateBiometric('Acceso seguro a Bro-GLOMO');
    if (!bio.verified) {
      notifyToast('warning', t('toast.biometricRejected') ?? 'Biometría cancelada.');
      return;
    }
    await nativeBridge.triggerHaptic('success');
    await this.performLogin('biometric');
  }

  private async performLogin(authMethod: 'credentials' | 'biometric'): Promise<void> {
    this.errorMessage = '';
    this.loading = true;
    try {
      await glomoAuthDm.login({
        documentId: this.documentId,
        country: this.country,
        authMethod,
      });
      this.navigate('dashboard');
    } catch (err) {
      this.errorMessage = err instanceof Error ? err.message : 'Error de autenticación';
    } finally {
      this.loading = false;
    }
  }

  render() {
    return html`
      <header class="hero">
        <div class="hero-top">
          <span class="brand">${t('app.brand') ?? 'Bro-GLOMO'}</span>
          <button
            type="button"
            class="lang-btn"
            aria-label="Cambiar idioma"
            @click=${this.toggleEnglish}
          >
            ${this.isEnglish ? 'ES' : 'EN'}
          </button>
        </div>
        <p class="subtitle">${t('app.subtitle') ?? 'Banca Móvil · Ecosistema Open Cells'}</p>
      </header>

      <form class="card" @submit=${this.submitCredentials}>
        <h1>${t('login.title') ?? 'Bienvenido'}</h1>

        <div class="field">
          <label>${t('login.countryLabel') ?? 'País operativo'}</label>
          <div class="country-pills" role="group" aria-label="País operativo">
            ${COUNTRY_LIST.map(
              (c) => html`
                <button
                  type="button"
                  class="pill"
                  data-country-btn=${c.code}
                  data-active=${this.country === c.code}
                  @click=${() => this.handleCountrySelect(c.code)}
                >
                  ${c.code} · ${c.currency}
                </button>
              `,
            )}
          </div>
        </div>

        <div class="field">
          <label for="doc-id">${t('login.documentLabel') ?? 'Documento de identidad'}</label>
          <input
            id="doc-id"
            name="documentId"
            type="text"
            autocomplete="off"
            .value=${this.documentId}
            @input=${(e: InputEvent) => {
              this.documentId = (e.target as HTMLInputElement).value;
            }}
            required
          />
        </div>

        ${this.errorMessage ? html`<p class="error" role="alert">${this.errorMessage}</p>` : null}

        <div class="actions">
          <glomo-button-ui
            type="submit"
            variant="primary"
            fullWidth
            ?loading=${this.loading}
            @click=${this.submitCredentials}
          >
            ${t('login.submit') ?? 'Ingresar'}
          </glomo-button-ui>
          <glomo-button-ui
            type="button"
            variant="secondary"
            fullWidth
            ?disabled=${this.loading}
            @click=${this.submitBiometric}
          >
            ${t('login.biometric') ?? 'Acceso Biométrico'}
          </glomo-button-ui>
        </div>

        <p class="security-note">
          ${t('login.securityNote') ??
          'Sesión tsec en memoria · cero almacenamiento en Web Storage'}
        </p>
      </form>

      <footer>${t('app.author') ?? 'Andrés Brochero · GLOMO / Open Cells Demo'}</footer>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'login-page': LoginPage;
  }
}
