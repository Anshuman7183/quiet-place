# Plan

Quiet Place is a free e-library for web, Android and iOS. It uses only public-domain books. A reader finds a book by describing it, reads it, and asks it questions. Each answer quotes the exact line and never spoils what comes later. It is a non-commercial portfolio project.

## Architecture

- **Web:** Next.js on Vercel. It reads the catalogue straight from Supabase.
- **Database and login:** Supabase (Postgres with pgvector).
- **Book text:** fetched from Project Gutenberg's own mirror when somebody presses "Read", and kept in Vercel's cache. Each book is a list of numbered blocks (paragraph, heading, verse), never raw HTML. The AI stages may still need files of their own, for example in a public Hugging Face dataset.
- **AI service:** Python FastAPI on Render's free plan (512 MB memory, sleeps after 15 quiet minutes). Browsing and reading must keep working when it is asleep or down.
- **Pipeline:** Python scripts in GitHub Actions that build the catalogue, book files and embeddings.
- **Mobile:** React Native with Expo, after the web app.

## Stages

- **Stage 1:** Foundation
- **Stage 2:** Catalogue of about 78,500 books

  **Stage 2B: a bigger library.** About 150,000 more books from Open Library, as links to scans at the Internet Archive. 37 genres, early comics, rare books, famous books, better filters, a plain page for each book, and fixes for the search and genre mistakes found on 28 December 2026.

- **Stage 4, now, before Stage 3:** Design system, drawn covers, home, browse, book page. The approved design is [quiet-place-design.html](design/quiet-place-design.html). Three parts, with a stop after each:
  - Part 1: colours, fonts, three kinds of light, and the drawn covers, with a preview page of 200 real books
  - Part 2: home, walk through time, search suggestions, browse, genre, language, book and author pages, and speed. This is the first version that goes live
  - Part 3: My shelf, Surprise me, several editions, Buy a copy

  **Stage 4B: openly licensed comics.** [Pepper&Carrot](https://www.peppercarrot.com) and the picture books of [StoryWeaver](https://storyweaver.org.in), with the credit line that their licences ask for.

- **Stage 3:** Book files, 200 books first. "Choose a book by its first line" from the design comes after this stage, with lines from our own files.
- **Stage 5:** Reader. A first version came early, on 31 December 2026, without book files of our own
- **Stage 6:** Accounts, shelves, highlights, notes, stats
- **Stage 7:** Search by meaning, similar books, published scores
- **Stage 8:** Ask the book, with checked quotes and no spoilers
- **Stage 9:** Plain English and Hindi, LangGraph librarian, MCP server
- **Stage 10:** Grow to 10,000 books, speed, security, launch
- **Stage 11:** Mobile app
- **Stage 12:** Mobile offline, sync, Android release
- **Stage 13:** iOS build and tests on GitHub's Mac runners

Stage 4 comes before Stage 3 since 30 December 2026. The stages keep their numbers, so older notes still fit.

One stage is built at a time. Each ends with tests passing, a short report, and a stop.
