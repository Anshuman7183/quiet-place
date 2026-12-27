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

## A death year must be in both catalogue files

Gutenberg's RDF file drops the question mark from uncertain years, and its CSV file keeps it. We store a death year only if both files agree and neither doubts it.
This makes 271 more books link-only than the RDF years alone, among them Plato and Homer. They are clearly old enough, but their death years are not certain, and the rule allows no exceptions.

## Which roles count for copyright

Authors, translators and editors count, as rule 5 says. Compilers are treated as editors and adapters as authors, because they shaped the words.
Illustrators, contributors and writers of introductions are stored as "other" and don't block a book. 298 eligible books have such a writer who would not pass the rule, so Stage 3 must look at them before hosting one.

## Genres from a table of rules

`genres.py` maps Gutenberg's shelves, subjects and library classes to 21 genres. The first match in the list is the main genre, and fiction and non-fiction use separate rules.
It is easy to read, easy to correct and gives the same answer every time, which an AI model would not. 0.4% of books fall in "Other", because Gutenberg has not classified them yet.

## Download counts in their own table

Almost every download count changes each week, and Postgres copies a whole row to change one number. With the count inside `books`, one weekly update grew the catalogue from 213 to 351 MB.
In `book_popularity` the same update adds 5 MB.

## Search inside Postgres

`search_books` first looks for books with every word, using Postgres full-text search. With fewer than 20 hits it also looks for similar spellings in titles and names, using trigrams. Popular books get a small bonus.
There is no extra search service to run or pay for. It does not understand meaning. That comes in Stage 7.

## The pipeline has its own database login

The role `pipeline` can change catalogue rows and nothing else. If its password leaked, nobody could change tables or, later, read user data.
Each load is one transaction, so a failure leaves the old catalogue in place. It refuses to run if the new file has 5% fewer books.
