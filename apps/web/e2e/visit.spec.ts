import { expect, test } from '@playwright/test'

test('search from the home page with the keyboard', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const field = page.getByRole('combobox', { name: 'Search all books' })
  await expect(async () => {
    await page.keyboard.press('/')
    await expect(field).toBeFocused({ timeout: 500 })
  }).toPass()
  await page.keyboard.type('moby dick', { delay: 30 })
  const first = page.getByRole('option').first()
  await expect(first).toContainText('Moby Dick')
  await page.keyboard.press('Escape')
  await expect(first).toBeHidden()
  await expect(field).toHaveValue('moby dick')
  await page.keyboard.type(' ')
  await page.keyboard.press('Backspace')
  await field.fill('dracula')
  await expect(first).toContainText('Dracula')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/book/345')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dracula')
})

for (const [typed, title] of [
  ['sherl', 'Sherlock Holmes'],
  ['frankens', 'Frankenstein'],
  ['dracu', 'Dracula'],
  ['tago', 'Gitanjali'],
  ['pride and prej', 'Pride and Prejudice'],
  ['invnted book', /invented book/i], // a spelling mistake
] as const)
  test(`suggestions for “${typed}”`, async ({ page }) => {
    await page.goto('/')
    const first = page.getByRole('option').first()
    await expect(async () => {
      await page.getByRole('combobox').fill(typed)
      await expect(first).toContainText(title, { timeout: 2_000 })
      await page.getByRole('combobox').fill('')
    }).toPass()
  })

test('the words of a search go to Browse', async ({ page }) => {
  await page.goto('/')
  const field = page.getByRole('combobox', { name: 'Search all books' })
  await field.fill('tagore')
  await field.press('Enter')
  await expect(page).toHaveURL('/browse?q=tagore')
  await expect(page.getByRole('link', { name: /Gitanjali/ })).toBeVisible()
})

test('filters live in the address', async ({ page }) => {
  await page.goto('/browse')
  await page.getByText('More filters').click()
  await page.getByRole('checkbox', { name: 'Famous books' }).check()
  await expect(page).toHaveURL('/browse?famous=yes')
  await page
    .getByRole('navigation', { name: 'Genres' })
    .getByRole('link', { name: /^Poetry/ })
    .click()
  await expect(page).toHaveURL('/browse?genre=poetry&famous=yes')
  const books = page.getByRole('region', { name: 'Books' })
  await expect(books.getByRole('status')).toHaveText('2 books')
  await page.goBack()
  await expect(page).toHaveURL('/browse?famous=yes')
  await expect(books.getByRole('status')).toHaveText('24 books')
  await page
    .getByRole('list', { name: 'Chosen filters' })
    .getByRole('link', { name: 'Clear all' })
    .click()
  await expect(page).toHaveURL('/browse')
})

test('the second page starts at the top', async ({ page }) => {
  await page.goto('/browse')
  await page.getByRole('link', { name: 'Next' }).click()
  await expect(page).toHaveURL('/browse?page=2')
  await expect(page.getByText('Page 2 of')).toBeVisible()
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(100)
})

test('old addresses still work', async ({ page }) => {
  await page.goto('/catalogue?genre=poetry')
  await expect(page).toHaveURL('/browse?genre=poetry')
})

test('the first press takes a book off the shelf, the second opens it', async ({
  page,
}) => {
  await page.goto('/browse?view=shelf')
  const book = page.getByRole('link', { name: 'Dracula, Bram Stoker' })
  await expect(async () => {
    await book.press('Enter')
    await expect(book).toHaveAttribute('aria-current', 'true', { timeout: 500 })
  }).toPass()
  await expect(page).toHaveURL('/browse?view=shelf')
  await expect(page.getByText('This summary was invented')).toBeVisible()
  await book.press('Enter')
  await expect(page).toHaveURL('/book/345')
})

test('every shelf is filled as far as it goes', async ({ page }) => {
  await page.goto('/browse?view=shelf')
  const link = page.getByRole('link', { name: 'Dracula, Bram Stoker' })
  const shelves = page.locator('ul', { has: link })
  // Room that is left at the end of a shelf, minus the width of the next book.
  const wasted = await shelves.evaluate((list) => {
    const books = [...list.children] as HTMLElement[]
    return books.flatMap((book, index) => {
      const next = books[index + 1]
      if (!next || next.offsetLeft > book.offsetLeft) return []
      const left = list.clientWidth - book.offsetLeft - book.offsetWidth
      return [left - next.offsetWidth]
    })
  })
  expect(wasted.length).toBeGreaterThan(0)
  expect(Math.max(...wasted)).toBeLessThan(8) // the gap and the edge
  // The last book of a shelf has the least room for its cover.
  const last = await shelves.evaluate((list) => {
    const books = [...list.children] as HTMLElement[]
    return books.findIndex(
      (book, index) => (books[index + 1]?.offsetLeft ?? 0) < book.offsetLeft,
    )
  })
  const book = shelves.getByRole('link').nth(last)
  await expect(async () => {
    await book.press('Enter')
    await expect(book).toHaveAttribute('aria-current', 'true', { timeout: 500 })
  }).toPass()
  await page.waitForTimeout(800) // the cover is still turning
  const cover = await book.locator('[data-cover]').boundingBox()
  const width = page.viewportSize()?.width ?? 0
  expect(cover && cover.x + cover.width).toBeLessThanOrEqual(width)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
})

test('a book page tells what is known, and where to read', async ({ page }) => {
  await page.goto('/book/1342')
  await expect(page.getByText('1775 to 1817').first()).toBeVisible()
  await expect(page.getByText(/written by a computer/).first()).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Read', exact: true }),
  ).toHaveAttribute('href', '/book/1342/read')
  await expect(
    page.getByRole('link', { name: 'See the original at Project Gutenberg' }),
  ).toHaveAttribute('href', 'https://www.gutenberg.org/ebooks/1342')
  const lid = page.getByRole('button', { name: /^Open the cover/ })
  await lid.click()
  await expect(
    page.getByRole('button', { name: 'Close the book' }),
  ).toHaveAttribute('aria-expanded', 'true')
})

test('the slider shows who was alive', async ({ page }) => {
  await page.goto('/')
  const slider = page.getByRole('slider', { name: 'Year' })
  await expect(slider).toHaveAttribute('aria-valuetext', /^1890, \d+ writers/)
  await slider.focus()
  await page.keyboard.press('Home')
  await expect(slider).toHaveAttribute(
    'aria-valuetext',
    '600 BC, 0 writers alive',
  )
})

test('genres, languages and authors have their own pages', async ({ page }) => {
  await page.goto('/#genres')
  await page.getByRole('link', { name: /^Drama/ }).click()
  await expect(page).toHaveURL('/genre/drama')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Drama')
  await page.goto('/book/1513')
  await page.getByRole('link', { name: 'English' }).click()
  await expect(page).toHaveURL('/language/english')
  await page.goto('/book/1513')
  await page.getByRole('link', { name: 'William Shakespeare' }).first().click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'William Shakespeare',
  )
  await expect(page.getByText('1564 to 1616. 1 book here.')).toBeVisible()
})

test('the page of all writers follows the year', async ({ page }) => {
  await page.goto('/time?year=1800')
  const slider = page.getByRole('slider', { name: 'Year' })
  await expect(slider).toHaveAttribute('aria-valuetext', /^1800, \d+ writers/)
  await expect(page.getByRole('link', { name: /Jane Austen/ })).toContainText(
    'Turned 25',
  )
  await slider.press('Home')
  await expect(page).toHaveURL('/time?year=-600')
  await expect(
    page.getByText('We know nobody who was alive in 600 BC.'),
  ).toBeVisible()
})

test('uncertain years have "about" before them', async ({ page }) => {
  await page.goto('/time?year=1830')
  await expect(page.getByText('Turned about 30')).toBeVisible()
  await expect(page.getByText('about 1800 to 1870')).toBeVisible()
  await page.goto('/author/1001')
  await expect(page.getByText('about 1800 to 1870. 1 book here.')).toBeVisible()
})

test('robots may open famous books and no others', async ({ request }) => {
  const rules = await (await request.get('/robots.txt')).text()
  expect(rules).toContain('Allow: /book/1342$')
  expect(rules).toContain('Disallow: /book/')
  const list = await (await request.get('/sitemap.xml')).text()
  expect(list).toContain('/genre/poetry</loc>')
  expect(list).toContain('/language/french</loc>')
  expect(list).toContain('/book/1342</loc>')
  expect(list).not.toContain('/book/90001</loc>')
})

test('adult books have a genre of their own, and the home page has none', async ({
  page,
}) => {
  const book = page.getByRole('link', { name: /An invented book for adults/ })
  await page.goto('/browse?genre=poetry&sort=title')
  await expect(
    page.getByRole('link', { name: /Invented/ }).first(),
  ).toBeVisible()
  await expect(book).toHaveCount(0)
  for (const path of ['/browse', '/browse?genre=adult', '/genre/adult']) {
    await page.goto(path)
    await expect(book.first()).toBeVisible()
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Adult')
  await page.goto('/browse?q=book+for+adults')
  await expect(book.first()).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('link', { name: /^Adult/ })).toBeVisible()
  await expect(book).toHaveCount(0)
  await page.getByRole('combobox').first().fill('book for adults')
  await expect(page.getByRole('option', { name: /for adults/ })).toBeVisible()
})

test('the rows below a book come after it', async ({ page }) => {
  await page.goto('/book/36') // The War of the Worlds
  await expect(
    page.getByRole('heading', { name: 'More by H. G. Wells' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /Time Machine/ })).toBeVisible()
  await page.goto('/book/5200') // Metamorphosis, the only one by Kafka here
  await expect(
    page.getByRole('heading', { name: 'Books like this one' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: /Crime and Punishment/ }),
  ).toBeVisible()
  await expect(page.getByText(/^Also /).first()).toBeVisible()
  await expect(page.getByText('An invented book for adults')).toHaveCount(0)
})

test('covers far down the home page come when the reader is close', async ({
  page,
}) => {
  await page.goto('/')
  const part = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'Famous books' }),
  })
  await expect(async () => {
    await part.scrollIntoViewIfNeeded()
    await expect(part.locator('[data-cover] svg').first()).toBeVisible({
      timeout: 1_000,
    })
  }).toPass()
  // The text of a book is there from the start, for robots and without a script.
  const html = await (await page.request.get('/')).text()
  expect(html).toContain('Mary Shelley')
})

test('the light of the home page moves, and can be held', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const light = page.locator('[class$="_light"]')
  const place = () =>
    light.evaluate((element) => element.getBoundingClientRect().left)
  const moves = async () => {
    const before = await place()
    await page.waitForTimeout(700)
    return Math.abs((await place()) - before) > 1
  }
  await expect.poll(moves).toBe(true)
  const hold = page.getByRole('button', { name: 'Hold the light still' })
  await hold.click()
  expect(await moves()).toBe(false)
  await page.getByRole('button', { name: 'Let the light move' }).click()
  await expect.poll(moves).toBe(true)
})
