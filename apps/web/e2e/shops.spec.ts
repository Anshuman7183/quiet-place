import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Google is never really asked in a test. These answers are invented.
const BOOK = {
  title: 'An invented e-book',
  authors: ['Nobody'],
  year: '2001',
  link: 'https://books.google.com/books?id=invented',
  price: '₹49.00',
}
const answer = (page: Page, address: string, json: unknown) =>
  page.route(address, (route) => route.fulfill({ json }))
const isEasyToUse = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([])
}

test('a price comes only after a press', async ({ page }) => {
  let questions = 0
  await page.route('**/api/price', (route) => {
    questions++
    expect(route.request().postDataJSON()).toEqual({ id: 345 })
    return route.fulfill({ json: [BOOK] })
  })
  await page.goto('/book/345')
  const part = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'Buy a copy' }),
  })
  for (const [name, start] of [
    ['Amazon India', 'https://www.amazon.in/s?k=Dracula%20Bram%20Stoker'],
    ['Flipkart', 'https://www.flipkart.com/search?q=Dracula%20Bram%20Stoker'],
    ['Google Play Books', 'https://play.google.com/store/search?q=Dracula'],
  ] as const) {
    const link = part.getByRole('link', { name })
    expect(await link.getAttribute('href')).toContain(start)
    await expect(link).toHaveAttribute('target', '_blank')
  }
  await part.scrollIntoViewIfNeeded()
  await page.waitForTimeout(500)
  expect(questions).toBe(0)
  await part.getByRole('button', { name: 'Check price' }).click()
  await expect(part.getByText('₹49.00')).toBeVisible()
  await expect(part.getByText(/checked at \d/)).toBeVisible()
  await expect(
    part.getByRole('img', { name: 'Powered by Google' }),
  ).toBeVisible()
  await expect(part.getByRole('link', { name: BOOK.title })).toHaveAttribute(
    'href',
    BOOK.link,
  )
  expect(questions).toBe(1)
  await isEasyToUse(page)
})

for (const [what, json, words] of [
  ['not on sale', [], 'doesn’t sell this e-book'],
  ['not known', null, 'can’t check prices right now'],
] as const)
  test(`the shops stay if a price is ${what}`, async ({ page }) => {
    await answer(page, '**/api/price', json)
    await page.goto('/book/345')
    await page.getByRole('button', { name: 'Check price' }).click()
    await expect(page.getByText(words)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Flipkart' })).toBeVisible()
    await expect(page.getByText('₹')).toHaveCount(0)
  })

test('a book that is not free can be found in shops', async ({ page }) => {
  await answer(page, '**/api/shops', [BOOK, { ...BOOK, price: null }])
  await page.goto('/browse?q=zzzzqqq')
  await expect(
    page.getByRole('heading', { name: 'This book isn’t free to read' }),
  ).toBeVisible()
  await expect(page.getByText(BOOK.title)).toHaveCount(0)
  await page.getByRole('button', { name: 'Find it in shops' }).click()
  await expect(
    page.getByRole('link', { name: 'Amazon India' }),
  ).toHaveAttribute('href', /k=zzzzqqq/)
  await expect(page.getByText('Google Books search results')).toBeVisible()
  await expect(page.getByText(/not in our library/)).toBeVisible()
  await expect(page.getByRole('link', { name: BOOK.title })).toHaveCount(2)
  await isEasyToUse(page)
})

test('filters are not a sign that a book is not free', async ({ page }) => {
  await page.goto('/browse?q=dracula&genre=poetry')
  await expect(page.getByText('We found no book')).toBeVisible()
  await expect(page.getByText('isn’t free to read')).toHaveCount(0)
})
