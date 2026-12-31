# Quiet Place

A free website to find, open and read about 230,000 public-domain books, without an account and without ads.

**Live site: https://quiet-place-eight.vercel.app**

![The home page in the evening light](docs/images/home.jpg)

|                                                                    |                                                                                |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| ![A search for "whale", with drawn covers](docs/images/browse.jpg) | ![The page of Moby Dick](docs/images/book.jpg)                                 |
| ![Reading Moby Dick at night](docs/images/reading.jpg)             | ![Walk through time: the writers who were alive in 1890](docs/images/time.jpg) |

![Three pages on a phone](docs/images/phone.jpg)

These are pictures of the live site from 31 December 2026.

## What it can do

- **Search** titles, writers and subjects, with spelling help, filters and the number of books behind each filter
- **Read on the site:** books from Project Gutenberg in our own reader, with chapters, four kinds of light, text settings and a place that is remembered. Scans open in the Internet Archive's own reader
- **Drawn covers** for every book, made from its title and genre. No image files are stored
- **Walk through time:** see which writers were alive in the same year
- **Ask this book:** shows the passages that have the words of your question, up to the page you have reached. Readers of 18 and older can also turn on an answer from an AI, with quotes that our own code has checked word for word
- **My shelf** and "Continue reading", saved only in the visitor's browser
- **37 subject genres**, a page for each writer and language, similar books, several editions on one card, and "Surprise me"
- **Buy a copy:** links to Indian shops, and a price from Google Books when somebody asks for it. We earn nothing from it

## How the parts work together

```mermaid
flowchart LR
    reader([Reader]) --> web[Website<br/>Next.js on Vercel]
    web --> db[(Catalogue<br/>Supabase Postgres)]
    web -- "one book, after Read" --> mirror[Project Gutenberg's<br/>mirror]
    reader -- "scans, in a frame" --> archive[Internet Archive]
    pipeline[Pipeline<br/>Python in GitHub Actions] -- "every Monday" --> db
    reader -- "a question, only<br/>after a yes" --> ai[AI service<br/>FastAPI on Render]
    ai -- "passages" --> gemini[Gemini,<br/>free plan]
```

The website doesn't need the AI service. "Ask" finds the best passages in the browser, for everybody. Only an answer in words needs the service.

## Why these tools

| Part       | Tool                                     | Reason                                                                                        |
| ---------- | ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| Website    | Next.js 16, React 19, TypeScript         | Ready-made pages from a cache, with fresh parts that follow. One language for page and server |
| Look       | Tailwind CSS 4 and CSS modules           | Colours and sizes are defined once, for three kinds of light                                  |
| Database   | Supabase Postgres                        | Its own full-text search is enough, so there is no search service to run                      |
| Catalogue  | Python, run by GitHub Actions            | Good at large files, and a heavy job never slows the website                                  |
| AI service | FastAPI on Render                        | Holds the key of the AI, checks its quotes, and may sleep without stopping the site           |
| Checks     | Vitest, Playwright, axe, pytest, pyright | The whole path is tested, also in a real browser against a real database with invented books  |

Everything runs on free plans. The reasons for each big decision are in [DECISIONS.md](docs/DECISIONS.md).

## Numbers

| What                                      | Result                                                                                                         | How it was measured                                                                       |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Books                                     | 229,708                                                                                                        | Counted in the live database on 30 December 2026                                          |
| Of them, books our own reader may open    | 55,455                                                                                                         | The same count. 151,165 are scans, and the rest only have a link                          |
| Size of the database                      | about 380 MB of 500                                                                                            | The same day                                                                              |
| Real books that opened in our reader      | 40 of 40                                                                                                       | In Chrome on a PC, 31 December 2026. The first words came after 1.9 seconds in the middle |
| Books with a reader page on the live site | 9 of 9, first words after 1.6 to 4.1 s; about 1 s from the cache                                               | In Chrome, desktop and phone sizes, 31 December 2026                                      |
| Scans that opened and turned pages        | 20 of 20                                                                                                       | In Chrome, in 8 to 25 seconds, because the Archive is slow                                |
| Lighthouse, phone: home, Browse, a book   | 97, 91, 99; accessibility 100                                                                                  | Middle of 5 runs on a GitHub computer against the live site, 31 December 2026             |
| Books with a price in rupees              | 13 of 20                                                                                                       | 18 well-known books and 2 scans, asked through the live site, 31 December 2026            |
| Automatic tests                           | 204 + 177 for the website, 291 for the pipeline, 54 for the AI service, and browser tests on desktop and phone | On every pull request                                                                     |

## Run it

You need Node.js 24.15 or newer, [pnpm](https://pnpm.io/installation) 11, and [uv](https://docs.astral.sh/uv/getting-started/installation/). These commands are for PowerShell.

Website, at http://localhost:3000. It starts without any settings, but shows no books. To connect it, copy `.env.example` to `apps/web/.env.local` and fill it in.

```powershell
pnpm install
pnpm dev
```

AI service, at http://localhost:8000:

```powershell
cd services/api
$env:SUPABASE_URL = "https://your-project-ref.supabase.co"
$env:SUPABASE_PUBLISHABLE_KEY = "sb_publishable_your_key"
uv run uvicorn app.main:create_app --factory --port 8000
```

Catalogue pipeline. This downloads about 150 MB from Project Gutenberg, at most once a week, and changes no database:

```powershell
cd pipeline
uv run quiet-place-pipeline catalogue --dry-run
```

## Tests

```powershell
pnpm lint; pnpm format:check; pnpm typecheck; pnpm test; pnpm build
cd services/api
uv run ruff check .; uv run ruff format --check .; uv run pyright; uv run pytest
cd ../../pipeline
uv run ruff check .; uv run ruff format --check .; uv run python -m pyright; uv run python -m pytest
```

GitHub Actions runs these on every pull request and on `main`. It also runs the browser tests, builds the Docker image, tests who can read and write in the database, and scans the whole history for secrets.

## Known limits

- The search looks for words, not for meaning. The first broad search after a quiet time, such as "history", can take some seconds
- The free database can stop answering for a moment. The site then offers "Try again"
- Our own reader opens a book only if its writers, translators and editors died long enough ago. The others keep their link to Project Gutenberg
- Scans always start at their first page and load slowly. Hindi books are only here as scans
- Genres come from rules, so some are wrong. Most summaries were written by a computer at Project Gutenberg, and the site says so
- "Ask" works only in our own reader and looks for the words of the question. Answers from the AI can be wrong, and at most 40 questions a day are answered for all readers together
- The AI is on Google's free plan. Its [terms](https://ai.google.dev/gemini-api/terms) are not written for sites that people under 18 are likely to use, nor for consumer use, and a public library comes close to both. The owner knows this and has opened the AI for now, after a notice and a "yes" from readers of 18 and older. One setting locks it with an access code. In the European Economic Area, Switzerland and the UK there are no AI answers, because Google asks for a paid plan there
- The shelf and the reading places live in one browser and don't move to another device

## Future improvements

None of these exist yet:

- Android and iPhone apps with Expo
- Accounts that sync the shelf and notes
- Better recommendations
- Plain English and Hindi versions of books
- An AI librarian
- Openly licensed comics, such as Pepper&Carrot
- Hindi books in our own reader

## Built with an AI coding tool

An AI coding tool, Claude Code, wrote the code. I decided what to build and set the rules, such as the copyright rule, the free plans only, and what may be hosted. I reviewed the previews, approved each change to the live database, and approved each release. The decisions are written down in [DECISIONS.md](docs/DECISIONS.md), and every pull request is open to read.

## Sources and licences

- [Project Gutenberg](https://www.gutenberg.org): catalogue (public domain) and texts. The texts are shown without its name and licence, as its [licence](https://www.gutenberg.org/policy/license.html) asks
- [Open Library](https://openlibrary.org) and the [Internet Archive](https://archive.org): details and scans. We link to the scans and copy none
- [Google Books](https://books.google.com): prices, shown with its sign and never stored

What each source allows, and what we do, is in [SOURCES.md](docs/SOURCES.md). The code is under the [MIT License](LICENSE). It covers our code, not the books.

## More

[Where the project stands](docs/PROGRESS.md) · [Plan](docs/PLAN.md) · [Decisions](docs/DECISIONS.md) · [Free limits](docs/LIMITS.md) · [After a long break](docs/AFTER-A-BREAK.md)

Anshuman Anand Nayak
