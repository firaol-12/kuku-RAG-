# Kutkut frontend

Next.js 16 (App Router) + Tailwind CSS v4 + TypeScript UI for a multilingual RAG app.
Users upload documents, ask questions in Afaan Oromoo, Amharic, Tigrinya or English,
and get answers with the source passages shown.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
```

Without a backend, the UI runs on an in-browser mock (`src/lib/api.ts`), so uploads,
streaming answers, and citations all work for demos.

## Connect a backend

Set `NEXT_PUBLIC_API_URL` in `.env.local`. The frontend expects:

| Method | Path         | Body                                        | Response                                  |
| ------ | ------------ | ------------------------------------------- | ----------------------------------------- |
| POST   | `/documents` | multipart `file`                            | `{ id, name, sizeBytes, pages }`          |
| POST   | `/ask`       | `{ question, language, documentIds }`       | `{ answer, sources: SourcePassage[] }`    |

`language` is one of `en`, `om`, `am`, `ti`. In `answer`, `[1]`, `[2]`… refer to
`sources[0]`, `sources[1]`…; `**bold**` and `- ` bullet lists are rendered.
See `src/lib/types.ts` for `SourcePassage`.

## Where things live

- `src/app/globals.css`: brand palette (`brand-500` = `#4558ff`) and light/dark tokens
- `src/lib/store.tsx`: app state (documents, chats, upload and ask flows)
- `src/lib/i18n.ts`: language names, placeholders, greetings, suggestion prompts
- `src/components/`: UI (sidebar, composer, messages, sources panel)
