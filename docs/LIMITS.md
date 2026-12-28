# Free limits

Read from the official pages on 27 December 2026. Check them again before relying on a number.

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

Sources: [Hobby plan](https://vercel.com/docs/plans/hobby), [limits](https://vercel.com/docs/limits), [regions](https://vercel.com/docs/functions/configuring-functions/region), [terms, section 4](https://vercel.com/legal/terms)

## Supabase, Free plan

| Limit                | Amount                                       |
| -------------------- | -------------------------------------------- |
| Active projects      | 2 (paused ones don't count)                  |
| Database size        | 500 MB for each project                      |
| Egress               | 5 GB a month, plus 5 GB cached               |
| File storage         | 1 GB                                         |
| Monthly active users | 50,000                                       |
| Automatic backups    | None                                         |
| Direct connection    | IPv6 only. The shared pooler works over IPv4 |

- **Pausing:** a project with too little database activity over 7 days is paused. Supabase says a few requests a day are enough to prevent it. A paused project can be restored from the dashboard for 1 year.
- **Backups:** there are none, so everything in the catalogue must be rebuildable by the pipeline.
- **Size:** 500 MB has to hold the books, their search index, reader accounts and later the embeddings. A load stops by itself if the database would pass 400 MB.
- **Jobs inside the database:** Supabase offers pg_cron and advises at most 8 jobs at once and 10 minutes for each. Its pages don't name any plan, so we check on our own project whether the Free plan has it. Source: [cron](https://supabase.com/docs/guides/cron)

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

## GitHub Actions, public repository

| Limit          | Amount                                                      |
| -------------- | ----------------------------------------------------------- |
| Scheduled jobs | Turned off after 60 days without activity in the repository |
| Cache          | 10 GB. Entries not used for 7 days are removed              |

If the weekly update or the health check stops, open the workflow in the Actions tab and enable it again.

Sources: [events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)

## Supabase, time for one query

Visitors get 3 seconds and signed-in users 8 seconds. Longer queries are stopped. Source: [timeouts](https://supabase.com/docs/guides/database/postgres/timeouts)
