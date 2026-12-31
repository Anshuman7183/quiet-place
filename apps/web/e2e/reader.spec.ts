import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'

// The text and the scan are invented. No test asks Project Gutenberg or archive.org.
const BOOK = '/book/1342'
const LINK_ONLY = '/book/2641' // its writer died in 1970
const words = 'These words were invented for a test. '.repeat(12)
const chapter = (first: number, name: string) => ({
  first,
  blocks: [
    { kind: 'heading', level: 2, runs: [name] },
    ...Array.from({ length: 19 }, (_, n) => ({
      kind: 'text',
      runs: [`${name}, paragraph ${n + 1}. ${words}`],
    })),
  ],
})
const first = chapter(0, 'One')
first.blocks[1] = {
  kind: 'text',
  runs: [
    'See the note',
    ['[1]', 'u', 'note1'],
    ' and ',
    ['this', 'i'],
  ] as unknown as string[],
}
const last = chapter(40, 'Three')
last.blocks[10] = {
  kind: 'note',
  ids: ['note1'],
  runs: ['A note at the end.'],
} as never
const LINES = [first, chapter(20, 'Two'), last, { parts: 3, blocks: 60 }]
const asText = (lines: unknown[]) =>
  lines.map((line) => `${JSON.stringify(line)}\n`).join('')

async function withText(page: Page, body = asText(LINES), status = 200) {
  let questions = 0
  await page.route('**/api/text/**', (route) => {
    questions++
    return route.fulfill({ status, body, contentType: 'text/plain' })
  })
  return () => questions
}
const isEasyToUse = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([])
}
const heading = (page: Page, name: string) =>
  page.getByRole('heading', { name, exact: true })

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }))

test('a book opens here, only after a press', async ({ page }) => {
  const questions = await withText(page)
  await page.goto(BOOK)
  const read = page.getByRole('link', { name: 'Read', exact: true })
  await read.hover()
  await page.waitForTimeout(400)
  expect(questions()).toBe(0)
  await read.click()
  await expect(page).toHaveURL(`${BOOK}/read`)
  await expect(heading(page, 'One')).toBeVisible()
  expect(questions()).toBe(1)
  await isEasyToUse(page)

  await page.getByRole('button', { name: 'Next chapter: Two' }).click()
  await expect(heading(page, 'Two')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(heading(page, 'Three')).toBeFocused()
  await expect(page.getByText('This is the end of the book.')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(heading(page, 'Two')).toBeFocused()
})

test('the place is remembered, and leads back to it', async ({ page }) => {
  await withText(page)
  await page.goto(`${BOOK}/read`)
  await page.getByRole('button', { name: 'Next chapter: Two' }).click()
  const wanted = page.locator('[data-n="30"]')
  await wanted.evaluate((element) => element.scrollIntoView())
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('places')))
    .toContain('"block":30')
  // The bars are away while somebody reads on.
  await expect(page.getByRole('navigation', { name: 'Reading' })).toHaveCSS(
    'opacity',
    '0',
  )
  for (let visit = 0; visit < 2; visit++) {
    await page.reload()
    await expect(wanted).toBeInViewport()
    await page.waitForTimeout(400)
    expect(await page.evaluate(() => localStorage.getItem('places'))).toContain(
      '"block":30',
    )
  }

  await page.goto('/')
  const row = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'Continue reading' }),
  })
  await row.scrollIntoViewIfNeeded()
  await expect(row.getByText('50%')).toBeVisible()
  await isEasyToUse(page)
  await page.goto(BOOK)
  await page.getByRole('link', { name: 'Continue reading' }).click()
  await expect(wanted).toBeInViewport()
})

test('the chapters and the notes lead to their place', async ({ page }) => {
  await withText(page)
  await page.goto(`${BOOK}/read`)
  await page.getByRole('link', { name: '[1]' }).click()
  await expect(page.getByText('A note at the end.')).toBeInViewport()
  await page.getByRole('button', { name: 'Back to where you were' }).click()
  await expect(page.getByText('See the note')).toBeInViewport()

  await page.getByRole('button', { name: 'Chapters' }).click()
  const list = page.getByRole('dialog', { name: 'Chapters' })
  await expect(list.getByRole('button', { name: 'One' })).toHaveAttribute(
    'aria-current',
    'true',
  )
  await isEasyToUse(page)
  await page.keyboard.press('Escape')
  await expect(list).toHaveCount(0)
  await page.getByRole('button', { name: 'Chapters' }).click()
  await list.getByRole('button', { name: 'Three' }).click()
  await expect(heading(page, 'Three')).toBeFocused()
})

for (const light of ['Day', 'Sepia', 'Evening', 'Night'])
  test(`the text is easy to read by ${light}`, async ({ page }) => {
    await withText(page)
    await page.goto(`${BOOK}/read`)
    await page.getByRole('button', { name: 'Text and light' }).click()
    const panel = page.getByRole('dialog', { name: 'Text and light' })
    await panel.getByText(light, { exact: true }).click()
    await panel.getByRole('slider').press('End')
    await panel.getByText('Narrow').click()
    await isEasyToUse(page)
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-reader]')).toHaveAttribute(
      'data-theme',
      light.toLowerCase(),
    )
    await expect(page.locator('[data-n="1"]')).toHaveCSS('font-size', '32px')
    await isEasyToUse(page)
    await page.setViewportSize({ width: 320, height: 700 })
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    await page.reload()
    await expect(page.locator('[data-n="1"]')).toHaveCSS('font-size', '32px')
  })

test('a text that does not come leads to the original', async ({ page }) => {
  await withText(page, '', 404)
  await page.goto(`${BOOK}/read`)
  await expect(page.getByText('We can’t show this book here.')).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Read it at Project Gutenberg' }),
  ).toHaveAttribute('href', 'https://www.gutenberg.org/ebooks/1342')
  await isEasyToUse(page)

  // Half a book is shown, and says that the rest is missing.
  await page.unroute('**/api/text/**')
  await withText(page, asText([first]))
  await page.reload()
  await expect(heading(page, 'One')).toBeVisible()
  await expect(page.getByText(/The rest of the book didn’t come/)).toBeVisible()
  await page.unroute('**/api/text/**')
  await withText(page)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('button', { name: /^Next/ })).toBeVisible()
})

test('a book that we may not show keeps its link', async ({ page }) => {
  const questions = await withText(page)
  await page.goto(LINK_ONLY)
  await expect(
    page.getByRole('link', { name: 'Read it at Project Gutenberg' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Read', exact: true }),
  ).toHaveCount(0)
  await page.goto(`${LINK_ONLY}/read`)
  await expect(page).toHaveURL(LINK_ONLY)
  expect(questions()).toBe(0)
})

test('reading works if the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    })
  })
  await withText(page)
  await page.goto(`${BOOK}/read`)
  await page.getByRole('button', { name: 'Next chapter: Two' }).click()
  await expect(heading(page, 'Two')).toBeFocused()
})

test('a scan opens in the frame of the Internet Archive', async ({ page }) => {
  let questions = 0
  await page.route('https://archive.org/**', (route) => {
    questions++
    return route.fulfill({
      contentType: 'text/html',
      body: '<html lang="en"><title>Scan</title><main><h1>An invented scan</h1></main></html>',
    })
  })
  await page.goto('/browse?place=archive')
  await page.locator('main a[href^="/book/1"]').first().click()
  const read = page.getByRole('link', { name: 'Read', exact: true })
  await expect(read).toBeVisible()
  await page.waitForTimeout(400)
  expect(questions).toBe(0)
  await read.click()
  const frame = page.locator('iframe')
  await expect(frame).toHaveAttribute(
    'src',
    /^https:\/\/archive\.org\/embed\/[\w-]+$/,
  )
  await expect(
    page.frameLocator('iframe').getByText('An invented scan'),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Open at the Internet Archive' }),
  ).toHaveAttribute('href', /details\/[\w-]+$/)
  const box = await frame.boundingBox()
  expect(box?.height).toBeGreaterThan(500)
  await isEasyToUse(page)
  await page.getByRole('link', { name: /^Back to the page of/ }).click()
  await expect(page).toHaveURL(/\/book\/\d+$/)
})

const QUOTE = 'Two, paragraph 3. These words were invented for a test.'
const CODE = 'an-invented-code'
type Asked = {
  code: string
  question: string
  passages: number[][]
  read_until: number | null
}

/** The assistant is invented too. No test asks Google. */
async function withAssistant(page: Page, answer: unknown, isAwake = true) {
  await page.addInitScript(
    (code) => localStorage.setItem('access-code', code),
    CODE,
  )
  const asked: Asked[] = []
  await page.route('**/health', (route) =>
    route.fulfill({
      status: isAwake ? 200 : 502,
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {},
    }),
  )
  await page.route('**/ask', (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
    }
    if (route.request().method() === 'OPTIONS')
      return route.fulfill({ status: 204, headers })
    asked.push(route.request().postDataJSON() as Asked)
    return route.fulfill({ headers, json: answer })
  })
  return asked
}
async function ask(page: Page, question: string) {
  await page.getByRole('button', { name: 'Ask', exact: true }).first().click()
  await page.getByLabel('Your question').fill(question)
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Ask', exact: true })
    .click()
}

test('a question gets an answer, and its quote leads to the place', async ({
  page,
}) => {
  await withText(page)
  const asked = await withAssistant(page, {
    status: 'answer',
    answer: 'They were invented.',
    quotes: [{ block: 23, text: QUOTE }],
  })
  await page.goto(`${BOOK}/read`)
  await page.getByRole('button', { name: 'Next chapter: Two' }).click()
  await page.locator('[data-n="30"]').evaluate((e) => e.scrollIntoView())
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('places')))
    .toContain('"block":30')
  await page.locator('[data-n="30"]').click() // brings the bars back
  await ask(page, 'Which paragraph was invented?')
  const panel = page.getByRole('dialog', { name: 'Ask this book' })
  await expect(panel.getByText('They were invented.')).toBeVisible()
  await isEasyToUse(page)

  // Nothing after the place of the reader is sent, and no words of the book.
  expect(asked[0]?.read_until).toBe(30)
  expect(asked[0]?.code).toBe(CODE)
  expect(Math.max(...(asked[0]?.passages.flat() ?? []))).toBeLessThanOrEqual(30)
  expect(JSON.stringify(asked[0])).not.toContain('These words')

  await panel.getByRole('button', { name: /Go to this place/ }).click()
  await expect(page.locator('[data-n="23"]')).toBeFocused()
  await page.getByRole('button', { name: 'Back to where you were' }).click()
  await expect(page.locator('[data-n="30"]')).toBeFocused()
})

test('the whole book is searched only if the reader wants it', async ({
  page,
}) => {
  await withText(page)
  const asked = await withAssistant(page, {
    status: 'not_in_book',
    answer: '',
    quotes: [],
  })
  await page.goto(`${BOOK}/read`)
  await expect(heading(page, 'One')).toBeVisible()
  await ask(page, 'What is in chapter Three?')
  const status = page.getByRole('dialog').getByRole('status').last()
  await expect(status).toHaveText(
    'The book doesn’t say, as far as you have read.',
  )
  expect(asked).toEqual([])
  await page.getByLabel(/Search the whole book/).check()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('The book doesn’t say.')
  expect(asked[0]?.read_until).toBeNull()
})

test('while the assistant sleeps, the best passages are there', async ({
  page,
}) => {
  await withText(page)
  await withAssistant(page, null, false)
  await page.goto(`${BOOK}/read`)
  await page.getByRole('button', { name: 'Next chapter: Two' }).click()
  await expect(heading(page, 'Two')).toBeFocused()
  await ask(page, 'Which paragraph was invented?')
  const panel = page.getByRole('dialog')
  await expect(panel.getByRole('status').last()).toHaveText(
    'Waking the assistant, this can take a minute…',
  )
  await expect(
    panel.getByRole('button', { name: /Go to this place/ }).first(),
  ).toBeVisible()
  await isEasyToUse(page)
  await page.keyboard.press('Escape')
  await expect(heading(page, 'Two')).toBeVisible()
})

test('a limit that is reached leaves the passages', async ({ page }) => {
  await withText(page)
  await withAssistant(page, { status: 'limit', answer: '', quotes: [] })
  await page.goto(`${BOOK}/read`)
  await page.getByRole('button', { name: 'Next chapter: Two' }).click()
  await expect(heading(page, 'Two')).toBeFocused()
  await ask(page, 'Which paragraph was invented?')
  const panel = page.getByRole('dialog')
  await expect(panel.getByRole('status').last()).toContainText('free limit')
  await expect(
    panel.getByRole('button', { name: /Go to this place/ }).first(),
  ).toBeVisible()
})

/** Counts everything that goes to the service, and answers for the access code. */
async function withDoor(page: Page, status: number) {
  const calls: { path: string; address: string; body: unknown }[] = []
  await page.route('http://localhost:8000/**', (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
    }
    const request = route.request()
    if (request.method() === 'OPTIONS')
      return route.fulfill({ status: 204, headers })
    const path = new URL(request.url()).pathname
    calls.push({
      path,
      address: request.url(),
      body: request.method() === 'POST' ? request.postDataJSON() : null,
    })
    if (path === '/health') return route.fulfill({ headers, json: {} })
    if (path === '/code') return route.fulfill({ headers, status })
    return route.fulfill({
      headers,
      json: { status: 'not_in_book', answer: '', quotes: [] },
    })
  })
  return calls
}
async function openAsk(page: Page) {
  await withText(page)
  await page.goto(`${BOOK}/read`)
  await page.getByRole('button', { name: 'Next chapter: Two' }).click()
  await expect(heading(page, 'Two')).toBeFocused()
  return page.getByRole('dialog', { name: 'Ask this book' })
}
async function enterCode(panel: Locator, code: string) {
  await panel.getByRole('button', { name: 'I have an access code' }).click()
  await expect(panel.getByLabel('Access code')).toBeFocused()
  await panel.getByLabel('Access code').fill(code)
  await panel.getByRole('button', { name: 'Turn the assistant on' }).click()
}

test('without a code there are passages at once, and nothing leaves the browser', async ({
  page,
}) => {
  const calls = await withDoor(page, 204)
  const panel = await openAsk(page)
  await ask(page, 'Which paragraph was invented?')
  await expect(
    panel.getByRole('button', { name: /Go to this place/ }),
  ).toHaveCount(3)
  await expect(panel).not.toContainText('Google')
  await isEasyToUse(page)

  await panel.getByLabel('Your question').fill('Zebra xylophone?')
  await panel.getByRole('button', { name: 'Ask', exact: true }).click()
  await expect(panel.getByRole('status')).toContainText(
    'No passage has words from your question',
  )
  expect(calls).toEqual([])
})

test('the right code turns the assistant on, until it is removed', async ({
  page,
}) => {
  const calls = await withDoor(page, 204)
  let panel = await openAsk(page)
  await page.getByRole('button', { name: 'Ask', exact: true }).first().click()
  await panel.getByRole('button', { name: 'I have an access code' }).click()
  await expect(panel).toContainText('AI service of Google')
  await expect(panel).toContainText('18 and older')
  await isEasyToUse(page)
  await panel.getByLabel('Access code').fill(CODE)
  await page.keyboard.press('Enter')
  await expect(panel.getByText('The assistant is on.')).toBeFocused()
  await expect(panel).toContainText('AI service of Google')
  await isEasyToUse(page)
  expect(calls.at(-1)).toMatchObject({ path: '/code', body: { code: CODE } })

  // It is still there after the page was opened again.
  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Next chapter: Three' }),
  ).toBeVisible()
  await ask(page, 'Which paragraph was invented?')
  panel = page.getByRole('dialog', { name: 'Ask this book' })
  await expect(panel.getByText('The book doesn’t say')).toBeVisible()
  expect(calls.at(-1)).toMatchObject({ path: '/ask', body: { code: CODE } })
  expect(calls.map(({ address }) => address).join()).not.toContain(CODE)

  const before = calls.length
  await panel.getByRole('button', { name: 'Remove my access code' }).click()
  await panel.getByRole('button', { name: 'Ask', exact: true }).click()
  await expect(
    panel.getByRole('button', { name: /Go to this place/ }).first(),
  ).toBeVisible()
  await expect(panel).not.toContainText('Google')
  expect(calls).toHaveLength(before)
  expect(
    await page.evaluate(() => localStorage.getItem('access-code')),
  ).toBeNull()
})

for (const [status, message] of [
  [401, 'This code is not right'],
  [429, 'too many wrong codes'],
  [503, 'could not be checked'],
] as const)
  test(`a code that is refused with ${status} gets a clear message`, async ({
    page,
  }) => {
    await withDoor(page, status)
    const panel = await openAsk(page)
    await page.getByRole('button', { name: 'Ask', exact: true }).first().click()
    await enterCode(panel, 'wrong')
    await expect(panel.getByRole('status')).toContainText(message)
    await expect(panel.getByText('The assistant is on.')).toHaveCount(0)
    await isEasyToUse(page)
    expect(
      await page.evaluate(() => localStorage.getItem('access-code')),
    ).toBeNull()
  })

test('a code that was changed is removed, and the passages stay', async ({
  page,
}) => {
  await withAssistant(page, null)
  await page.route('**/ask', (route) =>
    route.fulfill({
      status: route.request().method() === 'OPTIONS' ? 204 : 401,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
      },
    }),
  )
  const panel = await openAsk(page)
  await ask(page, 'Which paragraph was invented?')
  await expect(panel.getByText(/no longer works/)).toBeVisible()
  await expect(
    panel.getByRole('button', { name: /Go to this place/ }).first(),
  ).toBeVisible()
  await expect(
    panel.getByRole('button', { name: 'I have an access code' }),
  ).toBeVisible()
})

test('in a blocked country a code is not even sent', async ({ page }) => {
  await page.route('**/api/assistant', (route) =>
    route.fulfill({ json: { isAllowed: false } }),
  )
  const calls = await withDoor(page, 204)
  const panel = await openAsk(page)
  await page.getByRole('button', { name: 'Ask', exact: true }).first().click()
  await enterCode(panel, CODE)
  await expect(panel.getByRole('status')).toContainText('in your country')
  expect(calls).toEqual([])
})
