-- ==============================================================
-- Add slug column to articles table for SEO-friendly URLs
-- Run this in Supabase Dashboard → SQL Editor
-- ==============================================================

-- 1. Add slug column to articles table if it doesn't already exist
ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS slug TEXT;

-- 2. Populate slug for existing articles from their title
UPDATE public.articles
SET slug = LOWER(
  REGEXP_REPLACE(
    REGEXP_REPLACE(
      REGEXP_REPLACE(title, '[^a-zA-Z0-9\s-]', '', 'g'),
      '\s+', '-', 'g'
    ),
    '-+', '-', 'g'
  )
) || '-' || LEFT(id::text, 8)
WHERE slug IS NULL OR slug = '';

-- 3. Create index for fast slug lookups
CREATE INDEX IF NOT EXISTS idx_articles_slug ON public.articles (slug);

-- 4. Create trigger to auto-generate slug on insert if not provided
CREATE OR REPLACE FUNCTION public.set_article_slug()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug := LOWER(
      REGEXP_REPLACE(
        REGEXP_REPLACE(
          REGEXP_REPLACE(NEW.title, '[^a-zA-Z0-9\s-]', '', 'g'),
          '\s+', '-', 'g'
        ),
        '-+', '-', 'g'
      )
    );
    -- Ensure non-empty slug
    IF NEW.slug IS NULL OR NEW.slug = '' THEN
      NEW.slug := 'article-' || LEFT(NEW.id::text, 8);
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_article_slug ON public.articles;
CREATE TRIGGER trigger_set_article_slug
  BEFORE INSERT OR UPDATE OF title ON public.articles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_article_slug();

