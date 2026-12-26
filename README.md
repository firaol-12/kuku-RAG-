<div align="center">

<img src="public/brand/kuku-chicken.png" alt="Kuku logo" width="96" />

# Kuku

**Ask your documents anything, in Afaan Oromoo, Amharic, Tigrinya or English.**

Upload a PDF, Word file or text file and chat with it. Every answer comes only from your files,
and shows the exact passages it used.

![Next.js](https://img.shields.io/badge/Next.js_16-000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_+_pgvector-4169e1?logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000?logo=vercel&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8?logo=pwa&logoColor=white)

</div>

---

## What it does

Kuku is a document chatbot built with retrieval-augmented generation (RAG). You upload your own
documents, ask a question in your language, and Kuku:

- **Finds** the parts of your documents that answer the question.
- **Answers** in the language you chose, using only those parts.
- **Cites** each claim with a numbered source, so you can open the original passage and check it.

It supports four languages: **Afaan Oromoo, Amharic (አማርኛ), Tigrinya (ትግርኛ) and English**.
You can ask in one language about a document written in another.

## Screenshots

### Home page

The start screen. Pick the documents to search on the left, choose a language, and type a question.
The interface comes in a dark theme and a light theme, switched with the button at the bottom of the sidebar.

| Dark theme | Light theme |
| :---: | :---: |
| ![Kuku home page, dark theme](docs/screenshots/home-dark.png) | ![Kuku home page, light theme](docs/screenshots/home-light.png) |

### Chatting in four languages

The same English document (a short text about the Ethiopian coffee ceremony) asked about in each language.
Kuku answers in the chosen language, marks each fact with a source number like `1`, and lists the source
passages under the answer.

| English | Amharic (አማርኛ) |
| :---: | :---: |
| ![Chat in English](docs/screenshots/chat-en.png) | ![Chat in Amharic](docs/screenshots/chat-am.png) |
| **Afaan Oromoo** | **Tigrinya (ትግርኛ)** |
| ![Chat in Afaan Oromoo](docs/screenshots/chat-om.png) | ![Chat in Tigrinya](docs/screenshots/chat-ti.png) |

## Features

- 📄 Upload **PDF, DOCX, TXT and MD** files (up to 25 MB; about 4.5 MB on Vercel).
- 🌍 Ask and get answers in **4 languages**.
- 🔎 Answers with **numbered citations** and a panel showing the source passages.
- ⚡ Answers **stream in** word by word.
- 📚 Search one document or several at once.
- 🌗 **Dark and light** themes.
- 💬 Chat history saved in your browser.
- 📲 **Installable app (PWA)** on phones and computers, with an install banner and an offline page.

## Install as an app

Kuku is a Progressive Web App, so you can add it to your home screen or desktop and open it in its own
window, without the browser bar.

About 3 seconds after the page loads, an **Install Kuku** banner appears at the bottom of the screen:

| Device | How to install |
| --- | --- |
| Android, Chrome, Edge (desktop) | Tap **Install** in the banner. |
| iPhone and iPad (Safari) | Tap the **Share** button, then **Add to Home Screen**. The banner shows these steps. |

Closing the banner with **✕** hides it for 14 days. It never appears once the app is installed.
Installing needs HTTPS, which Vercel provides (it also works on `localhost`).

## How it works

```
 Upload                     Index (in the background)                         Ask
┌────────┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌───────────────────────┐
│  file  │──▶│ extract text │──▶│ split into   │──▶│ embed chunks │──▶│ question → embed →    │
│        │   │ page by page │   │ ~1,000-char  │   │ and store in │   │ find 5 closest chunks │
└────────┘   └──────────────┘   │ chunks       │   │ pgvector     │   │ → LLM writes answer   │
                                └──────────────┘   └──────────────┘   │ with [n] citations    │
                                                                      └───────────────────────┘
```

1. **Upload.** `POST /api/documents` saves the file's record with status `processing` and returns at once.
2. **Index.** After the response is sent, the server extracts the text (`unpdf` for PDF, `mammoth` for DOCX),
   splits it into ~1,000-character chunks with 150 characters of overlap, turns each chunk into a vector
   with `baai/bge-m3`, and stores it in PostgreSQL. The document then becomes `ready`.
3. **Ask.** `POST /api/ask` turns the question into a vector, finds the 5 closest chunks in the selected
   documents, and streams the model's answer back with `[n]` citations.

The chunker also splits on Ethiopic punctuation (`።` `፧` `፤` `፦` `፣`), so Amharic and Tigrinya chunks
end at real sentence boundaries.

## Built with

| Part | Tools |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, lucide-react |
| Backend | Next.js route handlers in `src/app/api` (same app, no separate server) |
| Database | PostgreSQL with **pgvector** (Neon in production) |
| AI | **OpenRouter**: `baai/bge-m3` for embeddings, `google/gemini-3.8-flash` for answers |
| Documents | `unpdf` (PDF), `mammoth` (DOCX), LangChain text splitter |
| App install | Web app manifest (`src/app/manifest.ts`) and a small service worker (`public/sw.js`) |
| Hosting | Vercel |

## Getting started

**Requirements:** Node.js 20+, a PostgreSQL database with pgvector (local or [Neon](https://neon.tech)),
and an [OpenRouter API key](https://openrouter.ai/keys).

```bash
npm install
touch .env.local             # add the variables from the table below
npm run db:setup             # creates the tables; safe to run again
npm run dev                  # http://localhost:3000
```

For a local PostgreSQL, enable pgvector once as a superuser:

```bash
sudo -u postgres createdb -O "$USER" kuku
sudo -u postgres psql -d kuku -c "CREATE EXTENSION IF NOT EXISTS vector"
```

Without `NEXT_PUBLIC_API_URL`, the UI runs on in-browser demo data, with no database needed.

### Environment variables

| Variable | Required | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | yes (`/api`) | unset = demo mode |
| `DATABASE_URL` | yes | |
| `OPENROUTER_API_KEY` | yes | |
| `OPENROUTER_CHAT_MODEL` | no | `google/gemini-3.8-flash` |
| `OPENROUTER_EMBEDDING_MODEL` | no | `baai/bge-m3` (must output 1024 dimensions) |

### Deploying to Vercel

1. Import the GitHub repo on Vercel. Leave **Root Directory** empty, because the app is at the top of the repo.
2. Add the environment variables above. Use Neon's **pooled** connection string for `DATABASE_URL`, without quotes.
3. Run `npm run db:setup` once against the Neon database, then deploy.

## API

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/documents` | | `DocumentFile[]` |
| POST | `/api/documents` | multipart `file` | `DocumentFile` (status `processing`) |
| GET | `/api/documents/:id` | | `DocumentFile` |
| DELETE | `/api/documents/:id` | | `204` (its chunks are deleted too) |
| POST | `/api/ask` | `{ question, language, documentIds }` | event stream of `sources`, `text`, `done` or `error` |

`language` is one of `en`, `om`, `am`, `ti`. Types live in `src/lib/types.ts`.

## Project structure

```
src/
├── app/
│   ├── api/          route handlers (documents, ask)
│   └── manifest.ts   PWA manifest: app name, colors, icons
├── components/       UI: sidebar, composer, messages, sources panel, install banner
└── lib/
    ├── server/       text extraction, chunking, OpenRouter, database, retrieval, prompt
    ├── store.tsx     app state: documents, chats, upload and ask flows
    ├── api.ts        browser data layer (real backend or demo data)
    └── i18n.ts       language names, placeholders, greetings
public/
├── sw.js             service worker (shows offline.html when there is no connection)
├── offline.html      offline page
└── icons/            app icons (192 and 512 px, normal and maskable)
db/schema.sql         database schema
scripts/db-setup.mjs
```

## Current limits

- There are no user accounts yet, so every visitor sees every uploaded document.
- Chats and the daily limit of 20 questions are stored in the browser only.
- Scanned PDFs (images of text) aren't supported, because there is no OCR yet.
- Each question is answered on its own. Earlier messages in the chat aren't sent to the model.
- On Vercel, uploads are limited to about 4.5 MB per file.
- The installed app still needs an internet connection. Without one, it shows an offline page.
- The install banner text is in English only.
