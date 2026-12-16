import { expect, test } from '@playwright/test';

test.describe('Bro-GLOMO Mobile Flow', () => {
  test('redirects unauthenticated /dashboard access to /login', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/dashboard');
    await expect(page.locator('login-page')).toBeVisible();
    await expect(page.locator('dashboard-page')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('executes full CO login -> biometric reject & approve -> balance update -> ES switch with zero Web Storage tokens', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto('/');
    await expect(page.locator('login-page')).toBeVisible();

    // Sign in on Colombia (CO)
    await page.locator('login-page glomo-button-ui[type="submit"]').click();
    await expect(page.locator('dashboard-page')).toBeVisible();

    // Verify COP consolidated balance & Bre-B feature flag
    const balanceBefore = await page
      .locator('dashboard-page [data-testid="total-balance"]')
      .textContent();
    expect(balanceBefore).toContain('17.150.000');
    await expect(page.locator('dashboard-page [data-testid="instant-pay-flag"]')).toContainText(
      'Bre-B / Transfiya',
    );

    // Security check: zero tsec / tokens in localStorage or sessionStorage
    const storageAudit = await page.evaluate(() => ({
      localCount: window.localStorage.length,
      localDump: JSON.stringify(window.localStorage),
      sessionDump: JSON.stringify(window.sessionStorage),
    }));
    expect(storageAudit.localCount).toBe(0);
    expect(storageAudit.localDump).not.toContain('tsec_');
    expect(storageAudit.sessionDump).not.toContain('tsec_');

    // Navigate to Transfer
    await page.locator('dashboard-page glomo-button-ui').first().click();
    await expect(page.locator('transfer-page')).toBeVisible();

    // Step 1 -> Step 2 (default 250,000 COP)
    await page.locator('transfer-page glomo-button-ui[type="submit"]').click();

    // Step 2: Test biometric rejection first (must NOT execute transfer)
    await page.locator('transfer-page glomo-button-ui[variant="primary"]').click();
    await expect(page.locator('glomo-biometric-modal-ui [role="dialog"]')).toBeVisible();
    await page.locator('glomo-biometric-modal-ui [data-action="reject"]').click();
    await expect(page.locator('transfer-page [data-testid="transfer-receipt"]')).toHaveCount(0);

    // Step 2: Approve biometrics -> Step 3 receipt
    await page.locator('transfer-page glomo-button-ui[variant="primary"]').click();
    await page.locator('glomo-biometric-modal-ui [data-action="approve"]').click();
    await expect(page.locator('transfer-page [data-testid="transfer-receipt"]')).toBeVisible();

    // Return to Dashboard and verify deducted balance (17,150,000 - 250,000 = 16,900,000)
    await page.locator('transfer-page glomo-button-ui[variant="primary"]').click();
    await expect(page.locator('dashboard-page')).toBeVisible();
    const balanceAfter = await page
      .locator('dashboard-page [data-testid="total-balance"]')
      .textContent();
    expect(balanceAfter).toContain('16.900.000');

    // Switch country to Spain (ES) -> verify EUR + Bizum feature flag
    await page.locator('dashboard-page [data-switch-country="ES"]').click();
    await expect(page.locator('dashboard-page [data-testid="instant-pay-flag"]')).toContainText(
      'Bizum',
    );
    await expect(page.locator('dashboard-page [data-testid="total-balance"]')).toContainText('€');

    expect(errors).toEqual([]);
  });
});
