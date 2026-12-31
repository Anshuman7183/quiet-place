# Plan

Quiet Place is a free e-library on the web with public-domain books only. It is a non-commercial portfolio project. The website is finished. What is done stands in [PROGRESS](PROGRESS.md).

## Architecture

- **Website:** Next.js on Vercel. It reads the catalogue straight from Supabase.
- **Database:** Supabase Postgres, 500 MB. A load stops at 400 MB.
- **Book text:** fetched from Project Gutenberg's own mirror when somebody presses "Read", and kept in Vercel's cache. A book is a list of numbered blocks (paragraph, heading, verse), never HTML. No text is in the database or the repo.
- **Scans:** the Internet Archive's own reader, in a frame.
- **AI service:** Python FastAPI on Render's free plan (512 MB memory, sleeps after 15 quiet minutes). Browsing and reading must keep working when it is asleep or down.
- **Pipeline:** Python in GitHub Actions. It builds the catalogue and loads it.

## Next

1. **Ask this book:** answers with checked quotes, and without spoilers
2. **Search by meaning:** "a book about a man who hunts a whale". Built in [pull request 13](https://github.com/Anshuman7183/quiet-place/pull/13)

Each has its own branch and draft pull request, and goes live only when the owner says "merge".

## Future improvements

Nothing of this is built:

- Android and iPhone apps with Expo
- Accounts that sync the shelf and notes
- Better recommendations
- Plain English and Hindi versions
- An AI librarian
- Openly licensed comics: [Pepper&Carrot](https://www.peppercarrot.com) and [StoryWeaver](https://storyweaver.org.in), with the credit line that their licences ask for
- Hindi books in our own reader

## The old numbers

Older notes and pull requests speak of stages: 1 foundation, 2 catalogue, 2B bigger library, 4 design and pages, 5 reader, 7 search by meaning, 8 ask the book. Stage 3, book files of our own, was not needed, because the reader fetches a book when somebody opens it.
