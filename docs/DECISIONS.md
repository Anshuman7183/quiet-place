# Decisions

## TypeScript 6.0, not 7

TypeScript 7.1 is out, but `typescript-eslint` 8.77 and `eslint-config-next` 16.5 accept only versions below 6.1. The Next.js docs also say that ESLint fails to load when TypeScript 7 is installed directly.
We use 6.0.3, the newest version every tool supports. Move to 7 when those two packages allow it.

## pnpm 11, not 12

pnpm 12 ships as an unsigned Windows program, and Smart App Control on the development PC blocks it. pnpm 11 is plain JavaScript that runs on Node.js.
Vercel supports both. The version is pinned in `package.json`, so every machine uses the same one.

## Shared package without its own build

`packages/shared` exports its TypeScript source directly. Next.js compiles it as part of the web build, so there is no second build step and no stale output.
The web build in CI is therefore also the build check for the shared package.

## pyright for Python types

mypy's compiled files are blocked by Smart App Control on the development PC. pyright runs on Node.js, does the same job, and gives the same result here and in CI.

## Migrations run in GitHub Actions

The Supabase CLI is an unsigned program that the development PC blocks, so `migrate.yml` runs it instead. The database password then lives only in GitHub Actions secrets.
It is started by hand, after CI has run the same files on an empty Postgres and checked who can read and write.

## No secrets in the web app or the AI service

Both read the database through Supabase's Data API with the publishable key, which is made to be public. Row-level security limits it to reading.
Only the pipeline will hold a key that can write. If Vercel or Render leaked every setting, nobody could change the catalogue.

## The browser asks the AI service directly

The home page is sent as ready-made HTML, and the database state streams in. The browser then calls the AI service itself, so a sleeping Render service never delays the page.
The cost is that the service must list our sites in its CORS settings.
