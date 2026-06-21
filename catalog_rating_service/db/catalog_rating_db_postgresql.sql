-- ============================================================
-- Quetxal TV - catalog-rating-service
-- Base de datos: catalog_rating_db
-- Motor recomendado: PostgreSQL
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS contents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL UNIQUE,
    description TEXT,
    content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('MOVIE', 'SERIES')),
    release_year INT CHECK (release_year IS NULL OR release_year >= 1888),
    duration_minutes INT CHECK (duration_minutes IS NULL OR duration_minutes > 0),
    age_rating VARCHAR(20) NOT NULL DEFAULT 'ALL' CHECK (age_rating IN ('ALL', 'PG13', 'R')),
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'PUBLISHED', 'UNAVAILABLE', 'ARCHIVED')),
    poster_url TEXT,
    video_url TEXT,
    trailer_url TEXT,
    published_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE contents ADD COLUMN IF NOT EXISTS video_url TEXT;

UPDATE contents
SET age_rating = CASE
    WHEN upper(replace(coalesce(age_rating, ''), '-', '')) IN ('', 'G', 'PG', 'ALL', 'ATP') THEN 'ALL'
    WHEN upper(replace(age_rating, '-', '')) IN ('PG13', '13', '+13') THEN 'PG13'
    WHEN upper(age_rating) IN ('R', '18', '+18') THEN 'R'
    ELSE 'ALL'
END;

ALTER TABLE contents ALTER COLUMN age_rating SET DEFAULT 'ALL';
ALTER TABLE contents ALTER COLUMN age_rating SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ck_contents_age_rating'
    ) THEN
        ALTER TABLE contents
            ADD CONSTRAINT ck_contents_age_rating
            CHECK (age_rating IN ('ALL', 'PG13', 'R'));
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS seasons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    season_number INT NOT NULL CHECK (season_number > 0),
    title VARCHAR(200),
    description TEXT,
    release_year INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (content_id, season_number)
);

CREATE TABLE IF NOT EXISTS episodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    season_id UUID NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
    episode_number INT NOT NULL CHECK (episode_number > 0),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    duration_minutes INT CHECK (duration_minutes IS NULL OR duration_minutes > 0),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (season_id, episode_number)
);

CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS genres (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS content_categories (
    content_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    PRIMARY KEY (content_id, category_id)
);

CREATE TABLE IF NOT EXISTS content_genres (
    content_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    genre_id UUID NOT NULL REFERENCES genres(id) ON DELETE RESTRICT,
    PRIMARY KEY (content_id, genre_id)
);

CREATE TABLE IF NOT EXISTS actors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(160) NOT NULL,
    nationality VARCHAR(100),
    biography TEXT,
    birth_date DATE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS content_cast (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    actor_id UUID NOT NULL REFERENCES actors(id) ON DELETE RESTRICT,
    character_name VARCHAR(160),
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (content_id, actor_id, character_name)
);

CREATE TABLE IF NOT EXISTS ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    profile_id VARCHAR(100) NOT NULL,
    rating_type VARCHAR(20) NOT NULL CHECK (rating_type IN ('STARS', 'THUMB')),
    stars INT CHECK (stars IS NULL OR stars BETWEEN 1 AND 5),
    recommended BOOLEAN,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (content_id, profile_id),
    CONSTRAINT ck_rating_value CHECK (
        (rating_type = 'STARS' AND stars IS NOT NULL AND recommended IS NULL)
        OR
        (rating_type = 'THUMB' AND stars IS NULL AND recommended IS NOT NULL)
    )
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_name VARCHAR(80) NOT NULL,
    entity_id UUID,
    operation VARCHAR(20) NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),
    old_data JSONB,
    new_data JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contents_status ON contents(status);
CREATE INDEX IF NOT EXISTS idx_contents_type ON contents(content_type);
CREATE INDEX IF NOT EXISTS idx_contents_title ON contents(title);
CREATE INDEX IF NOT EXISTS idx_content_categories_category ON content_categories(category_id);
CREATE INDEX IF NOT EXISTS idx_content_genres_genre ON content_genres(genre_id);
CREATE INDEX IF NOT EXISTS idx_content_cast_actor ON content_cast(actor_id);
CREATE INDEX IF NOT EXISTS idx_ratings_content ON ratings(content_id);
CREATE INDEX IF NOT EXISTS idx_ratings_profile ON ratings(profile_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_name, entity_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION normalize_rating_recommendation(
    p_rating_type VARCHAR,
    p_stars INT,
    p_recommended BOOLEAN
)
RETURNS BOOLEAN AS $$
BEGIN
    IF p_rating_type = 'THUMB' THEN
        RETURN p_recommended;
    END IF;
    IF p_rating_type = 'STARS' THEN
        RETURN p_stars >= 4;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_porcentaje_recomendacion(p_content_id UUID)
RETURNS NUMERIC(5,2) AS $$
DECLARE
    total_ratings INT;
    positive_ratings INT;
BEGIN
    SELECT COUNT(*) INTO total_ratings
    FROM ratings
    WHERE content_id = p_content_id;

    IF total_ratings = 0 THEN
        RETURN 0.00;
    END IF;

    SELECT COUNT(*) INTO positive_ratings
    FROM ratings
    WHERE content_id = p_content_id
      AND normalize_rating_recommendation(rating_type, stars, recommended) = TRUE;

    RETURN ROUND((positive_ratings::NUMERIC / total_ratings::NUMERIC) * 100, 2);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION audit_row_change()
RETURNS TRIGGER AS $$
DECLARE
    v_entity_id UUID;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_entity_id = NEW.id;
        INSERT INTO audit_logs(entity_name, entity_id, operation, old_data, new_data)
        VALUES (TG_TABLE_NAME, v_entity_id, TG_OP, NULL, TO_JSONB(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        v_entity_id = NEW.id;
        INSERT INTO audit_logs(entity_name, entity_id, operation, old_data, new_data)
        VALUES (TG_TABLE_NAME, v_entity_id, TG_OP, TO_JSONB(OLD), TO_JSONB(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        v_entity_id = OLD.id;
        INSERT INTO audit_logs(entity_name, entity_id, operation, old_data, new_data)
        VALUES (TG_TABLE_NAME, v_entity_id, TG_OP, TO_JSONB(OLD), NULL);
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_contents_updated_at ON contents;
CREATE TRIGGER trg_contents_updated_at BEFORE UPDATE ON contents
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_seasons_updated_at ON seasons;
CREATE TRIGGER trg_seasons_updated_at BEFORE UPDATE ON seasons
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_episodes_updated_at ON episodes;
CREATE TRIGGER trg_episodes_updated_at BEFORE UPDATE ON episodes
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_categories_updated_at ON categories;
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON categories
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_genres_updated_at ON genres;
CREATE TRIGGER trg_genres_updated_at BEFORE UPDATE ON genres
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_actors_updated_at ON actors;
CREATE TRIGGER trg_actors_updated_at BEFORE UPDATE ON actors
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_ratings_updated_at ON ratings;
CREATE TRIGGER trg_ratings_updated_at BEFORE UPDATE ON ratings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_audit_contents ON contents;
CREATE TRIGGER trg_audit_contents AFTER INSERT OR UPDATE OR DELETE ON contents
FOR EACH ROW EXECUTE FUNCTION audit_row_change();
DROP TRIGGER IF EXISTS trg_audit_ratings ON ratings;
CREATE TRIGGER trg_audit_ratings AFTER INSERT OR UPDATE OR DELETE ON ratings
FOR EACH ROW EXECUTE FUNCTION audit_row_change();

CREATE OR REPLACE VIEW vw_catalogo_publicado AS
SELECT
    c.id AS content_id,
    c.title,
    c.slug,
    c.description,
    c.content_type,
    c.release_year,
    c.duration_minutes,
    c.age_rating,
    c.poster_url,
    c.published_at,
    COALESCE(STRING_AGG(DISTINCT g.name, ', '), '') AS genres,
    COALESCE(STRING_AGG(DISTINCT cat.name, ', '), '') AS categories,
    fn_porcentaje_recomendacion(c.id) AS recommendation_percentage,
    c.video_url
FROM contents c
LEFT JOIN content_genres cg ON cg.content_id = c.id
LEFT JOIN genres g ON g.id = cg.genre_id AND g.is_active = TRUE
LEFT JOIN content_categories cc ON cc.content_id = c.id
LEFT JOIN categories cat ON cat.id = cc.category_id AND cat.is_active = TRUE
WHERE c.status = 'PUBLISHED'
  AND (c.published_at IS NULL OR c.published_at <= (NOW() AT TIME ZONE 'America/Guatemala'))
GROUP BY c.id;

CREATE OR REPLACE VIEW vw_detalle_contenido AS
SELECT
    c.id AS content_id,
    c.title,
    c.slug,
    c.description,
    c.content_type,
    c.release_year,
    c.duration_minutes,
    c.age_rating,
    c.poster_url,
    c.trailer_url,
    c.published_at,
    COALESCE(STRING_AGG(DISTINCT g.name, ', '), '') AS genres,
    COALESCE(STRING_AGG(DISTINCT cat.name, ', '), '') AS categories,
    fn_porcentaje_recomendacion(c.id) AS recommendation_percentage,
    c.video_url
FROM contents c
LEFT JOIN content_genres cg ON cg.content_id = c.id
LEFT JOIN genres g ON g.id = cg.genre_id AND g.is_active = TRUE
LEFT JOIN content_categories cc ON cc.content_id = c.id
LEFT JOIN categories cat ON cat.id = cc.category_id AND cat.is_active = TRUE
WHERE c.status = 'PUBLISHED'
  AND (c.published_at IS NULL OR c.published_at <= (NOW() AT TIME ZONE 'America/Guatemala'))
GROUP BY c.id;

CREATE OR REPLACE VIEW vw_reparto_contenido AS
SELECT
    c.id AS content_id,
    c.title AS content_title,
    a.id AS actor_id,
    a.full_name AS actor_name,
    cc.character_name,
    cc.sort_order
FROM contents c
JOIN content_cast cc ON cc.content_id = c.id
JOIN actors a ON a.id = cc.actor_id
WHERE c.status = 'PUBLISHED'
ORDER BY c.title, cc.sort_order, a.full_name;

CREATE OR REPLACE PROCEDURE sp_registrar_o_actualizar_calificacion(
    IN p_content_id UUID,
    IN p_profile_id VARCHAR,
    IN p_rating_type VARCHAR,
    IN p_stars INT,
    IN p_recommended BOOLEAN
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_content_status VARCHAR(20);
BEGIN
    SELECT status INTO v_content_status
    FROM contents
    WHERE id = p_content_id;

    IF v_content_status IS NULL THEN
        RAISE EXCEPTION 'El contenido no existe.';
    END IF;

    IF v_content_status <> 'PUBLISHED' THEN
        RAISE EXCEPTION 'El contenido no está disponible para calificación.';
    END IF;

    INSERT INTO ratings(content_id, profile_id, rating_type, stars, recommended)
    VALUES (p_content_id, p_profile_id, p_rating_type, p_stars, p_recommended)
    ON CONFLICT (content_id, profile_id)
    DO UPDATE SET
        rating_type = EXCLUDED.rating_type,
        stars = EXCLUDED.stars,
        recommended = EXCLUDED.recommended,
        updated_at = NOW();
END;
$$;
