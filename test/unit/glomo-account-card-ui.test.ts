import { expect, fixture, html, oneEvent } from '@open-wc/testing';
import type { AccountModel } from '../../src/config/channels.js';
import type { GlomoAccountCardUi } from '../../src/components/ui/glomo-account-card-ui.js';
import '../../src/components/ui/glomo-account-card-ui.js';

const sampleAccount: AccountModel = {
  id: 'acc-co-01',
  alias: 'Cuenta Nómina Colombia',
  type: 'checking',
  maskedNumber: '•••• 4821',
  balance: 4_850_000,
  currency: 'COP',
  country: 'CO',
};

describe('glomo-account-card-ui', () => {
  it('renders masked account number and formatted COP balance', async () => {
    const el = await fixture<GlomoAccountCardUi>(html`
      <glomo-account-card-ui .account=${sampleAccount} typeLabel="Cuenta Corriente"></glomo-account-card-ui>
    `);

    const text = el.shadowRoot?.textContent ?? '';
    expect(text).to.include('Cuenta Nómina Colombia');
    expect(text).to.include('•••• 4821');
    expect(text).to.include('4.850.000');
  });

  it('hides balance when privacyMode is enabled', async () => {
    const el = await fixture<GlomoAccountCardUi>(html`
      <glomo-account-card-ui .account=${sampleAccount} ?privacyMode=${true}></glomo-account-card-ui>
    `);

    const balanceEl = el.shadowRoot?.querySelector('.balance');
    expect(balanceEl?.textContent?.trim()).to.equal('••••••');
  });

  it('dispatches composed account-selected event on click', async () => {
    const el = await fixture<GlomoAccountCardUi>(html`
      <glomo-account-card-ui .account=${sampleAccount}></glomo-account-card-ui>
    `);

    const btn = el.shadowRoot?.querySelector('button');
    setTimeout(() => btn?.click());
    const event = (await oneEvent(el, 'account-selected')) as CustomEvent<{ accountId: string }>;

    expect(event.composed).to.equal(true);
    expect(event.detail.accountId).to.equal('acc-co-01');
  });

  it('passes WCAG accessibility checks', async () => {
    const el = await fixture<GlomoAccountCardUi>(html`
      <glomo-account-card-ui .account=${sampleAccount} typeLabel="Cuenta Corriente"></glomo-account-card-ui>
    `);

    await expect(el).to.be.accessible();
  });
});
