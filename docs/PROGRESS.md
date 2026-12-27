# Progress

**Current stage: 2, Catalogue**, on the branch `stage-2-catalogue`. Stage 1 still has open account steps, listed under Blocked.

## Done

- A. Public repo and tools
- B. Project structure, rules and docs
- C. First migration and its access checks, written and tested in CI
- D. Web home page with a status area
- E. AI service with `/health` and `/ready`
- F. CI: web, AI service, Docker image, migrations, secret scan
- H. Limits and README

## Next

- C. Apply the migration to the online database with `gh workflow run migrate.yml`
- G. Deploy to Vercel, then Render, then connect the two
- Final checks on both live links

## Blocked

- Applying the migration needs the owner to create the Supabase project and add the `SUPABASE_DB_URL` secret on GitHub.
