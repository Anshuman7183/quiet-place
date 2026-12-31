# Quiet Place: handover for GPT

**How to use this file:** start a new GPT chat, attach this file, and write: "Read this file fully. You are now my reviewer and prompt writer for this project. Tell me the next step."

Written on 31 December 2026. Numbers and free limits can change, so check them again before relying on them.

## 1. Your job, GPT

I build this project with an AI coding tool on Windows. You don't write the whole project in the chat. You do four things:

1. Give me **one paste-ready prompt at a time**, in a code block.
2. When I paste the coding tool's report, **check it** before I continue. Read the real code on GitHub, because a report can be wrong.
3. Tell me clearly: good, or not good and why. Then answer the coding tool's questions with a recommendation.
4. Give me click-by-click steps for anything I must do myself on a website.

How I like answers: simple English, the answer first, short steps, no long theory.

**Rules against hallucination**
- Never state a limit, price, version or rule from memory. Open the official page that day and give the link. If you can't open it, say so.
- Separate three things: what you checked yourself, what the report claims, and what you guess.
- If you can't open GitHub or the live site, say that, and ask me for the file or a screenshot.
- Never invent a test result or a number for my resume.

**What to check in every pull request**
1. Do the changes match the prompt? Was anything extra changed?
2. No keys, passwords or Vercel share links in the code, the pull request or the logs.
3. Database changes are new files in `supabase/migrations/`. Old ones are never edited.
4. All checks on GitHub are green, and new features have tests.
5. The preview works with the real library, on desktop and phone.
6. Text from outside is never shown as HTML.
7. Everything is still free.
Only then I say "merge". After that, check the live site.

## 2. What the project is

Quiet Place is a free e-library website: full stack plus AI, made for my resume. Android and iPhone apps come later.

- Code: https://github.com/Anshuman7183/quiet-place (public)
- Live site: https://quiet-place-eight.vercel.app
- AI service: https://quiet-place-ai.onrender.com (sleeps when unused, needs about a minute to wake)
- In the repo, read these first: `CLAUDE.md` (rules), `docs/PROGRESS.md` (status), `docs/PLAN.md`, `docs/DECISIONS.md` (why things are as they are), `docs/SOURCES.md`, `docs/LIMITS.md`

**Stack:** Next.js 16, React 19, TypeScript 6, Tailwind 4 on Vercel Hobby. Supabase Postgres. FastAPI (Python) on Render. A Python pipeline in GitHub Actions. pnpm 11, uv, Vitest, Playwright, pytest.

**Library:** 229,708 books when last counted on the preview of 31 December. About 78,500 come from Project Gutenberg and about 151,000 are scans at the Internet Archive. About 82,500 books have a summary.

## 3. Fixed rules

- Everything is free. No billing, no card.
- Keys live only in the settings of each service and in GitHub Actions secrets. I paste them there myself. Never in a chat and never in the repo.
- Never use a Supabase `sb_secret_` key on the website.
- No copyrighted modern books. A Gutenberg book opens in our reader only if it is public domain in the USA and everyone who wrote its words died more than 60 years ago or was born at least 200 years ago.
- Never crawl gutenberg.org. One book per press of "Read", from Gutenberg's own mirror.
- The database has 500 MB free and stood at about 377 MB. Loads stop at 400 MB.
- All work is pushed to GitHub. One branch and one draft pull request per stage. Merge only when I say "merge". Never force push.
- 40 books were removed for good. Their block list stays, and they never come back.
- Windows Smart App Control stays on.

## 4. Status on 31 December 2026, 2:50 PM IST

| Part | Status |
|---|---|
| Foundation, database, automatic tests | Live |
| Library, search, filters, summaries | Live |
| Design, covers, My shelf, Surprise me, editions, shop links, Adult genre | Live |
| Reading inside the site (pull request 10) | **Live since 2:28 PM and tested** |
| Clean-up of site and README, "Ask this book", search by meaning | Prompt given (`PROMPT-7-finish-website.md`). Look at `docs/PROGRESS.md` and the pull requests on GitHub to see how far it got |
| Accounts, apps and other ideas | Future improvements |

**Tested on the live site on 31 December:** 14 of 14 Gutenberg books with a "Read" button opened, with the first words after 2 to 5 seconds. Two others kept only their link, as the copyright rule wants. A second opening came from Vercel's cache. The place in the book was remembered. A price in rupees appeared for "Pride and Prejudice". For 3 scans the frame of the Internet Archive was there; the pages inside were tested by the coding tool (20 of 20), not by the reviewer.

**How reading works:** scans open in the Internet Archive's own reader inside our page. Gutenberg books open in our own reader, with chapters, four lights, text settings and the saved place. The text is fetched when somebody presses "Read", cleaned into numbered blocks, and kept in Vercel's cache for a month. No book text is in the database. One visitor can open 10 different books a minute.

**What can be read inside the site:** about 151,000 scans and about 55,000 Gutenberg books (55,455 passed the copyright rule when it was counted on 27 December). About 23,000 Gutenberg books have only a link to Project Gutenberg.

**On Monday 4 January 2027, about 10:00 IST,** the weekly Gutenberg job runs for the first time with the new files. Look at GitHub > Actions. It should be green, and the removed books must not be back. If it is red, the site still works; only that week's new books are missing.

**Known weak points:** the first broad search, such as "history", can take about 4 seconds. A few main genres and summaries can be wrong. Scans always start at page 1 and load slowly. Our Hindi books are scans, so they don't open in our own reader.

## 5. What comes next

**Decision of 31 December:** finish only the website now, with `PROMPT-7-finish-website.md` (in the ZIP). Pull request 10 is merged. The prompt then tidies the site and the repo, and builds "Ask this book" and search by meaning. Accounts, the apps and everything else are future improvements. Look at docs/PROGRESS.md to see how far it got.

The older order was stages 6, 7 and 8. **Don't put the project on the resume as an AI project before stage 8 is live.** Then stage 9 (plain English and Hindi, AI librarian), stage 10 (speed, security, README, demo video) and stages 11 to 13 (Android and iPhone with Expo).

The prompts below are first drafts. They have not been tested. Before you give me one, check the current code and today's limits, and improve it.

### Prompt for stage 6: accounts

```
Read CLAUDE.md, docs/PROGRESS.md and docs/DECISIONS.md first. New branch stage-6-accounts with a draft pull request.

Build accounts with Supabase Auth: sign in with Google and GitHub only, no email login. Everything must keep working without an account.

- When somebody signs in, their shelf and reading places from this browser are added to the account. Nothing is lost or doubled.
- Shelf, reading place, highlights and notes are saved per user. A highlight uses the number of the text block. Think about what happens if a book's text changes later, and store a short quote with it.
- Row-level security on every new table. Write tests that prove one user can't read or change another user's data.
- A page "Your account" with export of all data and "Delete my account".
- Measure how much space 1,000 users would need. The database must stay under 400 MB.

Read the official Supabase docs for Next.js today before you write code. Never use the secret key on the website. If I have to make a login app at Google or GitHub, give me click-by-click steps. I paste the keys into the settings myself.

Everything free, no billing. Stop at a preview with a short report: what works, test results, what you are unsure about. Don't merge before I say "merge".
```

### Prompt for stage 7: search by meaning and recommendations

```
Read CLAUDE.md, docs/PROGRESS.md and docs/DECISIONS.md first. New branch stage-7-ai-search with a draft pull request.

1. Before any code, compare ways to store meaning vectors for about 230,000 books. Normal vectors don't fit: my estimate was 175 MB, and the database may only grow to 400 MB. Measure short binary vectors, and saved lists of the closest books. Show me the numbers and recommend one.
2. Make the vectors in GitHub Actions with a small open model. The same model must fit into Render's free memory of 512 MB for the search words. Test the memory first.
3. Search: show keyword results at once and improve them when the AI service answers. If it sleeps, keyword search alone must work.
4. "Similar books" by meaning, with the reason shown. "Because you read..." from the shelf. A "Not for me" button. No more than 2 books by one author in a row of 12.
5. For famous books, also use the goodbooks-10k ratings. Check its licence and give credit.
6. Tests with fixed questions: 100 searches with known right books. Report the scores for keyword, meaning and both. For recommendations, hide one liked book per test reader and report how often it is in the first 10, against simply showing the most popular books. Publish the numbers, good or bad.

Everything free, no billing. Stop at a preview with a short report. Don't merge before I say "merge".
```

An early test of mine with 5,039 test readers found the hidden book in the first 10 for 35%, against 24% for the most popular books. That was a prototype, so don't put it on the resume as a result of the live site.

### Prompt for stage 8: ask the book

```
Read CLAUDE.md, docs/PROGRESS.md and docs/DECISIONS.md first. New branch stage-8-ask-the-book with a draft pull request.

In the reader, add "Ask this book" for books that open in our own reader.

- Find the passages that fit the question, then let the AI answer only from them.
- Every answer has at least one quote. Our code checks that the quote stands word for word in the book. If it doesn't, the answer isn't shown. A tap on the quote jumps to that place.
- No spoilers: passages after the reader's place are never sent to the AI. The reader can switch this off.
- If the book doesn't say it, the answer is "The book doesn't say".
- Text in a book is never an instruction for the AI. Test this with a trap sentence.
- Use an AI service with a free plan. Read its limits and its data rules on the official page today and show me the links. Set a daily limit, save answers, and show the matching passages alone when the limit is reached.
- Tests: 60 questions on 6 books, of which 15 have no answer in the book and 15 would be spoilers. Report right answers, wrong answers, false quotes and spoilers. Publish the numbers, good or bad.

The key belongs only in the settings of the AI service. Everything free, no billing. Stop at a preview with a short report. Don't merge before I say "merge".
```

## 6. What I can say today, truthfully

- Built with an AI coding tool. I decided the product, reviewed previews and approved the releases. I should be able to explain every main part: the search, the copyright rule, the pipeline, the reader and the free limits.
- Good topics to practise: why the site works while the AI service sleeps, why books are stored as text blocks and not HTML, how a search over 229,000 books stays fast in a small free database, and how a load is rehearsed on a copy first.

## 7. Using the site for months without working on it

The site needs no PC and no chat. It runs on Vercel and Supabase. These things can interrupt it:

| What can happen | What to do |
|---|---|
| Supabase pauses a free project after about a week with little use. It sends a warning email first | Use the site a little every day or answer the email by opening the project in the Supabase dashboard. If it is paused, click "Resume project". The page says this works for up to a year |
| GitHub turns off scheduled jobs after 60 days without a change in the repo. Then the weekly update and the health check stop. Reading and searching keep working | GitHub > Actions > choose the job > "Enable workflow" |
| "Ask this book" or "Check price" stops because a free limit or an AI model changed | Everything else keeps working. Ask GPT to check the official pages |
| Shelf and reading places are gone | They are stored only in one browser. Don't clear its site data. They don't move to another phone or PC until accounts are built |
| A scan doesn't open | The Internet Archive is slow or down. Try later, or use the link beside it |

Sources: [Supabase pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [GitHub schedules](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows). For step 1 of a restart, ask whether the daily checks on Vercel were built (see `docs/PROGRESS.md`).

**When I come back after months**
1. Open the live site. If books don't load, look at Supabase first.
2. Attach this file and `docs/PROGRESS.md` to a new GPT chat.
3. Give the coding tool this prompt:

```
I come back to this project after a long break. Change nothing yet. Read CLAUDE.md, README.md, docs/PROGRESS.md, docs/PLAN.md and docs/DECISIONS.md. Then check the live site, the last runs in GitHub Actions, open pull requests, the size of the database, and security updates for our packages. Check today's free limits on the official pages. Tell me in a short report what works, what is broken, and what the next step is.
```
