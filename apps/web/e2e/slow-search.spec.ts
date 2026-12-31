import { expect, test, type Page } from '@playwright/test'

/** Holds the answers of a search back, as when the small database is busy. */
async function slowSearches(page: Page, address: RegExp) {
  await page.route(address, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3_000))
    await route.continue().catch(() => {}) // the page may have moved on
  })
}

const sign = (page: Page) => page.getByText('Looking for books…')

/** Whether people can see it. Before a second has passed, it has no colour. */
const strength = (page: Page) =>
  sign(page).evaluate((element) => Number(getComputedStyle(element).opacity))

test('a slow search says that it is working', async ({ page }) => {
  await page.goto('/browse')
  await expect(page.getByRole('region', { name: 'Books' })).toBeVisible()
  await slowSearches(page, /\/browse\?.*q=dracula/)
  await page.getByRole('searchbox', { name: 'Search' }).fill('dracula')
  await page.getByRole('searchbox', { name: 'Search' }).press('Enter')
  await expect(sign(page)).toBeAttached()
  expect(await strength(page)).toBeLessThan(0.5)
  await expect.poll(() => strength(page)).toBe(1)
  await expect(page).toHaveURL(/q=dracula/)
  await expect(sign(page)).toHaveCount(0)
})

test('a slow filter says so too, and shows the choice at once', async ({
  page,
}) => {
  await page.goto('/browse')
  const poetry = page.getByRole('link', { name: /^Poetry/ })
  await expect(poetry).toBeVisible()
  await slowSearches(page, /\/browse\?.*genre/)
  await poetry.click()
  await expect(poetry).toHaveAttribute('aria-current', 'true', {
    timeout: 1_000,
  })
  await expect.poll(() => strength(page)).toBe(1)
  await expect(page).toHaveURL(/genre/)
  await expect(sign(page)).toHaveCount(0)
})

test('slow suggestions say that they are on their way', async ({ page }) => {
  await slowSearches(page, /\/api\/suggestions/)
  await page.goto('/')
  await expect(async () => {
    await page.getByRole('combobox').fill('')
    await page.getByRole('combobox').fill('dracula')
    await expect(sign(page)).toBeVisible({ timeout: 2_500 })
  }).toPass()
  await expect(page.getByRole('option').first()).toContainText('Dracula')
  await expect(sign(page)).toHaveCount(0)
})
