import { expect, fixture, html } from '@open-wc/testing';
import type { GlomoButtonUi } from '../../src/components/ui/glomo-button-ui.js';
import '../../src/components/ui/glomo-button-ui.js';

describe('glomo-button-ui', () => {
  it('renders variant and slotted label', async () => {
    const el = await fixture<GlomoButtonUi>(html`
      <glomo-button-ui variant="primary">Confirmar</glomo-button-ui>
    `);

    const btn = el.shadowRoot?.querySelector('button');
    expect(btn?.getAttribute('data-variant')).to.equal('primary');
    expect(el.textContent?.trim()).to.equal('Confirmar');
  });

  it('sets aria-busy and blocks click when loading', async () => {
    let clicked = false;
    const el = await fixture<GlomoButtonUi>(html`
      <glomo-button-ui
        ?loading=${true}
        @click=${() => {
          clicked = true;
        }}
      >
        Procesando
      </glomo-button-ui>
    `);

    const btn = el.shadowRoot?.querySelector('button');
    expect(btn?.disabled).to.equal(true);
    expect(btn?.getAttribute('aria-busy')).to.equal('true');
    btn?.click();
    expect(clicked).to.equal(false);
  });

  it('passes WCAG accessibility checks', async () => {
    const el = await fixture<GlomoButtonUi>(html`
      <glomo-button-ui variant="secondary">Continuar</glomo-button-ui>
    `);

    await expect(el).to.be.accessible();
  });
});
