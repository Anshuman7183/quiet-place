# Quiet Place

**Live site:** https://quiet-place-eight.vercel.app

**AI service:** https://quiet-place-ai.onrender.com/ready. It sleeps when nobody uses it, and then needs about a minute to answer.

A free library of public-domain books for the web, and later for Android and iOS.

**Status: in progress.** You can search and browse about 230,000 books, walk through time with their writers, and see a page for each book, author, genre and language. You can also keep a shelf of books in your browser, without an account. The books come from Project Gutenberg and, as links to scans, from the Internet Archive. You can read them here: scans in the Internet Archive's own reader, and Gutenberg's books in ours, if our copyright rule allows it. See [the plan](docs/PLAN.md) and [the progress](docs/PROGRESS.md).

## How it fits together

```mermaid
flowchart LR
    reader([Reader]) --> web[Web app<br/>Next.js on Vercel]
    web --> db[(Database<br/>Supabase Postgres)]
    reader --> ai[AI service<br/>FastAPI on Render]
    ai --> db
    actions[Pipeline<br/>GitHub Actions] --> db
    actions -. from Stage 3 .-> files[(Book files<br/>Hugging Face)]
    web -. from Stage 5 .-> files
```

Dotted lines are planned. The web app reads the database directly, so it keeps working when the AI service is asleep.

## Run it

You need Node.js 24.15 or newer, [pnpm](https://pnpm.io/installation) 11, and [uv](https://docs.astral.sh/uv/getting-started/installation/). These commands are for PowerShell.

Web app, at http://localhost:3000:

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

The web app starts without any settings and shows both services as "Not set up yet". To connect it, copy `.env.example` to `apps/web/.env.local` and fill it in.

Catalogue pipeline. This downloads about 150 MB from Project Gutenberg, at most once a week, and changes no database:

```powershell
cd pipeline
uv run quiet-place-pipeline catalogue --dry-run
```

## Checks

```powershell
pnpm lint; pnpm format:check; pnpm typecheck; pnpm test; pnpm build
cd services/api
uv run ruff check .; uv run ruff format --check .; uv run pyright; uv run pytest
cd ../../pipeline
uv run ruff check .; uv run ruff format --check .; uv run python -m pyright; uv run python -m pytest
```

GitHub Actions runs these on every pull request and on `main`. It also builds the Docker image, tests the database access rules, and scans the whole history for secrets.

## Author

Anshuman Anand Nayak. The code is under the [MIT License](LICENSE).
