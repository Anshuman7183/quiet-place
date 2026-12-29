# Plan

Quiet Place is a free e-library for web, Android and iOS. It uses only public-domain books. A reader finds a book by describing it, reads it, and asks it questions. Each answer quotes the exact line and never spoils what comes later. It is a non-commercial portfolio project.

## Architecture

- **Web:** Next.js on Vercel. It reads the catalogue straight from Supabase.
- **Database and login:** Supabase (Postgres with pgvector).
- **Book text:** one compressed file per book in a public Hugging Face dataset. Each book is a list of numbered blocks (paragraph, heading, verse), never raw HTML.
- **AI service:** Python FastAPI on Render's free plan (512 MB memory, sleeps after 15 quiet minutes). Browsing and reading must keep working when it is asleep or down.
- **Pipeline:** Python scripts in GitHub Actions that build the catalogue, book files and embeddings.
- **Mobile:** React Native with Expo, after the web app.

## Stages

1. Foundation
2. Catalogue of about 78,500 books

   **2B. A bigger library.** About 150,000 more books from Open Library, as links to scans at the Internet Archive. 37 genres, early comics, rare books, famous books, better filters, a plain page for each book, and fixes for the search and genre mistakes found on 28 December 2026.

3. Book files, 200 books first
4. Design system, covers, home, browse, book page, keyword search

   **4B. Openly licensed comics.** [Pepper&Carrot](https://www.peppercarrot.com) and the picture books of [StoryWeaver](https://storyweaver.org.in), with the credit line that their licences ask for.

5. Reader
6. Accounts, shelves, highlights, notes, stats
7. Search by meaning, similar books, published scores
8. Ask the book, with checked quotes and no spoilers
9. Plain English and Hindi, LangGraph librarian, MCP server
10. Grow to 10,000 books, speed, security, launch
11. Mobile app
12. Mobile offline, sync, Android release
13. iOS build and tests on GitHub's Mac runners

One stage is built at a time. Each ends with tests passing, a short report, and a stop.
