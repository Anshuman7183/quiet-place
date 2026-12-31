# After a break

The site needs no computer and no person. This page is for the day when something doesn't work, or when the work goes on.

## Is everything well? Two minutes

1. Open https://quiet-place-eight.vercel.app/status. "Database" must say "Working". "AI service" can need a minute, because it sleeps.
2. Search for "whale", open Moby Dick and press "Read".
3. Look at the [Actions](https://github.com/Anshuman7183/quiet-place/actions) on GitHub. "Catalogue" and "Health check" should be green.

## What can happen

| What you see                                  | Reason                                                                                                      | What to do                                                                                                                                                                                     |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "The catalogue is not answering" for a minute | The free database is busy                                                                                   | Press "Try again"                                                                                                                                                                              |
| The same for more than an hour                | Supabase paused the project. It does that after a week with too little use                                  | [Supabase](https://supabase.com/dashboard) > the project > "Resume project". It takes some minutes. Possible for a year                                                                        |
| No runs in Actions for weeks                  | GitHub stops scheduled jobs after 60 days without a change in the repo                                      | Actions > "Catalogue" > "Enable workflow". The same for "Health check"                                                                                                                         |
| "Catalogue" is red                            | A file at Project Gutenberg was missing or looked wrong. The old catalogue stays                            | Open the run and press "Re-run jobs". If it is red again, read the last lines                                                                                                                  |
| "Health check" is red, but the site works     | The AI service took more than 4 minutes to wake up                                                          | Nothing. Look again after the next run                                                                                                                                                         |
| The whole site says that it is paused         | A monthly limit of Vercel was reached                                                                       | [Vercel](https://vercel.com/dashboard) > the project > "Usage". Don't add a card. See [LIMITS](LIMITS.md)                                                                                      |
| A new version broke the site                  |                                                                                                             | Vercel > the project > "Deployments" > the version before > "Instant Rollback"                                                                                                                 |
| "Check price" finds nothing                   | The key of Google Books or its daily limit                                                                  | Nothing else depends on it. The key is `GOOGLE_BOOKS_API_KEY` in Vercel's settings                                                                                                             |
| "Ask" shows only passages                     | The reader did not turn the AI on, the service sleeps, the free limit is reached, or Google ended the model | Without a "yes" this is right. Otherwise wait a minute. If it stays, look at [when models end](https://ai.google.dev/gemini-api/docs/deprecations) and set `GEMINI_MODEL` in Render's settings |
| A book from Project Gutenberg doesn't open    | Its mirror is slow or down                                                                                  | Try later, or use the link beside "Read"                                                                                                                                                       |
| A scan stays empty                            | The Internet Archive is slow or down                                                                        | The same                                                                                                                                                                                       |
| My shelf is empty                             | It lives in one browser. Its data was deleted, or it is another device                                      | It can't be brought back                                                                                                                                                                       |

## Why Supabase should not pause

Vercel opens `/api/health` four times a day, and that reads one row (`apps/web/vercel.json`). Supabase says that a few requests a day are enough. Unlike the jobs on GitHub, Vercel's page names no end after quiet weeks. It also says that a run can be missed now and then, so there are four.

They are in Vercel under the project > "Settings" > "Cron Jobs".

## Locking the AI with a code, or turning it off

Everything is in [Render](https://dashboard.render.com) > `quiet-place-ai` > "Environment". After saving, the service starts again, which takes a minute or two.

- **Lock it:** add `ASK_ACCESS_CODE` with at least 16 random letters and numbers, and save. From then on "Ask" shows "I have an access code", and only people with the code get answers from the AI. Give it to adults only. To shut somebody out, change the code
- **Open it again:** remove `ASK_ACCESS_CODE`
- **Turn it off for everybody:** remove `GEMINI_API_KEY`. Readers still get the passages
- **More or fewer questions a day:** `ALL_QUESTIONS_A_DAY`, for all readers together. Keep it below [the free limit](https://aistudio.google.com/rate-limit)

To check: open a book, press "Ask" and wait until the service is awake. Never add a card or billing at Google. Then the worst that can happen is that the free limit is used up.

## Going on with the work

1. Get the newest version, and check that everything still works (PowerShell):

   ```powershell
   cd D:\projects\quiet-place
   git checkout main
   git pull
   pnpm install
   pnpm lint; pnpm typecheck; pnpm test
   ```

2. Read [CLAUDE.md](../CLAUDE.md), [PROGRESS](PROGRESS.md), [PLAN](PLAN.md) and [DECISIONS](DECISIONS.md), in this order.
3. Look at the [open pull requests](https://github.com/Anshuman7183/quiet-place/pulls). A draft is work that is not live.
4. Free limits change. Compare [LIMITS](LIMITS.md) with the official pages before you rely on a number.
5. Look for security updates: `pnpm audit`, and the tab "Security" on GitHub.
6. With an AI coding tool, begin with: "I come back after a long break. Change nothing yet. Read CLAUDE.md and docs/AFTER-A-BREAK.md, check the site, and tell me what works, what is broken and what the next step is."

Any small change on `main` starts the 60 days of GitHub again.
