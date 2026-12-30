import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const PAGES = {
  home: '/',
  browse: '/browse',
  'search without a result': '/browse?q=zzzzqqq',
  shelf: '/browse?view=shelf',
  'my shelf': '/shelf',
  'book with editions': '/book/84',
  book: '/book/1342',
  'scanned book': '/book/1000000003',
  'missing book': '/book/999999999',
  genre: '/genre/poetry',
  language: '/language/french',
  author: '/author/1',
  'missing author': '/author/999999999',
  'missing genre': '/genre/nothing',
  'missing language': '/language/nothing',
  'unknown address': '/nothing-here',
  time: '/time',
  comics: '/free-comics',
  status: '/status',
}

/** While a page is on its way, its place holder has a title too. */
async function ready(page: Page) {
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('h1')).toBeVisible()
}

for (const [name, address] of Object.entries(PAGES)) {
  test.describe(`${name} page`, () => {
    for (const light of ['day', 'evening', 'night']) {
      test(`everybody can use it, ${light}`, async ({ page }) => {
        await page.addInitScript(
          (value) => localStorage.setItem('light', value),
          light,
        )
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto(address)
        await ready(page)
        await expect(page.getByText(/not answering|not connected/)).toHaveCount(
          0,
        )
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()
        expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual(
          [],
        )
      })
    }

    test('fits on every screen', async ({ page, isMobile }) => {
      for (const width of isMobile ? [320, 390] : [768, 1360]) {
        await page.setViewportSize({ width, height: 844 })
        await page.goto(address)
        await ready(page)
        const extra = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        )
        expect(extra, `${width} px`).toBeLessThanOrEqual(0)
      }
    })
  })
}

test('no page has an error in the browser', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  for (const address of Object.values(PAGES)) {
    await page.goto(address)
    await ready(page)
  }
  expect(errors).toEqual([])
})

// React holds back a part of the page that is too big. The title must not be in one.
test('the title of a book is in the first piece of its page', async ({
  request,
}) => {
  // The first visit makes the page, and the ones after it get the finished page.
  await expect
    .poll(async () => {
      const page = await (await request.get('/book/84')).text()
      const heldBack = page.indexOf('<div hidden id="S:')
      return page.includes('<h1') && page.indexOf('<h1') < heldBack
    })
    .toBe(true)
})
