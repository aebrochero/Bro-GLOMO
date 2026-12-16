import { animate, stagger } from 'motion';

const BANKING_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function animateEnter(el: Element | null | undefined, delay = 0): void {
  if (!el || prefersReducedMotion()) return;
  animate(
    el,
    { opacity: [0, 1], transform: ['translateY(10px)', 'translateY(0px)'] },
    { duration: 0.24, delay, ease: BANKING_EASE },
  );
}

export function animateStagger(elements: NodeListOf<Element> | Element[] | undefined): void {
  if (!elements || elements.length === 0 || prefersReducedMotion()) return;
  animate(
    Array.from(elements),
    { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0px)'] },
    { duration: 0.22, delay: stagger(0.045), ease: BANKING_EASE },
  );
}

export function animateModalIn(
  dialog: Element | null | undefined,
  backdrop?: Element | null | undefined,
): void {
  if (prefersReducedMotion()) return;
  if (backdrop) {
    animate(backdrop, { opacity: [0, 1] }, { duration: 0.18, ease: 'easeOut' });
  }
  if (dialog) {
    animate(
      dialog,
      { opacity: [0, 1], transform: ['scale(0.96)', 'scale(1)'] },
      { duration: 0.2, ease: BANKING_EASE },
    );
  }
}

export function animateToastIn(toast: Element | null | undefined): void {
  if (!toast || prefersReducedMotion()) return;
  animate(
    toast,
    { opacity: [0, 1], transform: ['translateY(12px)', 'translateY(0px)'] },
    { duration: 0.2, ease: BANKING_EASE },
  );
}

export function animateBalancePulse(el: Element | null | undefined): void {
  if (!el || prefersReducedMotion()) return;
  animate(
    el,
    { opacity: [0.65, 1], transform: ['scale(0.985)', 'scale(1)'] },
    { duration: 0.24, ease: BANKING_EASE },
  );
}
