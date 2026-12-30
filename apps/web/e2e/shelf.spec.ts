import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const DRACULA = 345
const WALDEN = 205
const FOR_ADULTS = 91000
const GONE = 77

/** A shelf from an earlier visit. */
const withShelf = (page: Page, ...ids: number[]) =>
  page.addInitScript((list) => {
    if (!sessionStorage.getItem('started'))
      localStorage.setItem('shelf', JSON.stringify(list))
    sessionStorage.setItem('started', 'yes')
  }, ids)
const shelfLink = (page: Page) =>
  page.getByRole('banner').getByRole('link', { name: /^My shelf/ })
const isEasyToUse = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([])
}

test('a book is saved, taken off, and put back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/shelf')
  await expect(page.getByText('Your shelf is empty')).toBeVisible()
  await expect(page.getByText(/saved only on this device/)).toBeVisible()
  await page.goto('/book/345')
  await page.getByRole('button', { name: 'Save to my shelf' }).click()
  await expect(
    page.getByRole('button', { name: 'Saved to my shelf' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(shelfLink(page)).toHaveText(/, 1 book$/)

  await shelfLink(page).click()
  await expect(page).toHaveURL('/shelf')
  const book = page.getByRole('link', { name: 'Dracula' })
  await expect(book).toBeVisible()
  await page.reload()
  await expect(book).toBeVisible()
  const mark = page.getByRole('button', { name: 'Save Dracula to my shelf' })
  await mark.focus()
  await page.keyboard.press('Enter')
  await expect(book).toHaveCount(0)
  await expect(page.getByText('“Dracula” is off your shelf.')).toBeVisible()
  await isEasyToUse(page)
  // The button is gone with its book, so the keyboard is on "Undo" now.
  await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(book).toBeVisible()
  await expect(shelfLink(page)).toHaveText(/, 1 book$/)
})

test('a book that has left the library leaves the shelf quietly', async ({
  page,
}) => {
  await withShelf(page, GONE, DRACULA, FOR_ADULTS)
  await page.goto('/shelf')
  await expect(page.getByRole('link', { name: 'Dracula' })).toBeVisible()
  // A book for adults stays where somebody put it.
  await expect(page.getByRole('link', { name: /for adults/ })).toBeVisible()
  await expect(shelfLink(page)).toHaveText(/, 2 books$/)
  await expect(page.locator('main li')).toHaveCount(2)
})

test('the menu stays on one line, on the smallest phone with a full shelf', async ({
  page,
}) => {
  await withShelf(page, ...Array.from({ length: 128 }, (_, id) => id + 1))
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/status')
  await expect(shelfLink(page)).toHaveText(/128 books$/)
  const header = await page.getByRole('banner').boundingBox()
  expect(header?.height).toBeLessThan(72)
})

test('the rest of the site works if the browser blocks storage', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError')
      },
    })
  })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/shelf')
  await expect(
    page.getByText(/doesn’t let this site save anything/),
  ).toBeVisible()
  await page.goto('/book/345')
  await page.getByRole('button', { name: 'Save to my shelf' }).click()
  await expect(page.getByText(/not on your shelf/)).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByText(/not on your shelf/)).toHaveCount(0)
  expect(errors).toEqual([])
})

test('the home page has books like the saved ones', async ({ page }) => {
  await withShelf(page, FOR_ADULTS, WALDEN, DRACULA)
  // The header changes its colours slowly. Half-way they are no fair test.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const asked = page.waitForRequest('**/api/shelf/similar')
  await page.goto('/')
  expect((await asked).postDataJSON()).toEqual({
    ids: [FOR_ADULTS, WALDEN, DRACULA],
  })
  const row = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'From your shelf' }),
  })
  await expect(row.getByText(/^Like (Walden|Dracula)$/).first()).toBeAttached()
  await expect(row.getByText(/adults/)).toHaveCount(0)
  await expect(row.getByRole('link', { name: 'Walden' })).toHaveCount(0)
  await row.scrollIntoViewIfNeeded()
  await isEasyToUse(page)
})

test('without a shelf, and with only adult books, there is no such row', async ({
  page,
}) => {
  await page.goto('/')
  const title = page.getByRole('heading', { name: 'From your shelf' })
  await expect(title).toHaveCount(0)
  await withShelf(page, FOR_ADULTS)
  const answer = page.waitForResponse('**/api/shelf/similar')
  await page.goto('/')
  expect(await (await answer).json()).toEqual([])
  await expect(title).toHaveCount(0)
})

test('the server refuses anything that is not a list of ids', async ({
  request,
}) => {
  for (const ids of [[], ['1'], [-1], [2 ** 31], Array(101).fill(1)])
    expect((await request.post('/api/shelf', { data: { ids } })).status()).toBe(
      400,
    )
})

test('surprise me opens a popular book', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('link', { name: 'Surprise me' })
    .filter({ visible: true })
    .first() // in the header, or on a phone below the search field
    .click()
  await expect(page).toHaveURL(/\/book\/\d+$/)
  const seen = new Set<string>()
  for (let turn = 0; turn < 12; turn++) {
    const answer = await page.request.get('/surprise', { maxRedirects: 0 })
    seen.add(answer.headers().location ?? '')
  }
  expect(seen.size).toBeGreaterThan(5)
  for (const address of seen) {
    expect(address).toMatch(/\/book\/\d+$/)
    expect(address).not.toContain(String(FOR_ADULTS))
  }
})

test('editions share one card, and the page of the book lists them', async ({
  page,
}) => {
  await page.goto('/browse?q=frankenstein')
  const books = page.getByRole('region', { name: 'Books' })
  await expect(books.getByRole('status')).toHaveText(
    '2 books. Editions of the same book share one card.',
  )
  await expect(books.getByRole('listitem')).toHaveCount(1)
  await expect(books.getByText('2 editions')).toBeVisible()
  await books.getByRole('link', { name: 'Frankenstein' }).click()
  await expect(
    page.getByRole('heading', { name: 'One more edition' }),
  ).toBeVisible()
  await page.getByRole('link', { name: /The Modern Prometheus/ }).click()
  await expect(page).toHaveURL('/book/41445')
  await expect(page.getByRole('link', { name: /^Frankenstein/ })).toBeVisible()
})
