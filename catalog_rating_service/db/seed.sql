-- Minimal local seed data for catalog-rating-service.
-- Safe to run more than once because records use fixed UUIDs and upserts.

INSERT INTO categories (id, name, description, is_active)
VALUES
    ('11111111-1111-1111-1111-111111111101', 'Destacados', 'Contenido recomendado por la plataforma.', TRUE),
    ('11111111-1111-1111-1111-111111111102', 'Familia', 'Contenido apto para ver en familia.', TRUE),
    ('11111111-1111-1111-1111-111111111103', 'Originales', 'Producciones originales de Quetxal TV.', TRUE)
ON CONFLICT (name) DO UPDATE SET
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

INSERT INTO genres (id, name, is_active)
VALUES
    ('22222222-2222-2222-2222-222222222201', 'Aventura', TRUE),
    ('22222222-2222-2222-2222-222222222202', 'Drama', TRUE),
    ('22222222-2222-2222-2222-222222222203', 'Comedia', TRUE),
    ('22222222-2222-2222-2222-222222222204', 'Documental', TRUE)
ON CONFLICT (name) DO UPDATE SET
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

INSERT INTO actors (id, full_name, nationality, biography, birth_date)
VALUES
    ('33333333-3333-3333-3333-333333333301', 'Ana Morales', 'Guatemala', 'Actriz de cine y television.', '1988-04-12'),
    ('33333333-3333-3333-3333-333333333302', 'Luis Herrera', 'Mexico', 'Actor principal en producciones regionales.', '1982-09-21'),
    ('33333333-3333-3333-3333-333333333303', 'Mariana Cruz', 'El Salvador', 'Actriz y narradora documental.', '1990-02-08'),
    ('33333333-3333-3333-3333-333333333304', 'Carlos Itzep', 'Guatemala', 'Actor de reparto y teatro.', '1979-11-03')
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    nationality = EXCLUDED.nationality,
    biography = EXCLUDED.biography,
    birth_date = EXCLUDED.birth_date,
    updated_at = NOW();

INSERT INTO contents (
    id,
    title,
    slug,
    description,
    content_type,
    release_year,
    duration_minutes,
    age_rating,
    status,
    poster_url,
    video_url,
    trailer_url,
    published_at
)
VALUES
    (
        '44444444-4444-4444-4444-444444444401',
        'El Sendero del Quetzal',
        'el-sendero-del-quetzal',
        'Una aventura familiar por las montanas guatemaltecas.',
        'MOVIE',
        2024,
        104,
        'ALL',
        'PUBLISHED',
        'https://picsum.photos/seed/sendero-quetzal/600/900',
        'https://storage.googleapis.com/quetxal-tv-placeholder/videos/sendero-quetzal.mp4',
        'https://www.youtube.com/watch?v=l5OZu-IrXpw',
        NOW() AT TIME ZONE 'America/Guatemala'
    ),
    (
        '44444444-4444-4444-4444-444444444402',
        'Ciudad de Niebla',
        'ciudad-de-niebla',
        'Drama urbano sobre memoria, comunidad y segundas oportunidades.',
        'MOVIE',
        2023,
        118,
        'PG13',
        'PUBLISHED',
        'https://picsum.photos/seed/ciudad-niebla/600/900',
        'https://storage.googleapis.com/quetxal-tv-placeholder/videos/ciudad-niebla.mp4',
        'https://www.youtube.com/watch?v=l5OZu-IrXpw',
        NOW() AT TIME ZONE 'America/Guatemala'
    ),
    (
        '44444444-4444-4444-4444-444444444403',
        'Risas de Mercado',
        'risas-de-mercado',
        'Comedia sobre vendedores que intentan salvar su mercado local.',
        'MOVIE',
        2022,
        92,
        'ALL',
        'PUBLISHED',
        'https://picsum.photos/seed/risas-mercado/600/900',
        'https://storage.googleapis.com/quetxal-tv-placeholder/videos/risas-mercado.mp4',
        'https://www.youtube.com/watch?v=l5OZu-IrXpw',
        NOW() AT TIME ZONE 'America/Guatemala'
    ),
    (
        '44444444-4444-4444-4444-444444444404',
        'Cronicas del Lago',
        'cronicas-del-lago',
        'Serie documental sobre historias alrededor de un lago ancestral.',
        'SERIES',
        2024,
        NULL,
        'ALL',
        'PUBLISHED',
        'https://picsum.photos/seed/cronicas-lago/600/900',
        'https://storage.googleapis.com/quetxal-tv-placeholder/videos/cronicas-lago.mp4',
        'https://www.youtube.com/watch?v=l5OZu-IrXpw',
        NOW() AT TIME ZONE 'America/Guatemala'
    ),
    (
        '44444444-4444-4444-4444-444444444405',
        'Barrio Central',
        'barrio-central',
        'Serie dramatica sobre una comunidad que cambia con cada temporada.',
        'SERIES',
        2023,
        NULL,
        'PG13',
        'PUBLISHED',
        'https://picsum.photos/seed/barrio-central/600/900',
        'https://storage.googleapis.com/quetxal-tv-placeholder/videos/barrio-central.mp4',
        'https://www.youtube.com/watch?v=l5OZu-IrXpw',
        NOW() AT TIME ZONE 'America/Guatemala'
    )
ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    content_type = EXCLUDED.content_type,
    release_year = EXCLUDED.release_year,
    duration_minutes = EXCLUDED.duration_minutes,
    age_rating = EXCLUDED.age_rating,
    status = EXCLUDED.status,
    poster_url = EXCLUDED.poster_url,
    video_url = EXCLUDED.video_url,
    trailer_url = EXCLUDED.trailer_url,
    published_at = EXCLUDED.published_at,
    updated_at = NOW();

INSERT INTO content_categories (content_id, category_id)
VALUES
    ('44444444-4444-4444-4444-444444444401', '11111111-1111-1111-1111-111111111101'),
    ('44444444-4444-4444-4444-444444444401', '11111111-1111-1111-1111-111111111102'),
    ('44444444-4444-4444-4444-444444444402', '11111111-1111-1111-1111-111111111101'),
    ('44444444-4444-4444-4444-444444444403', '11111111-1111-1111-1111-111111111102'),
    ('44444444-4444-4444-4444-444444444404', '11111111-1111-1111-1111-111111111103'),
    ('44444444-4444-4444-4444-444444444405', '11111111-1111-1111-1111-111111111103')
ON CONFLICT (content_id, category_id) DO NOTHING;

INSERT INTO content_genres (content_id, genre_id)
VALUES
    ('44444444-4444-4444-4444-444444444401', '22222222-2222-2222-2222-222222222201'),
    ('44444444-4444-4444-4444-444444444402', '22222222-2222-2222-2222-222222222202'),
    ('44444444-4444-4444-4444-444444444403', '22222222-2222-2222-2222-222222222203'),
    ('44444444-4444-4444-4444-444444444404', '22222222-2222-2222-2222-222222222204'),
    ('44444444-4444-4444-4444-444444444405', '22222222-2222-2222-2222-222222222202')
ON CONFLICT (content_id, genre_id) DO NOTHING;

INSERT INTO seasons (id, content_id, season_number, title, description, release_year)
VALUES
    ('55555555-5555-5555-5555-555555555501', '44444444-4444-4444-4444-444444444404', 1, 'Temporada 1', 'Primer recorrido por el lago.', 2024),
    ('55555555-5555-5555-5555-555555555502', '44444444-4444-4444-4444-444444444405', 1, 'Temporada 1', 'Inicio de los conflictos del barrio.', 2023),
    ('55555555-5555-5555-5555-555555555503', '44444444-4444-4444-4444-444444444405', 2, 'Temporada 2', 'Nuevas alianzas y decisiones.', 2024)
ON CONFLICT (content_id, season_number) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    release_year = EXCLUDED.release_year,
    updated_at = NOW();

INSERT INTO episodes (id, season_id, episode_number, title, description, duration_minutes)
SELECT seed.id, seasons.id, seed.episode_number, seed.title, seed.description, seed.duration_minutes
FROM (VALUES
    ('66666666-6666-6666-6666-666666666601'::UUID, '44444444-4444-4444-4444-444444444404'::UUID, 1, 1, 'La orilla', 'Una comunidad presenta sus memorias.', 42),
    ('66666666-6666-6666-6666-666666666602'::UUID, '44444444-4444-4444-4444-444444444404'::UUID, 1, 2, 'El viaje', 'Historias de familias viajeras.', 45),
    ('66666666-6666-6666-6666-666666666603'::UUID, '44444444-4444-4444-4444-444444444405'::UUID, 1, 1, 'Llegadas', 'Nuevos vecinos llegan al barrio.', 38),
    ('66666666-6666-6666-6666-666666666604'::UUID, '44444444-4444-4444-4444-444444444405'::UUID, 1, 2, 'La reunion', 'La comunidad toma una decision dificil.', 40),
    ('66666666-6666-6666-6666-666666666605'::UUID, '44444444-4444-4444-4444-444444444405'::UUID, 2, 1, 'Cambios', 'El barrio se prepara para una nueva etapa.', 41)
) AS seed(id, content_id, season_number, episode_number, title, description, duration_minutes)
JOIN seasons ON seasons.content_id = seed.content_id AND seasons.season_number = seed.season_number
ON CONFLICT (season_id, episode_number) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    duration_minutes = EXCLUDED.duration_minutes,
    updated_at = NOW();

INSERT INTO content_cast (id, content_id, actor_id, character_name, sort_order)
VALUES
    ('77777777-7777-7777-7777-777777777701', '44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333301', 'Lucia', 1),
    ('77777777-7777-7777-7777-777777777702', '44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333302', 'Mateo', 2),
    ('77777777-7777-7777-7777-777777777703', '44444444-4444-4444-4444-444444444402', '33333333-3333-3333-3333-333333333303', 'Elena', 1),
    ('77777777-7777-7777-7777-777777777704', '44444444-4444-4444-4444-444444444403', '33333333-3333-3333-3333-333333333304', 'Don Tomas', 1),
    ('77777777-7777-7777-7777-777777777705', '44444444-4444-4444-4444-444444444404', '33333333-3333-3333-3333-333333333303', 'Narradora', 1),
    ('77777777-7777-7777-7777-777777777706', '44444444-4444-4444-4444-444444444405', '33333333-3333-3333-3333-333333333301', 'Rosa', 1)
ON CONFLICT (content_id, actor_id, character_name) DO UPDATE SET
    sort_order = EXCLUDED.sort_order;

INSERT INTO ratings (id, content_id, profile_id, rating_type, stars, recommended)
VALUES
    ('88888888-8888-8888-8888-888888888801', '44444444-4444-4444-4444-444444444401', '99999999-9999-9999-9999-999999999901', 'STARS', 5, NULL),
    ('88888888-8888-8888-8888-888888888802', '44444444-4444-4444-4444-444444444401', '99999999-9999-9999-9999-999999999902', 'THUMB', NULL, TRUE),
    ('88888888-8888-8888-8888-888888888803', '44444444-4444-4444-4444-444444444402', '99999999-9999-9999-9999-999999999901', 'STARS', 3, NULL),
    ('88888888-8888-8888-8888-888888888804', '44444444-4444-4444-4444-444444444404', '99999999-9999-9999-9999-999999999903', 'THUMB', NULL, FALSE),
    ('88888888-8888-8888-8888-888888888805', '44444444-4444-4444-4444-444444444405', '99999999-9999-9999-9999-999999999904', 'STARS', 4, NULL)
ON CONFLICT (content_id, profile_id) DO UPDATE SET
    rating_type = EXCLUDED.rating_type,
    stars = EXCLUDED.stars,
    recommended = EXCLUDED.recommended,
    updated_at = NOW();
