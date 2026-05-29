-- SupportOps AI — Supabase Schema
-- Run this in your Supabase project: SQL Editor → New query → paste → Run

-- ─── tickets ──────────────────────────────────────────────────────────────────
-- One row per analyzed ticket.
-- Agent output columns are JSONB so the schema never needs a migration when
-- agent output shapes evolve — TypeScript handles the shape.

CREATE TABLE IF NOT EXISTS tickets (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_text  TEXT        NOT NULL,
  source       TEXT        NOT NULL DEFAULT 'unknown',  -- 'analyze' | 'workflow' | 'test-mode'

  -- Agent outputs — null when that agent did not run for this ticket
  analysis     JSONB,   -- TicketAnalysis
  escalation   JSONB,   -- EscalationAgentOutput
  feedback     JSONB,   -- ProductFeedbackAgentOutput
  kb           JSONB,   -- KBAgentOutput

  analyzed_at  TIMESTAMPTZ DEFAULT NOW(),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Only index tickets that actually have feedback — used by insights aggregation
-- Zendesk (and future external source) columns.
-- external_id format: "zendesk:12345" — unique, prevents duplicate imports.
ALTER TABLE tickets
  ADD COLUMN IF NOT EXISTS external_id  TEXT,
  ADD COLUMN IF NOT EXISTS external_url TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_tickets_external_id
  ON tickets (external_id)
  WHERE external_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tickets_feedback
  ON tickets (created_at DESC)
  WHERE feedback IS NOT NULL;

-- ─── product_insights ─────────────────────────────────────────────────────────
-- Cached aggregated insights snapshots.
-- A new row is written every time "Generate Summary" is clicked.
-- The latest row is used as the cached insights state.

CREATE TABLE IF NOT EXISTS product_insights (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  period_label      TEXT        NOT NULL DEFAULT 'All time',
  tickets_analyzed  INTEGER     NOT NULL DEFAULT 0,

  pain_points       JSONB       NOT NULL DEFAULT '[]',
  feature_requests  JSONB       NOT NULL DEFAULT '[]',
  trending_issues   JSONB       NOT NULL DEFAULT '[]',
  opportunities     JSONB       NOT NULL DEFAULT '[]',
  executive_summary TEXT,

  generated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_insights_generated_at
  ON product_insights (generated_at DESC);

-- ─── pgvector + kb_articles ───────────────────────────────────────────────────
-- Requires pgvector extension — enable once in Supabase:
--   Extensions → search "vector" → enable

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS kb_articles (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT        NOT NULL,
  content      TEXT        NOT NULL,
  category     TEXT        NOT NULL DEFAULT 'General',
  tags         TEXT[]      DEFAULT '{}',
  embedding    vector(1536),          -- text-embedding-3-small
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- hnsw index: works correctly at any table size (no minimum-rows requirement)
CREATE INDEX IF NOT EXISTS idx_kb_articles_embedding
  ON kb_articles USING hnsw (embedding vector_cosine_ops);

-- Cosine similarity search function (call via supabase.rpc)
CREATE OR REPLACE FUNCTION match_kb_articles(
  query_embedding vector(1536),
  match_threshold FLOAT  DEFAULT 0.65,
  match_count     INT    DEFAULT 3
)
RETURNS TABLE (
  id         UUID,
  title      TEXT,
  content    TEXT,
  category   TEXT,
  tags       TEXT[],
  similarity FLOAT
)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT
    k.id, k.title, k.content, k.category, k.tags,
    1 - (k.embedding <=> query_embedding) AS similarity
  FROM kb_articles k
  WHERE k.embedding IS NOT NULL
    AND 1 - (k.embedding <=> query_embedding) > match_threshold
  ORDER BY k.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
