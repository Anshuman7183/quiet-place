# Free limits

Read from the official pages on 27 December 2026, and the parts about the machine, disk, jobs and robots on 29 December. Check them again before relying on a number.

## Vercel, Hobby plan

| Limit               | Amount                                       |
| ------------------- | -------------------------------------------- |
| Use                 | Personal or non-commercial only              |
| Fast Data Transfer  | 100 GB a month                               |
| Function calls      | 1,000,000 a month                            |
| Function active CPU | 4 hours a month                              |
| Function memory     | 360 GB-hours a month, 2 GB for each function |
| Function run time   | 300 seconds at most                          |
| Function regions    | 1 (ours is Singapore, `sin1`)                |
| Deployments         | 100 a day, 1 at a time                       |
| Build time          | 45 minutes for each deployment               |

Past a limit, the feature stops for up to 30 days, and Vercel can pause the account. A paused account does not resume on its own.

**Robots:** Vercel can stop robots before they reach the site, with the rulesets "Bot Protection" and "AI Bots". Both are off at first and are "available on all plans". Requests that they deny do not count as CDN requests or data transfer. The price page does not name these two, so if Vercel ever asks for payment, leave them off. Sources: [bots](https://vercel.com/docs/bot-management), [firewall prices](https://vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing)

Sources: [Hobby plan](https://vercel.com/docs/plans/hobby), [limits](https://vercel.com/docs/limits), [regions](https://vercel.com/docs/functions/configuring-functions/region), [terms, section 4](https://vercel.com/legal/terms)

**Daily jobs (cron):** read on 31 December 2026. 100 jobs for each project. On Hobby each may run once a day, at some time within the hour. A failed run is not repeated, and a run can be missed. Each run counts as a function call. The page says nothing about an end after a quiet time. Vercel calls these jobs "a legacy feature" that "will be migrated to Schedules in the future". Source: [cron jobs](https://vercel.com/docs/cron-jobs/usage-and-pricing)

## Supabase, Free plan

| Limit                       | Amount                                           |
| --------------------------- | ------------------------------------------------ |
| Active projects             | 2 (paused ones don't count)                      |
| Machine                     | "Nano": shared CPU, up to 0.5 GB memory          |
| Disk speed, always          | 5 MB a second, 250 reads or writes a second      |
| Disk speed, in short bursts | 261 MB a second, 11,800 reads or writes a second |
| Database size               | 500 MB for each project                          |
| Egress                      | 5 GB a month, plus 5 GB cached                   |
| File storage                | 1 GB                                             |
| Monthly active users        | 50,000                                           |
| Automatic backups           | None                                             |
| Direct connection           | IPv6 only. The shared pooler works over IPv4     |

- **Pausing:** a project with too little database activity over 7 days is paused. Supabase says a few requests a day are enough to prevent it. A paused project can be restored from the dashboard for 1 year.
- **Backups:** there are none, so everything in the catalogue must be rebuildable by the pipeline.
- **Size:** 500 MB has to hold the books, their search index, reader accounts and later the embeddings. A load stops by itself if the database would pass 450 MB. The owner raised it from 400 on 31 December 2026, and it may not go higher.
- **Disk and CPU:** bursts use up a daily budget. When it is gone, the disk goes back to its slow speed, and Supabase warns that the project may stop answering. It gives no number of minutes for the budget, and no number at all for CPU, only that it is shared. Sources: [compute and disk](https://supabase.com/docs/guides/platform/compute-and-disk), [disk budget](https://supabase.com/docs/guides/troubleshooting/exhaust-disk-io)
- **Memory for tables:** 224 MB (`shared_buffers`, measured on 29 December 2026). The database is larger, and the machine moves memory that nobody uses to its slow disk.
- **Jobs inside the database:** Supabase offers pg_cron and advises at most 8 jobs at once and 10 minutes for each. A job may run as often as every second. Its pages don't name any plan, but on 29 December 2026 our Free project accepted and ran one. Source: [cron](https://supabase.com/docs/guides/cron)

Sources: [pricing](https://supabase.com/pricing), [billing](https://supabase.com/docs/guides/platform/billing-on-supabase), [pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [connections](https://supabase.com/docs/guides/database/connecting-to-postgres)

## Render, free web service

| Limit              | Amount                                    |
| ------------------ | ----------------------------------------- |
| Running time       | 750 hours a month for the whole workspace |
| Machine            | 512 MB memory, 0.1 CPU                    |
| Sleep              | After 15 minutes with no visits           |
| Waking up          | About 1 minute                            |
| Outbound bandwidth | 5 GB a month                              |
| Build minutes      | 500 a month                               |

With no card on the account, Render stops the services or builds for the rest of the month when a limit is reached. It cannot charge anything.

Sources: [free services](https://render.com/docs/free), [pricing](https://render.com/pricing), [bandwidth](https://render.com/docs/outbound-bandwidth), [build minutes](https://render.com/docs/build-pipeline)

## Gemini API, free plan

Read on 31 December 2026. The old addresses at ai.google.dev lead to aistudio.google.com.

| What            | What the pages say                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Model           | We use `gemini-3.5-flash-lite`: stable, free of charge on the free plan, and no end is announced                         |
| Questions a day | Not printed. The page sends you to [your own limits](https://aistudio.google.com/rate-limit). They count for the project |
| Use of the data | On the free plan, Google may use questions and answers for its products, and people may read them                        |
| Private things  | "Do not submit sensitive, confidential, or personal information to the Unpaid Services."                                 |
| Europe          | For users in the European Economic Area, Switzerland and the UK, a website may use "only Paid Services"                  |
| Age             | Not for sites that are "directed towards or is likely to be accessed by individuals under the age of 18"                 |
| Purpose         | "for professional or business purposes, not for consumer use"                                                            |

What we do, decided by the owner on 31 December 2026: for now the AI answers are open without an access code. The owner knows what the last two rows say, and will add a code later. Before the first question in a browser, a notice says that the question goes to Google, that people may read it, that answers can be wrong, and that it is only for people of 18 and older. Without a "yes" a reader gets passages, and nothing they type leaves the browser. We can't check the age. In those countries of Europe nobody gets the AI.

This is our reading of the rules and not an answer from Google. How to lock the AI: [AFTER-A-BREAK](AFTER-A-BREAK.md).

The free limit is not printed anywhere, so 40 a day for all is a careful guess until the owner has looked it up. If Google refuses a question, the service writes the name and the number of the limit into its log on Render.

| Our own limits     | One visitor          | All together |
| ------------------ | -------------------- | ------------ |
| Questions          | 5 a minute, 40 a day | 40 a day     |
| Wrong access codes | 5 a minute, 20 a day | 500 a day    |

Sources: [models](https://ai.google.dev/gemini-api/docs/models), [prices](https://ai.google.dev/gemini-api/docs/pricing), [limits](https://ai.google.dev/gemini-api/docs/rate-limits), [terms](https://ai.google.dev/gemini-api/terms), [when models end](https://ai.google.dev/gemini-api/docs/deprecations)

## Google Books API

Read on 30 December 2026.

| Limit                | Amount                                                                    |
| -------------------- | ------------------------------------------------------------------------- |
| Questions a day      | Reported as 1,000. No official page that we found says it. We stop at 800 |
| Answers kept         | No longer than their cache header allows. We keep none                    |
| Order of the results | Must not be changed or mixed with others                                  |
| Beside the results   | The sign "Powered by Google", and a link to each book there               |

The real number for our key is in the Google Cloud console, under Quotas. Sources: [using the API](https://developers.google.com/books/docs/v1/using), [branding](https://developers.google.com/books/branding), [terms](https://developers.google.com/terms)

**Shop links and Vercel:** the terms allow the Hobby plan only for "personal or non-commercial use" (section 4). Neither they nor the [fair use page](https://vercel.com/docs/limits/fair-use-guidelines) say anything about links to shops or about affiliate links. Our links earn nothing, so we see no conflict. This is our reading and not an answer from Vercel.

## GitHub Actions, public repository

| Limit          | Amount                                                      |
| -------------- | ----------------------------------------------------------- |
| Scheduled jobs | Turned off after 60 days without activity in the repository |
| Cache          | 10 GB. Entries not used for 7 days are removed              |

If the weekly update or the health check stops, open the workflow in the Actions tab and enable it again.

Sources: [events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)

## Supabase, time for one query

Visitors get 3 seconds and signed-in users 8 seconds. Longer queries are stopped. A function can have its own limit, and our search has 8 seconds. Source: [timeouts](https://supabase.com/docs/guides/database/postgres/timeouts)
