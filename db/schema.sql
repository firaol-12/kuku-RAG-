-- Kuku schema. Safe to run more than once (npm run db:setup).
-- Enabling the extension needs a superuser the first time; see README "Database setup".
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL,
  size_bytes  bigint      NOT NULL,
  pages       integer,                      -- NULL for formats without pages (DOCX, TXT, MD)
  status      text        NOT NULL CHECK (status IN ('processing', 'ready', 'error')),
  error       text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chunks (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id  uuid    NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
  chunk_index  integer NOT NULL,
  page         integer,
  content      text    NOT NULL,
  -- 1024 = baai/bge-m3. Changing the embedding model means changing this and re-indexing.
  embedding    vector(1024) NOT NULL,
  UNIQUE (document_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS chunks_embedding_idx ON chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS documents_created_at_idx ON documents (created_at DESC);
