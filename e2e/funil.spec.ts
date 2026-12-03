import { expect, test, type Page } from '@playwright/test';

async function buscarGruGig(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Busca de voos' })).toBeVisible();
  await page.waitForResponse(
    (res) => res.url().includes('/bff/health') && res.ok(),
    { timeout: 30_000 }
  );
  await page.getByLabel('Origem (IATA)').fill('GRU');
  await page.getByLabel('Destino (IATA)').fill('GIG');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByRole('heading', { name: 'Ofertas' })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Resultados demonstrativos')).toBeVisible();
}

async function escolherPrimeiraOferta(page: Page) {
  await page.getByRole('button', { name: 'Escolher' }).first().click();
  await expect(page.getByRole('heading', { name: 'Revisão' })).toBeVisible({ timeout: 30_000 });
}

async function irAoCheckout(page: Page) {
  await page.getByRole('link', { name: 'Prosseguir' }).click();
  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible({ timeout: 30_000 });
}

test.describe('funil reserva (C18/C19)', () => {
  test('voltar from revisao keeps buscaId on /voos', async ({ page }) => {
    await buscarGruGig(page);
    const voosUrl = page.url();
    expect(voosUrl).toContain('buscaId=');
    await escolherPrimeiraOferta(page);
    await page.getByRole('link', { name: 'Voltar' }).click();
    await expect(page.getByRole('heading', { name: 'Ofertas' })).toBeVisible({ timeout: 30_000 });
    expect(page.url()).toContain(new URL(voosUrl).search);
  });

  test('approve path yields FZ- confirmation', async ({ page }) => {
    await buscarGruGig(page);
    await escolherPrimeiraOferta(page);
    await irAoCheckout(page);

    await page.getByLabel('Nome do viajante').fill('Diego E2E');
    await page.getByLabel('E-mail').fill('diego-e2e@example.com');
    await page.getByLabel('Número do cartão').fill('4242424242424242');
    await page.getByLabel('Mês').fill('12');
    await page.getByLabel('Ano (AA)').fill('30');
    await page.getByLabel('CVV').fill('123');
    await page.getByRole('button', { name: 'Pagar e reservar' }).click();

    await expect(page.getByRole('heading', { name: 'Reserva confirmada' })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText(/FZ-[A-HJ-NP-Z2-9]{8}/)).toBeVisible();
  });

  test('decline path stays on checkout without reservation', async ({ page }) => {
    await buscarGruGig(page);
    await escolherPrimeiraOferta(page);
    await irAoCheckout(page);

    await page.getByLabel('Nome do viajante').fill('Diego E2E');
    await page.getByLabel('E-mail').fill('diego-e2e@example.com');
    await page.getByLabel('Número do cartão').fill('4000000000000002');
    await page.getByLabel('Mês').fill('12');
    await page.getByLabel('Ano (AA)').fill('30');
    await page.getByLabel('CVV').fill('123');
    await page.getByRole('button', { name: 'Pagar e reservar' }).click();

    await expect(page.getByText('Pagamento recusado')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Reserva confirmada' })).toHaveCount(0);
  });
});
