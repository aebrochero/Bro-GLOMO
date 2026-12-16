import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { ElementController } from '@open-cells/element-controller';
import {
  CH_ACCOUNTS,
  CH_ASO_LOG,
  CH_BRIDGE_LOG,
  CH_COUNTRY_CONFIG,
  CH_SESSION,
  unwrapChannelValue,
  type AccountModel,
  type AsoLogEntry,
  type BridgeLogEntry,
  type SessionState,
} from '../../config/channels.js';
import type { CountryConfig } from '../../config/countries.js';

/**
 * Collapsible Bro-GLOMO Dev Inspector showing live RxJS channels, ASO requests, and Native Bridge traces.
 * All sensitive fields (tsec, account numbers) remain redacted.
 * @element glomo-inspector-ui
 */
@customElement('glomo-inspector-ui')
export class GlomoInspectorUi extends LitElement {
  static styles = css`
    :host {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 700;
      font-family: var(--glomo-font-sans, system-ui);
    }

    .bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 16px;
      background: #0b1324;
      color: #e2e8f0;
      border-top: 1px solid #1e293b;
      font-size: 0.78rem;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 600;
    }

    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
    }

    .toggle {
      background: #1e293b;
      color: #f8fafc;
      border: 1px solid #334155;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
    }

    .drawer {
      background: #0f172a;
      color: #e2e8f0;
      max-height: 240px;
      overflow: auto;
      border-top: 1px solid #1e293b;
      padding: 10px 16px 14px;
    }

    .tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 10px;
    }

    .tab {
      background: transparent;
      color: #94a3b8;
      border: 1px solid #334155;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 0.75rem;
      cursor: pointer;
    }

    .tab[data-active='true'] {
      background: #1464a5;
      color: #ffffff;
      border-color: #1464a5;
    }

    pre {
      margin: 0;
      font-family: var(--glomo-font-mono, monospace);
      font-size: 0.73rem;
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-word;
      color: #cbd5e1;
    }

    .list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-family: var(--glomo-font-mono, monospace);
      font-size: 0.73rem;
    }

    .item {
      padding: 6px 8px;
      background: #1e293b;
      border-radius: 6px;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: space-between;
    }

    .ok {
      color: #34d399;
    }

    .err {
      color: #f87171;
    }
  `;

  private elementController = new ElementController(this);

  @state() private expanded = false;
  @state() private tab: 'channels' | 'aso' | 'bridge' = 'channels';
  @state() private session: SessionState | null = null;
  @state() private country: CountryConfig | null = null;
  @state() private accountsCount = 0;
  @state() private asoLogs: AsoLogEntry[] = [];
  @state() private bridgeLogs: BridgeLogEntry[] = [];

  connectedCallback(): void {
    super.connectedCallback();
    this.elementController.subscribe(CH_SESSION, (p: unknown) => {
      this.session = unwrapChannelValue<SessionState>(p);
    });
    this.elementController.subscribe(CH_COUNTRY_CONFIG, (p: unknown) => {
      this.country = unwrapChannelValue<CountryConfig>(p);
    });
    this.elementController.subscribe(CH_ACCOUNTS, (p: unknown) => {
      const accs = unwrapChannelValue<AccountModel[]>(p);
      this.accountsCount = Array.isArray(accs) ? accs.length : 0;
    });
    this.elementController.subscribe(CH_ASO_LOG, (p: unknown) => {
      const list = unwrapChannelValue<AsoLogEntry[]>(p);
      if (Array.isArray(list)) this.asoLogs = list;
    });
    this.elementController.subscribe(CH_BRIDGE_LOG, (p: unknown) => {
      const list = unwrapChannelValue<BridgeLogEntry[]>(p);
      if (Array.isArray(list)) this.bridgeLogs = list;
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.elementController.unsubscribe([
      CH_SESSION,
      CH_COUNTRY_CONFIG,
      CH_ACCOUNTS,
      CH_ASO_LOG,
      CH_BRIDGE_LOG,
    ]);
  }

  render() {
    return html`
      <aside aria-label="Bro-GLOMO Developer Inspector">
        <div class="bar">
          <div class="brand">
            <span class="dot" aria-hidden="true"></span>
            <span>Bro-GLOMO Inspector</span>
            <span>· ${this.country?.code ?? 'CO'} (${this.country?.currency ?? 'COP'})</span>
          </div>
          <button
            type="button"
            class="toggle"
            aria-expanded=${this.expanded ? 'true' : 'false'}
            @click=${() => {
              this.expanded = !this.expanded;
            }}
          >
            ${this.expanded ? 'Ocultar' : 'Inspeccionar'}
          </button>
        </div>

        ${this.expanded
          ? html`
              <div class="drawer">
                <div class="tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    class="tab"
                    data-active=${this.tab === 'channels'}
                    @click=${() => {
                      this.tab = 'channels';
                    }}
                  >
                    Canales RxJS
                  </button>
                  <button
                    type="button"
                    role="tab"
                    class="tab"
                    data-active=${this.tab === 'aso'}
                    @click=${() => {
                      this.tab = 'aso';
                    }}
                  >
                    ASO Network (${this.asoLogs.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    class="tab"
                    data-active=${this.tab === 'bridge'}
                    @click=${() => {
                      this.tab = 'bridge';
                    }}
                  >
                    Native Bridge (${this.bridgeLogs.length})
                  </button>
                </div>

                ${this.tab === 'channels'
                  ? html`<pre>${JSON.stringify(
                      {
                        ch_session: this.session
                          ? {
                              authenticated: this.session.authenticated,
                              holderName: this.session.holderName,
                              country: this.session.country,
                              tsec: this.session.authenticated ? '•••••••• (in-memory)' : 'none',
                            }
                          : null,
                        ch_country_config: this.country
                          ? {
                              code: this.country.code,
                              currency: this.country.currency,
                              featureFlag: this.country.instantPayFeature.label,
                            }
                          : null,
                        ch_accounts: `${this.accountsCount} cuentas cargadas (números enmascarados)`,
                      },
                      null,
                      2,
                    )}</pre>`
                  : null}
                ${this.tab === 'aso'
                  ? html`
                      <div class="list">
                        ${this.asoLogs.length === 0
                          ? html`<div>Sin peticiones ASO aún.</div>`
                          : this.asoLogs.map(
                              (l) => html`
                                <div class="item">
                                  <span>${l.method} ${l.endpoint} [${l.country}]</span>
                                  <span class=${l.status < 400 ? 'ok' : 'err'}>
                                    HTTP ${l.status} · tsec: ${l.tsecMasked}
                                    ${l.idempotencyKey ? ` · Idem: ${l.idempotencyKey}` : ''}
                                  </span>
                                </div>
                              `,
                            )}
                      </div>
                    `
                  : null}
                ${this.tab === 'bridge'
                  ? html`
                      <div class="list">
                        ${this.bridgeLogs.length === 0
                          ? html`<div>Sin llamadas al Native Bridge aún.</div>`
                          : this.bridgeLogs.map(
                              (b) => html`
                                <div class="item">
                                  <span>${b.method} (${b.runtime})</span>
                                  <span class=${b.status === 'ok' ? 'ok' : 'err'}>
                                    ${b.status.toUpperCase()} · ${b.summary}
                                  </span>
                                </div>
                              `,
                            )}
                      </div>
                    `
                  : null}
              </div>
            `
          : null}
      </aside>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'glomo-inspector-ui': GlomoInspectorUi;
  }
}
