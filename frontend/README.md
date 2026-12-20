# Kuku

Next.js 16 (App Router) + Tailwind CSS v4 + TypeScript app for multilingual RAG.
Users upload documents, ask questions in Afaan Oromoo, Amharic, Tigrinya or English,
and get answers with the source passages shown.

The backend lives in the same app (`src/app/api`): PostgreSQL + pgvector for storage and
search, LangChain's text splitter for chunking, and OpenRouter for embeddings and answers.

## Setup

```bash
npm install
cp .env.example .env.local      # then add OPENROUTER_API_KEY
```

### Database setup (once)

pgvector must be enabled by a superuser the first time:

```bash
sudo -u postgres createdb -O "$USER" kuku
sudo -u postgres psql -d kuku -c "CREATE EXTENSION IF NOT EXISTS vector"
npm run db:setup                # creates the tables; safe to re-run
```

### Run

```bash
npm run dev                     # http://localhost:3000
```

Without `NEXT_PUBLIC_API_URL`, the UI runs on an in-browser mock (`src/lib/api.ts`) with demo data.

## How it works

1. **Upload** `POST /api/documents` stores a `documents` row with status `processing` and returns at once.
2. **Index** (in `after()`, once the response is sent): extract text (`unpdf` for PDF, page by page;
   `mammoth` for DOCX; plain read for TXT/MD) → split into ~1,000-character chunks with 150 characters
   of overlap → embed with `baai/bge-m3` (1024 dimensions) → insert into `chunks`. The row becomes
   `ready` or `error`. The browser polls `GET /api/documents/:id`.
3. **Ask** `POST /api/ask` embeds the question, takes the 5 nearest chunks (cosine, HNSW index) from the
   selected documents, and streams the model's answer as Server-Sent Events with `[n]` citations.

Chunking (`src/lib/server/chunk.ts`) splits on paragraphs, lines, then sentence ends, including the
Ethiopic marks `።` `፧` `፤` `፦` `፣`, so Amharic and Tigrinya chunks end at real sentences.

## API

| Method | Path                  | Body                                  | Response                                        |
| ------ | --------------------- | ------------------------------------- | ----------------------------------------------- |
| GET    | `/api/documents`      |                                       | `DocumentFile[]`                                |
| POST   | `/api/documents`      | multipart `file` (PDF/DOCX/TXT/MD, ≤25 MB) | `DocumentFile` (status `processing`)       |
| GET    | `/api/documents/:id`  |                                       | `DocumentFile`                                  |
| DELETE | `/api/documents/:id`  |                                       | `204` (chunks are deleted too)                  |
| POST   | `/api/ask`            | `{ question, language, documentIds }` | `text/event-stream` of `sources`, `text`, `done` or `error` events |

`language` is one of `en`, `om`, `am`, `ti`. See `src/lib/types.ts` for `DocumentFile` and `SourcePassage`.

## Environment

| Variable                     | Required | Default                    |
| ---------------------------- | -------- | -------------------------- |
| `NEXT_PUBLIC_API_URL`        | yes (`/api`) | unset = mock mode      |
| `DATABASE_URL`               | yes      |                            |
| `OPENROUTER_API_KEY`         | yes      |                            |
| `OPENROUTER_CHAT_MODEL`      | no       | `google/gemini-3.8-flash`  |
| `OPENROUTER_EMBEDDING_MODEL` | no       | `baai/bge-m3` (must output 1024 dims) |

## Limits to know

- No user accounts: every visitor sees every document. Chats are kept in the browser only.
- The daily question limit is counted in the browser, not enforced by the server.
- Indexing runs in the web server process. If it restarts mid-way, the document is marked as failed
  after 15 minutes and must be uploaded again.
- Scanned PDFs (images only) have no text and are rejected; OCR is not implemented.
- Each question is answered on its own; earlier messages in the chat are not sent to the model.

## Where things live

- `src/app/api/`: route handlers
- `src/lib/server/`: extraction, chunking, OpenRouter client, database, retrieval and prompt
- `db/schema.sql`, `scripts/db-setup.mjs`: database schema and setup
- `src/lib/store.tsx`: app state (documents, chats, upload and ask flows)
- `src/lib/api.ts`: browser data layer (real backend or mock)
- `src/lib/i18n.ts`: language names, placeholders, greetings, suggestion prompts
- `src/components/`: UI (sidebar, composer, messages, sources panel)
