import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const WORDS = 'a captain hunts the animal that bit off his leg'
const SERVICE = 'http://localhost:8000'
const headers = { 'Access-Control-Allow-Origin': '*' }

/** Answers instead of the AI service. */
async function service(page: Page, books: number[] | null) {
  const asked: string[] = []
  await page.route(`${SERVICE}/**`, async (route) => {
    const { pathname, searchParams } = new URL(route.request().url())
    if (pathname === '/health') {
      await route.fulfill({ json: { status: 'ok' }, headers })
      return
    }
    asked.push(searchParams.get('q') ?? '')
    if (books) await route.fulfill({ json: { books }, headers })
    else await route.fulfill({ status: 503, json: {}, headers })
  })
  return asked
}

const part = (page: Page) =>
  page.getByRole('region', { name: 'Books that fit your description' })
const search = (page: Page, words: string) =>
  page.goto(`/browse?${new URLSearchParams({ q: words })}`)

test('books that fit a description come below the normal results', async ({
  page,
}) => {
  const asked = await service(page, [2701, 84, 999_999])
  await search(page, WORDS)
  // The normal search has answered, whatever the service does.
  await expect(page.getByText(/We found no book for/)).toBeVisible()
  const books = part(page).getByRole('listitem')
  await expect(books).toHaveCount(2) // we don't have the third one
  await expect(books.first()).toContainText('Moby Dick')
  expect(asked).toEqual([WORDS])
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])
})

test('without an answer the normal search is unchanged', async ({ page }) => {
  await service(page, null)
  await search(page, WORDS)
  await expect(part(page)).toHaveCount(0)
  await expect(page.getByText(/We found no book for/)).toBeVisible()
})

test('a sleeping service says so and holds nothing up', async ({ page }) => {
  await page.route(`${SERVICE}/**`, (route) => route.abort())
  await search(page, WORDS)
  await expect(page.getByText(/We found no book for/)).toBeVisible()
  await expect(part(page).getByRole('status')).toContainText(
    'Waking the assistant',
  )
})

test('a short search does not ask the service', async ({ page }) => {
  const asked = await service(page, [2701])
  await search(page, 'moby dick')
  await expect(page.getByRole('region', { name: 'Books' })).toBeVisible()
  await page.waitForTimeout(500)
  await expect(part(page)).toHaveCount(0)
  expect(asked).toEqual([])
})
