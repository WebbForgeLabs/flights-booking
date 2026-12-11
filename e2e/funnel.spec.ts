import { expect, test, type Page } from '@playwright/test';

async function expectStepSpinner(page: Page) {
  const status = page.getByRole('status', { name: 'Loading next step' });
  await expect(status).toBeVisible();
  const shownAt = Date.now();
  await expect(status).toBeHidden({ timeout: 30_000 });
  // why: UI-06 requires at least 3s visible; 2800ms allows polling jitter while ruling out a quick flash.
  expect(Date.now() - shownAt).toBeGreaterThanOrEqual(2800);
}

async function searchGruGig(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Flight search' })).toBeVisible();
  await page.getByLabel('Origin (IATA)').fill('GRU');
  await page.getByLabel('Destination (IATA)').fill('GIG');
  // why: Zephyr blocks /api Route Handlers; CSRF is seeded inside invokeApi on first POST.
  await page.getByRole('button', { name: 'Search' }).click();
  await expectStepSpinner(page);
  await expect(page.getByRole('heading', { name: 'Offers' })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Demo results from the local catalog')).toBeVisible();
}

async function chooseFirstOffer(page: Page) {
  await page.getByRole('button', { name: 'Choose' }).first().click();
  await expectStepSpinner(page);
  await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible({ timeout: 30_000 });
}

async function goToCheckout(page: Page) {
  await page.getByRole('link', { name: 'Continue' }).click();
  await expectStepSpinner(page);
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
    await page.getByRole('button', { name: 'Pay and book' }).click();
    await expectStepSpinner(page);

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
    await page.getByRole('button', { name: 'Pay and book' }).click();
    await expectStepSpinner(page);

    await expect(page.getByText('Payment declined')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Reservation confirmed' })).toHaveCount(0);
  });
});
