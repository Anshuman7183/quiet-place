# Quiet Place: rules for every session

Start by reading `docs/PROGRESS.md` (where we are) and `docs/PLAN.md` (what comes next). After a long break, read `docs/AFTER-A-BREAK.md` too.

1. Everything must be free. Never turn on billing or add a card. If something needs payment, stop and tell the owner.
2. Don't guess. Before using a library, service or limit, read its official docs that day. If you can't confirm something, say so.
3. Never invent data, results or scores. Fake data is allowed only inside tests.
4. Secrets live only in each service's own settings and in GitHub Actions secrets. Use a `.env` file that Git ignores only when a local test really needs it. Never print, log or commit one. The owner pastes keys in.
5. Host a book only if it is marked public domain in the USA, and everyone who wrote any of the words passes: authors, translators, editors, contributors, and writers of introductions, notes or other parts. A person passes with a known death year where `death year + 60 < current year`, or if they were born at least 200 years ago. Illustrators don't count, because we leave pictures out. Everything else is link-only.
6. Never crawl gutenberg.org. Use only its catalogue files, its documented harvest address with a 2-second wait, or an official mirror. The live site never fetches from www.gutenberg.org. Only after somebody presses "Read", it fetches that one book from Gutenberg's own mirror, never in advance and never for robots.
7. Keep the code simple enough for the owner to explain in an interview. Add a package only when it is needed, and write each big decision in `docs/DECISIONS.md` in 3 to 5 lines.
8. GitHub is the only home of the project. Commit and push after every small finished piece, and keep `docs/PROGRESS.md` up to date. Use one branch for each piece of work, open a draft pull request at the start, and keep pushing to it. Merge only when the owner says "merge". Never force push or rewrite history.
9. If the owner has to run something, give PowerShell commands, because the owner is on Windows.
10. Every piece of work ends with tests passing, a short report, and a stop.

## Useful to know

- The repo is public. Check for secrets before every push, and add new files by name, so that no private note gets in.
- Heavy jobs run in GitHub Actions, not on the owner's PC.
- The owner's PC has Windows Smart App Control on, which blocks unsigned programs. pnpm 12, mypy and the Supabase CLI don't start there. Don't turn the protection off: use pnpm 11 and pyright, and run the Supabase CLI in GitHub Actions.
- In `pipeline/`, use `uv run python -m pyright` and `uv run python -m pytest` on that PC, because the small `.exe` files uv makes can be blocked too.
- Full catalogue loads run in GitHub Actions: the "Catalogue" workflow, as a rehearsal on a throwaway database or live.
- Books from Open Library have ids from 1,000,000,000 and are refreshed by hand, at most a few times a year. See `pipeline/README.md`. The weekly Gutenberg job must never touch them.
- A load stops if the database would pass 450 MB. Never raise it above that, and stay on the free plan.
- Applied migrations are never edited. Add a new file in `supabase/migrations/`.

## Checks

```powershell
pnpm install
pnpm lint; pnpm format:check; pnpm typecheck; pnpm test; pnpm build
cd services/api
uv sync
uv run ruff check .; uv run ruff format --check .; uv run pyright; uv run pytest
cd ../../pipeline
uv sync
uv run ruff check .; uv run ruff format --check .; uv run python -m pyright; uv run python -m pytest
```
