import { expect, fixture, html } from '@open-wc/testing';
import {
  animateBalancePulse,
  animateEnter,
  animateModalIn,
  animateStagger,
  animateToastIn,
  prefersReducedMotion,
} from '../../src/utils/motion.js';

describe('motion utilities', () => {
  it('detects prefersReducedMotion safely as a boolean', () => {
    expect(typeof prefersReducedMotion()).to.equal('boolean');
  });

  it('handles null elements cleanly without throwing', () => {
    expect(() => animateEnter(null)).to.not.throw();
    expect(() => animateStagger([])).to.not.throw();
    expect(() => animateModalIn(null, null)).to.not.throw();
    expect(() => animateToastIn(null)).to.not.throw();
    expect(() => animateBalancePulse(null)).to.not.throw();
  });

  it('animates DOM elements and staggered lists cleanly', async () => {
    const container = await fixture<HTMLDivElement>(html`
      <div>
        <div class="card">Card</div>
        <div class="item">One</div>
        <div class="item">Two</div>
      </div>
    `);

    const card = container.querySelector('.card');
    const items = container.querySelectorAll('.item');

    expect(() => animateEnter(card)).to.not.throw();
    expect(() => animateStagger(items)).to.not.throw();
    expect(() => animateBalancePulse(card)).to.not.throw();
  });
});
