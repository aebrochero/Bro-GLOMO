import { mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const PORT = 4198;
const BASE_URL = `http://localhost:${PORT}`;
const OUT_DIR = new URL('../docs/screenshots/', import.meta.url);

mkdirSync(OUT_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for Vite at ${url}`);
}

const server = spawn('pnpm', ['dev', '--port', String(PORT), '--strictPort'], {
  stdio: 'ignore',
  detached: false,
});

try {
  await waitForServer(BASE_URL);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 430, height: 840 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  // 1. Login CO
  await page.goto(BASE_URL);
  await page.locator('login-page').waitFor({ state: 'visible' });
  await page.waitForTimeout(350);
  await page.screenshot({ path: new URL('01-login-co.png', OUT_DIR).pathname });

  // 2. Dashboard CO
  await page.locator('login-page glomo-button-ui[type="submit"]').click();
  await page.locator('dashboard-page').waitFor({ state: 'visible' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: new URL('02-dashboard-co.png', OUT_DIR).pathname });

  // 3. Transfer Step 2 + Biometric Modal
  await page.locator('dashboard-page glomo-button-ui').first().click();
  await page.locator('transfer-page').waitFor({ state: 'visible' });
  await page.waitForTimeout(300);
  await page.locator('transfer-page glomo-button-ui[type="submit"]').click();
  await page.waitForTimeout(300);
  await page.locator('transfer-page glomo-button-ui[variant="primary"]').click();
  await page.locator('glomo-biometric-modal-ui [role="dialog"]').waitFor({ state: 'visible' });
  await page.waitForTimeout(350);
  await page.screenshot({ path: new URL('03-transfer-biometric.png', OUT_DIR).pathname });

  // 4. Receipt + Bro-GLOMO Inspector (ASO Network)
  await page.locator('glomo-biometric-modal-ui [data-action="approve"]').click();
  await page.locator('transfer-page [data-testid="transfer-receipt"]').waitFor({ state: 'visible' });
  await page.waitForTimeout(300);
  await page.locator('glomo-inspector-ui button.toggle').click();
  await page.waitForTimeout(150);
  await page.locator('glomo-inspector-ui button.tab').nth(1).click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: new URL('04-receipt-inspector.png', OUT_DIR).pathname });

  // Close inspector & return to Dashboard, switch to ES (Bizum + EUR)
  await page.locator('glomo-inspector-ui button.toggle').click();
  await page.locator('transfer-page glomo-button-ui[variant="primary"]').click();
  await page.locator('dashboard-page').waitFor({ state: 'visible' });
  await page.locator('dashboard-page [data-switch-country="ES"]').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: new URL('05-dashboard-es-bizum.png', OUT_DIR).pathname });

  await browser.close();
  console.log('Captured 5 screenshots into docs/screenshots/');
} finally {
  server.kill('SIGTERM');
}
