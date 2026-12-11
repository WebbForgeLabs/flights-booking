import { expect, test, type Page } from '@playwright/test';

async function expectStepSpinner(page: Page, trigger: () => Promise<void>) {
  const status = page.getByRole('status', { name: 'Loading next step' });
  // why: measure exact in-DOM duration via MutationObserver so trigger/polling latency never inflates UI-06's 3s check.
  await page.evaluate(() => {
    const selector = '[role="status"][aria-label="Loading next step"]';
    const holder = globalThis as { __stepSpinnerDuration?: Promise<number> };
    holder.__stepSpinnerDuration = new Promise<number>((resolve, reject) => {
      let shownAt: number | null = null;
      const timer = setTimeout(() => {
        observer.disconnect();
        reject(new Error('Timed out waiting for step spinner lifecycle'));
      }, 30_000);
      const check = () => {
        const present = document.querySelector(selector) !== null;
        if (present && shownAt === null) {
          shownAt = performance.now();
        } else if (!present && shownAt !== null) {
          clearTimeout(timer);
          observer.disconnect();
          resolve(performance.now() - shownAt);
        }
      };
      const observer = new MutationObserver(check);
      observer.observe(document.body, { childList: true, subtree: true });
      check();
    });
  });

  await trigger();
  await expect(status).toBeVisible();
  const visibleMs = await page.evaluate(
    () => (globalThis as { __stepSpinnerDuration?: Promise<number> }).__stepSpinnerDuration ?? 0,
  );
  await expect(status).toBeHidden({ timeout: 30_000 });
  expect(visibleMs).toBeGreaterThanOrEqual(2950);
}

async function searchGruGig(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Flight search' })).toBeVisible();
  // why: wait for client hydration on cold vite dev boot so controlled inputs and StepPending are active.
  await expect(page.locator('[data-funnel-ready="true"]')).toBeAttached({ timeout: 30_000 });
  await page.getByLabel('Origin (IATA)').fill('GRU');
  await page.getByLabel('Destination (IATA)').fill('GIG');
  // why: Zephyr blocks /api Route Handlers; CSRF is seeded inside invokeApi on first POST.
  await expectStepSpinner(page, () => page.getByRole('button', { name: 'Search' }).click());
  await expect(page.getByRole('heading', { name: 'Offers' })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Demo results from the local catalog')).toBeVisible();
}

async function chooseFirstOffer(page: Page) {
  await expectStepSpinner(page, () => page.getByRole('button', { name: 'Choose' }).first().click());
  await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible({ timeout: 30_000 });
}

async function goToCheckout(page: Page) {
  await expectStepSpinner(page, () => page.getByRole('link', { name: 'Continue' }).click());
  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible({ timeout: 30_000 });
}

test.describe('reservation funnel (C18/C19)', () => {
  test('back from review keeps searchId on /flights', async ({ page }) => {
    await searchGruGig(page);
    const flightsUrl = page.url();
    expect(flightsUrl).toContain('/flights');
    expect(flightsUrl).toContain('searchId=');
    await chooseFirstOffer(page);
    await page.getByRole('link', { name: 'Back' }).click();
    await expect(page.getByRole('heading', { name: 'Offers' })).toBeVisible({ timeout: 30_000 });
    expect(page.url()).toContain(new URL(flightsUrl).search);
  });

  test('approve path yields FZ- confirmation', async ({ page }) => {
    await searchGruGig(page);
    await chooseFirstOffer(page);
    await goToCheckout(page);

    await page.getByLabel('Traveler name').fill('Diego E2E');
    await page.getByLabel('Email').fill('diego-e2e@example.com');
    await page.getByLabel('Card number').fill('4242424242424242');
    await page.getByLabel('Month').fill('12');
    await page.getByLabel('Year (YY)').fill('30');
    await page.getByLabel('CVV').fill('123');
    await expectStepSpinner(page, () => page.getByRole('button', { name: 'Pay and book' }).click());

    await expect(page.getByRole('heading', { name: 'Reservation confirmed' })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText(/FZ-[A-HJ-NP-Z2-9]{8}/)).toBeVisible();
  });

  test('decline path stays on checkout without reservation', async ({ page }) => {
    await searchGruGig(page);
    await chooseFirstOffer(page);
    await goToCheckout(page);

    await page.getByLabel('Traveler name').fill('Diego E2E');
    await page.getByLabel('Email').fill('diego-e2e@example.com');
    await page.getByLabel('Card number').fill('4000000000000002');
    await page.getByLabel('Month').fill('12');
    await page.getByLabel('Year (YY)').fill('30');
    await page.getByLabel('CVV').fill('123');
    await expectStepSpinner(page, () => page.getByRole('button', { name: 'Pay and book' }).click());

    await expect(page.getByText('Payment declined')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Reservation confirmed' })).toHaveCount(0);
  });
});
