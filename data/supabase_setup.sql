-- ============================================================
-- GeoPulse — Supabase SQL Setup
-- Run this ONCE in the Supabase SQL Editor (Dashboard > SQL Editor > New Query)
-- ============================================================

-- 1. News articles (raw RSS ingestion)
CREATE TABLE IF NOT EXISTS news_articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(1000) NOT NULL,
    summary TEXT,
    source VARCHAR(200) NOT NULL,
    published_at TIMESTAMP WITH TIME ZONE,
    url VARCHAR(2000) NOT NULL UNIQUE,
    processed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. AI-processed news events
CREATE TABLE IF NOT EXISTS news_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    article_id UUID NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE,
    event_type VARCHAR(100) NOT NULL,
    sentiment_score DOUBLE PRECISION NOT NULL,
    risk_score DOUBLE PRECISION NOT NULL,
    region VARCHAR(200),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Geopolitical Tension Index (one row per region, upserted every 15 min)
CREATE TABLE IF NOT EXISTS geopolitical_index (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region VARCHAR(200) NOT NULL UNIQUE,
    gti_score DOUBLE PRECISION NOT NULL CHECK (gti_score BETWEEN 0 AND 100),
    event_count INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Geopolitical events (legacy/manual events)
CREATE TABLE IF NOT EXISTS geopolitical_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(500) NOT NULL,
    description TEXT,
    source_url VARCHAR(1000),
    source_name VARCHAR(200),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    country VARCHAR(100),
    region VARCHAR(100),
    category VARCHAR(100),
    sentiment_score DOUBLE PRECISION,
    sentiment_label VARCHAR(20),
    severity INTEGER CHECK (severity BETWEEN 1 AND 10),
    tension_score DOUBLE PRECISION CHECK (tension_score BETWEEN 0 AND 100),
    event_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE
);

-- 5. Tension indices (historical snapshots)
CREATE TABLE IF NOT EXISTS tension_indices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region VARCHAR(100) NOT NULL,
    score DOUBLE PRECISION NOT NULL CHECK (score BETWEEN 0 AND 100),
    previous_score DOUBLE PRECISION,
    change_percentage DOUBLE PRECISION,
    contributing_factors JSONB DEFAULT '[]'::jsonb,
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    period VARCHAR(50) DEFAULT 'daily'
);

-- 6. Detected geopolitical narratives (rebuilt every 30 min)
CREATE TABLE IF NOT EXISTS news_narratives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(500) NOT NULL,
    article_count INTEGER NOT NULL,
    avg_sentiment DOUBLE PRECISION NOT NULL,
    avg_risk_score DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. AI-generated intelligence summaries
CREATE TABLE IF NOT EXISTS global_summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    summary_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- Indexes
-- ============================================================

-- news_articles
CREATE INDEX IF NOT EXISTS idx_articles_published ON news_articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_source ON news_articles(source);
CREATE INDEX IF NOT EXISTS idx_articles_processed ON news_articles(processed) WHERE processed = FALSE;

-- news_events
CREATE INDEX IF NOT EXISTS idx_news_events_article ON news_events(article_id);
CREATE INDEX IF NOT EXISTS idx_news_events_type ON news_events(event_type);
CREATE INDEX IF NOT EXISTS idx_news_events_risk ON news_events(risk_score DESC);
CREATE INDEX IF NOT EXISTS idx_news_events_region ON news_events(region);
CREATE INDEX IF NOT EXISTS idx_news_events_created ON news_events(created_at DESC);

-- geopolitical_index
CREATE INDEX IF NOT EXISTS idx_gti_score ON geopolitical_index(gti_score DESC);
CREATE INDEX IF NOT EXISTS idx_gti_region ON geopolitical_index(region);

-- geopolitical_events
CREATE INDEX IF NOT EXISTS idx_events_region ON geopolitical_events(region);
CREATE INDEX IF NOT EXISTS idx_events_category ON geopolitical_events(category);
CREATE INDEX IF NOT EXISTS idx_events_event_date ON geopolitical_events(event_date DESC);
CREATE INDEX IF NOT EXISTS idx_events_active ON geopolitical_events(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_events_coords ON geopolitical_events(latitude, longitude);

-- tension_indices
CREATE INDEX IF NOT EXISTS idx_tension_region ON tension_indices(region);
CREATE INDEX IF NOT EXISTS idx_tension_calculated ON tension_indices(calculated_at DESC);

-- news_narratives
CREATE INDEX IF NOT EXISTS idx_narratives_created ON news_narratives(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_narratives_risk ON news_narratives(avg_risk_score DESC);

-- global_summaries
CREATE INDEX IF NOT EXISTS idx_summaries_created ON global_summaries(created_at DESC);

-- ============================================================
-- Trigger: auto-update updated_at on geopolitical_events
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_events_updated_at ON geopolitical_events;
CREATE TRIGGER update_events_updated_at
    BEFORE UPDATE ON geopolitical_events
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
