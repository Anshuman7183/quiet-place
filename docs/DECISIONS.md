# Decisions

## Covers are drawn from data, not stored

`describeCover` in `packages/shared` turns id, title, author and genre into plain data: colours, font, lines of text and shapes. Every choice comes from the id, so a book always has the same cover, and nothing is stored.
The website draws this data as SVG and text. There are no image files for 229,748 books and no image service.
The function breaks the title into lines itself, with the measured width of each letter in each font. So a unit test can prove that a title fits, without a browser.
Chinese and Japanese titles use the font of the visitor's own system, because a web font with all their letters is several megabytes.

## The visitor's clock chooses the light

The server doesn't know the visitor's hour. A small script in the `<head>` sets the light on `<html>` before the first paint, so nobody sees the wrong colours first. The page holds the icon and text for all three lights, and the stylesheet shows one. So React never has to know the light, and nothing differs between server and browser.
The button remembers its choice on the device. Back at the light of the hour, the clock takes over again.

## Covers only move when someone points at them

An animation that waits still costs the browser memory: a page with 60 covers had 53 layers instead of 7. So a cover gets its animation only on hover or focus, or when it stands alone on a book page. Covers outside the window are not drawn at all (`content-visibility`).
The light on the wall of covers moves by itself, so it has a button that stops it. WCAG 2.2 asks for that. It also stops off screen, and with reduced motion nothing moves.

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
Only the pipeline has a password that can write. If Vercel or Render leaked every setting, nobody could change the catalogue.

## The browser asks the AI service directly

The home page is sent as ready-made HTML, and the database state streams in. The browser then calls the AI service itself, so a sleeping Render service never delays the page.
The cost is that the service must list our sites in its CORS settings.

## A death year must be in both catalogue files

Gutenberg's RDF file drops the question mark from uncertain years, and its CSV file keeps it. We store a death year only if both files agree and neither doubts it.

## People born at least 200 years ago pass

The death years of Homer and Plato are uncertain, but both are clearly old enough. So a person also passes if they were born at least 200 years ago, even with an uncertain or missing death year.
A doubtful birth year is good enough here. Someone born in 1826 would have to live to 140 to fail the 60-year rule, which leaves room for a wrong guess.
Translators and editors of old books must still pass on their own.

## Everyone who wrote any of the words counts for copyright

Authors, translators, editors, contributors, and writers of introductions or notes must all pass, because their parts are in the text we would host. One who does not pass makes the whole book link-only.
Only people who made pictures or printed the book are left out. Any role code we don't know counts, so a surprise makes a book link-only instead of hosted by mistake.
A book that names no author, translator or editor stays link-only, because we don't know who wrote the main text.

## Genres from a table of rules

`genres.py` turns subjects, library classes and shelves into 37 genres with plain rules. Each clue gives points, a book gets every genre with a clue, and the one with the most points is its main genre.
It is easy to read, easy to correct and gives the same answer every time, which an AI model would not.
Two causes made most mistakes in Stage 2: "Art" was found inside "Military art and science", and Gutenberg's old volunteer shelves put War and Peace under "Opera". Now a topic must stand at the start of a subject, and those shelves are not used.

## Filters are bits in a small table

`book_filters` has one short row for each book, with its genres and other facts as the bits of two numbers. Postgres checks bits much faster than it joins tables.
`book_kinds` says how many books share the same genres, facts and language, so counting without search words reads a few thousand rows and not every book.
Popularity is in this table too, because it changes every week, and Postgres copies a whole row to change one number.

## Counts for each option ignore that filter's own choice

With Poetry chosen, the other genres still show how many books they would add. Otherwise they would all show 0. The other filters do count, so an option with 0 really leads nowhere and can be grey.
The counts are exact and come from the same query as the books.

## The database is asked from two places, so it does not pause

Supabase pauses a free project after a week with too little use, and GitHub stops scheduled jobs after 60 days without a change in the repo. So Vercel asks too: four daily jobs in `vercel.json` open `/api/health`, which reads one row. The free plan allows daily jobs, at a time that is right to the hour. A run can be missed, so there are four.
The address needs no secret, because it shows only "working" and everybody may read the catalogue.

## A refused question is asked again, a slow one is not

On 31 December 2026 the free database refused questions for about a minute, and pages showed an error at once. Now a question that fails within 2 seconds is asked again after half a second. After a slow failure the visitor has waited long enough and sees "Try again".

## Search inside Postgres

`search_catalogue` first looks for books with every word, using Postgres full-text search. With fewer than 20 hits it looks for each word with one wrong letter (two in long words) in the table `known_words`, which holds the words of all titles and names.
Before, similar spellings were found with trigrams, which look at pieces of words. That is why "premchand" gave Pride and Prejudice. Now an unknown word finds nothing, and the site says so.
There is no extra search service to run or pay for. It does not understand meaning.

## The most common words have their list of books ready

"history" is in 80,000 books. To find them, the search read the whole table `book_search`, 74 MB. The free machine has little memory, so after a quiet hour that took 4 seconds or more, and Supabase stops a visitor's request after 3. On 29 December 2026 the first five broad searches in a row failed.
Now `common_words` holds a list of books for each word that is in at least 2,000 books, like the index at the back of a book. It takes 10 MB. A rarer word needs no list, because the search then reads only a small part of the big table.
A search may also take 8 seconds, so a slow moment gives late books and not an error.

## The database wakes itself

The machine is small and moves memory that nobody uses to its slow disk. So every two minutes a job inside the database, `keep_search_awake`, runs two broad searches. That keeps the small tables ready that every search needs. It uses pg_cron, which costs nothing.
We measured the first searches after a quiet hour on 29 December 2026. With no change, the first five failed. With the lists of common words, only the very first failed. With the job and a faster search, none failed, and the slowest took 3 seconds.
One run takes 1.3 seconds on average, so the machine is busy with it for about 1% of the time. The runs we measured read nothing from disk. If it ever uses too much, `select cron.unschedule('keep-search-awake')` stops it.

## New books are links only

The books from Open Library are scans at the Internet Archive. We store what they are and link to them, and copy no scan and no text. So the rules for hosting don't apply, and 150,000 books take little room.

## Ids of new books start at one billion

The id of a book from Open Library is 1,000,000,000 plus its work number there. Gutenberg would need a billion books to reach it. The same goes for people.
Each load may only touch ids of its own source, so the weekly Gutenberg job cannot change or delete the new books. Ids and links from Stage 2 stay as they are.

## Which new books are chosen

About 650,000 works pass every rule, and about 150,000 fit. Points decide: views of the scan in the last month, number of editions, readers who saved it, a description, and subjects people read for pleasure. Stories and books from before 1800 get a bonus, because there are fewer of them. Societies as authors and books with no genre lose points.
Every usable book in an Indian language and every comic is in, whatever its points. Many Indian-language books have no subject in Open Library. They are in too, only under "India and Asia", because without a subject any other genre would be a guess. One author can have 60 books at most.
The points are my choice, not a science. They are one short function, `points`, so they are easy to change.

## The same book from two sources

A new book is left out if we have it from Gutenberg: the same surname, and one title is the start of the other, without articles and subtitles. A title of one short word, such as "Poems", must be equal. If only the first three letters of the surname agree, as in Tolstoy and Tolstoi, the title must have three words and be equal.
This removes a few books that only share the start of a title. The other way round, readers would see many doubles.

## Popularity from two sources

Gutenberg counts downloads and the Archive counts views, both for the last 30 days. We keep both numbers as they are and sort them together. Half of the Gutenberg books have more than 541, and half of the new ones have more than 32, so Gutenberg's mostly come first. That suits us, because they have summaries and will open here.
Robots are taken out. The Gutenberg books 78004 to 78127 had about 24,400 downloads each, next to neighbours with 300, so their number counts as 0. For a scan, the last month counts for 1/24 of all its views at most.

## A summary must name its book

Some descriptions in Open Library belong to another book. So a description is shown only if it shares a word with the title, writers or subjects, or names the print year. Words are compared by their first 6 letters, and words that many books share don't count. A text on three works or more is left out, and one that only describes the scan too.
No rule finds them all: Open Library sometimes mixes two books in one record, and then a wrong description shares a word as well. So the weak matches were read by hand, and `summaries.py` has two lists: 62 descriptions of another book or with an invented story, and 99 notes about a single copy, such as its binding. With a new version of the dump, the weak matches have to be read again.
A text with an e-mail address is a message from a reader and is never shown.
Together this removes 1,349 of 6,717 summaries. By a sample, two thirds of the ones the rule removes were right. An empty place is better than a wrong summary. The rule does not change which books are listed.

## Similar books by plain rules

`similar.ts` takes the most read books of the same genre and language, first the ones by a writer of the same time. Each book says why it is there, and no writer appears more than twice.
If better recommendations come, only this one file changes.

## Covers that rarely look the same

A cover follows from the id of its book, so by chance two popular novels could get the same drawing and colours. The biggest genres have a number called `shuffle`, which a script chose so that this rarely happens among their 60 most read books.
It works for the numbers of December 2026. When readers change their habits, a few looks can repeat more often. The number must stay as it is, because another one would change every cover of the genre.
The 24 books on the home page have drawings of their own, chosen by the ids of all their editions.

## Browser tests use an invented library

The tests start an empty Postgres with all migrations, fill it with the pipeline, and serve it with PostgREST, the program behind Supabase's Data API. So they also check our access rules and queries, and never touch the live database.

## A scan must show its book

Open Library sometimes links a book to the scan of another one. So `right_scan.py` compares title and writer at the Internet Archive with ours. One shared title word or a similar surname is enough, because titles are translated and names have many spellings.
The Archive's title can be wrong too, mostly for scans by Google. The id of a scan is a second witness: `frausorge00sudegoog` was made from "Frau Sorge" and Sudermann. If the id and the title name different books, the scan is not used until a person has read its first pages.
What a person decided is in `scans_read_by_hand.csv` and comes before the rule. A work with another right scan gets that one, and a work without one is not listed.
The rule can miss a wrong scan that shares a word by chance. One id in ten is only a number, and then the title is the only witness.

## Books that came out after the limit

Some years in Open Library are wrong. In many Indian scans the printed digit ९ (9) was read as ६ (6), so 1957 became 1657. `came_out_later.csv` lists the books we found, with the real year and how we know it, mostly from the copyright or title page.
They were found by reading the newest-looking scans, all books with a later first year in Open Library, and summaries that name a later year. Most books with a later first year are old ones with a wrong year there, so that number alone never removes a book.
The list cannot be proven complete, because a book with only one wrong year looks like any old book.

## The health check waits 4 minutes

The free Render service sleeps after 15 quiet minutes and needs about a minute to wake up. Until then it can answer 502 at once, so a fixed number of tries can be over before it is awake.
The check asks every 15 seconds and fails only if there is no good answer after 4 minutes. Every try is in the log, so a slow start stays visible.

## Famous Books is a fixed list

`famous_books.txt` has 313 books, one edition of each work. 300 come from Gutenberg's download numbers on 28 December 2026. A book must also have 50 editions on Open Library, or be a well-known translation checked by hand, because download numbers alone let in dictionaries and magazines.
The other 13, such as Gitanjali and Othello, were added by hand. Everyone knows them, but one month of downloads left them out.
It is a file and not a weekly calculation, so the list does not jump around and a person has looked at it.

## Robots open the pages that are few

Pages stay ready for days (home, genres, languages) or weeks (authors, books). But Vercel's free plan gives 4 hours of computing a month, and there are about 230,000 book pages. At 50 thousandths of a second each, one robot that opens them all would need 3 of those hours.
So `robots.ts` opens the home page, Browse without filters, genres, languages, authors and the Famous Books. Everything else, such as searches, filters, years and the other books, stays closed. `sitemap.xml` lists the open pages, and robots find the authors through them. It is a request, so only polite robots follow it.
The 50 thousandths are an estimate. The real use is in Vercel's own statistics.

## Lists that people have read decide about adult books

Subjects alone are not enough: Venus in Furs has the same ones as pornography. So `adult_books.csv`, `not_adult_books.csv` and `removed_books.csv` were read by hand, and subjects only decide about new books. Every load uses these files, so the weekly job cannot bring a book back.
An adult book has a mark in the database, and "Adult" is its only genre, whatever its subjects say. So all of them are in one place, and lists, searches and suggestions show them like other books. Only the rows of the home page, "Surprise me" and "Books like it" of other books leave them out. Erotic books about children are not on the site at all.

## Suggestions treat the last word as unfinished

The search corrects spelling, so it turned "sherl" into something else. The suggestions now have their own function, `suggest_books`: every word must be in the title or a writer's name, and the last one only has to begin that way. The most read books come first. The search with its similar spellings is asked only if nothing begins that way.
Short beginnings such as "an" fit thousands of books, so the 20,000 most read ones have a small table of their own, `most_read_books`. Only if it gives fewer than 6 books, all books are searched.

## Editions of a book share one card, if we are sure

Two cards for one book are better than one card for two books. So the language, all authors and the title must be equal, without capitals, accents, signs and "the", "a", "an" and "or". A subtitle may be missing if it only describes the book ("Or, The Whale", "A Story"). Volumes, plays, sequels, titles such as "Poems" and books without a known author stay apart.
An author is the same person if the last name and both years of life are the same. The rule is in `refresh_editions`, and runs after each load. Nothing is deleted: the table `editions` says which books belong together, and the search shows the most read one that passes the filters.

## My shelf lives in the browser

The ids of the saved books are in `localStorage`, and nowhere else. To show them, the browser sends the ids in the body of a request and not in the address, because addresses are kept in logs. The server keeps nothing. "From your shelf" uses the last saved books and the same similar books as the book page.

## Prices come from Google, after a press, and are never kept

Amazon and Flipkart don't allow reading their pages, so they are plain search links. A price comes only from the official Google Books API, only for India, and only if Google calls it that. Google's terms allow no copy beyond its cache header, so we make none.
Vercel runs many small servers that don't know of each other, so one number in the database counts the questions of the day and stops at 800. Each server also lets one visitor ask 6 times a minute. Without a key or an answer, the shop links are still there.

## A book page comes in pieces

On Vercel, `use cache` keeps an answer only in the memory of one server, so on most first visits nothing was there. Next.js offers a shared cache, but it can cost money. So the shared answers are in the database: `most_read_by_kind` has the 40 most read books for each genre, language and time, and is filled after each load.
The book itself is one small question, asked a second time if it fails. "More by", "Books like it" and the writers of the same time follow, each on its own. If one fails, only that piece is missing. It is kept for "seconds", which makes Next.js leave it out of the stored page and ask again for the next visitor.

## A build must not slow down the visitors

The live site, every preview and every build on Vercel share one small database. A build asked up to nine full searches at once, each of which counts the whole catalogue. In December 2026 a visitor's search then took 10 seconds and more, with the old search and with the new one.
So the rows of the home, genre and language pages ask `top_books`, which counts nothing, and a build asks one question at a time (`supabase.ts`). Each waits 4 seconds at most for the one before: Next.js never answers some questions during a build, and one of them could stop the whole build. A search that still takes longer than a second says "Looking for books…".

## Books are fetched when somebody reads them

`/api/text/[id]` gets one book from `gutenberg.pglaf.org`, the mirror that Project Gutenberg runs itself. Its rules send programs to a mirror and not to the website. It happens only after a press, never for robots, and only if `host_status` allows it. No text is in our database or repo.
The answer is a stream: each chapter leaves as soon as it has arrived, so a book of 1,000 pages opens as fast as a short one. Vercel keeps the whole answer for a month, up to 10 MB. The alternative was one request for each chapter, but then a chapter that has left the cache would fetch the whole book again.
A stream has already said "200" when something breaks. So the last line says that the book is complete, and without it the reader offers another try.

## The browser finds the passages, and the service takes the words itself

The browser has the book already. So it cuts it into passages, ranks them with BM25 (`find-passages.ts`) and sends only block numbers. The service gets the words of these blocks from our own site, where Vercel keeps each book in its cache, and holds the last three books in memory. A question normally costs Project Gutenberg nothing. Only if a book is not in the cache of the service's region, the site fetches it from the mirror once more.
Nobody can send a text of their own, so the service is no free AI for other sites. The ranking exists once, and still works when the service sleeps.
Passages after the reader's place are left out twice: in the browser, and again in the service.

## A quote is checked by code, not by the AI

The model must give 1 to 3 quotes with their block. `quotes.py` looks for each one word for word in that block; only the shape of quotation marks and dashes may differ. A wrong quote is thrown away, and an answer without a good one is never shown. A sentence in a book that gives orders to the AI therefore can't do much: it is sent as data, and what comes back needs a quote.
This proves that the quote is real. It doesn't prove that the answer follows from it, so the panel says that answers can be wrong.

## The AI is open for now, and one setting locks it

While `ASK_ACCESS_CODE` is empty in Render's settings, every reader of 18 and older can turn the AI on, after a notice and a "yes". With a code there, only people who know it get the AI, and nobody else reads that anything goes to Google. The panel asks the service which of the two is true (`/door`), so locking it needs no new version of the site. The owner chose to begin open, knowing Google's terms, see [LIMITS](LIMITS.md).
The service checks the code before it fetches a book or asks Google. It is one code for all: accounts would need a database of people, for a handful of users. The browser sends it in the body, because addresses are written into logs.
The service compares two SHA-256 digests with `hmac.compare_digest`, so the time says nothing about the code. After too many wrong ones even the right code is refused for a while. Otherwise somebody could go on guessing.

## Limits for the assistant are counted in memory

5 questions a minute and 40 a day for one visitor, 40 a day for all. A restart of the service forgets them, but there is no card at Google, so the worst case is that the free limit is used up. Then readers get the passages alone. Questions are never written to a log.

## A book is text, never HTML

`clean.ts` reads the HTML of a book and writes numbered blocks of plain text with a few marks, such as "i" for italics. Whatever it doesn't know is gone, so nothing from outside can run on our page. A list of forbidden tags would have to be complete, and this one doesn't.
It needs one package, `htmlparser2`, because it can read HTML that is still arriving.
The words of Project Gutenberg around a book are left out. Its licence asks for that when a text is shown without the licence.

## Scans stay in the reader of the Internet Archive

It is the frame that the Archive offers to other sites. We can't see from outside which page is open, so a scan always starts at its first page, and "Continue reading" is only for our own reader. The plain link stays beside it, because a page can't notice that a frame from another site is empty.

## Heavy things on the home page come late, or beside the page

Each drawn cover was in the HTML twice: once as a picture and once as data for React. The drawings of the lower rows and of the shelf now come from `/api/covers` when the reader is close. Titles and links are there from the start.
The drift of the light is an animation of the browser and not a new place from JavaScript in every frame. That took a phone from busy all the time to almost idle. JavaScript only takes over while a mouse leads the light.

## A language is changed only when the scan contradicts it

The letters of a title decide when they belong to one language, such as Hangul or Georgian. The other wrong ones are in a list that was read by hand, with the id of the scan. If a book gets another scan, its line no longer counts.
The title of the work does not decide. "Братья Карамазовы" can open a French translation, and then French is right.

## Uncertain years are shown with "about"

The catalogues write "1661?" or "ca. 1340". `years_are_guess` keeps that. These writers are on the line of years too, with "about" before their years. Only people with a missing or impossible year are left out.

## Six small tables are packed after each load

`common_words`, `book_kinds`, `writers`, `editions`, `most_read_books` and `most_read_by_kind` are filled anew every week, and Postgres keeps the room of the old rows. The pipeline runs `vacuum full` on them after each load, which gives about 12 MB back. The free database has 500 MB, and we stop at 450.

## When the writer lived

A book has the period in which its first author was 40, or died, if younger. For someone with only a death year we take 20 years before it. Without any year the book is in no period.

## The pipeline has its own database login

The role `pipeline` can change catalogue rows and nothing else. If its password leaked, nobody could change tables or, later, read user data.
Each load is one transaction, so a failure leaves the old catalogue in place. It refuses to run if the new file has 5% fewer books.
