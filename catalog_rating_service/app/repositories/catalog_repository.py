from math import ceil
from typing import Any

from app.repositories.connection import get_cursor


SORT_ORDER_SQL = {
    "TITLE_ASC": "title ASC",
    "TITLE_DESC": "title DESC",
    "RELEASE_YEAR_DESC": "release_year DESC NULLS LAST, title ASC",
    "RECOMMENDATION_DESC": "recommendation_percentage DESC, title ASC",
}


class CatalogRepository:
    def list_catalog(self, page: int, page_size: int, sort_order: str) -> dict[str, Any]:
        order_by = SORT_ORDER_SQL.get(sort_order, SORT_ORDER_SQL["TITLE_ASC"])
        return self._query_catalog(
            where_clauses=[],
            params=[],
            page=page,
            page_size=page_size,
            order_by=order_by,
        )

    def search_content(
        self,
        query: str | None,
        category: str | None,
        genre: str | None,
        content_type: str | None,
        page: int,
        page_size: int,
        sort_order: str,
    ) -> dict[str, Any]:
        where_clauses: list[str] = []
        params: list[Any] = []

        if query:
            where_clauses.append("title ILIKE %s")
            params.append(f"%{query}%")

        if category:
            where_clauses.append(
                """
                EXISTS (
                    SELECT 1
                    FROM content_categories cc
                    JOIN categories cat ON cat.id = cc.category_id
                    WHERE cc.content_id = vw_catalogo_publicado.content_id
                      AND cat.is_active = TRUE
                      AND cat.name ILIKE %s
                )
                """
            )
            params.append(f"%{category}%")

        if genre:
            where_clauses.append(
                """
                EXISTS (
                    SELECT 1
                    FROM content_genres cg
                    JOIN genres g ON g.id = cg.genre_id
                    WHERE cg.content_id = vw_catalogo_publicado.content_id
                      AND g.is_active = TRUE
                      AND g.name ILIKE %s
                )
                """
            )
            params.append(f"%{genre}%")

        if content_type:
            where_clauses.append("content_type = %s")
            params.append(content_type)

        order_by = SORT_ORDER_SQL.get(sort_order, SORT_ORDER_SQL["TITLE_ASC"])
        return self._query_catalog(where_clauses, params, page, page_size, order_by)

    def get_content_detail(self, content_id: str) -> dict[str, Any] | None:
        with get_cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    content_id,
                    title,
                    slug,
                    description,
                    content_type,
                    release_year,
                    duration_minutes,
                    age_rating,
                    poster_url,
                    video_url,
                    trailer_url,
                    categories,
                    genres,
                    recommendation_percentage
                FROM vw_detalle_contenido
                WHERE content_id = %s
                """,
                [content_id],
            )
            row = cursor.fetchone()

        if row is None:
            return None

        item = dict(row)
        item["categories"] = self._split_csv(item.get("categories"))
        item["genres"] = self._split_csv(item.get("genres"))
        item["cast"] = self.get_cast(content_id)
        item["seasons"] = self.get_seasons_with_episodes(content_id)
        return item

    def list_admin_content(
        self,
        page: int,
        page_size: int,
        status: str | None,
        content_type: str | None,
        query: str | None,
    ) -> dict[str, Any]:
        offset = (page - 1) * page_size
        where_clauses: list[str] = []
        params: list[Any] = []

        if status:
            where_clauses.append("status = %s")
            params.append(status)
        if content_type:
            where_clauses.append("content_type = %s")
            params.append(content_type)
        if query:
            where_clauses.append("title ILIKE %s")
            params.append(f"%{query}%")

        where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

        with get_cursor() as cursor:
            cursor.execute(f"SELECT COUNT(*) AS total_items FROM contents {where_sql}", params)
            total_items = int(cursor.fetchone()["total_items"])

            cursor.execute(
                f"""
                SELECT
                    id AS content_id,
                    title,
                    slug,
                    description,
                    content_type,
                    release_year,
                    duration_minutes,
                    age_rating,
                    poster_url,
                    video_url,
                    status,
                    published_at,
                    created_at,
                    updated_at
                FROM contents
                {where_sql}
                ORDER BY updated_at DESC, title ASC
                LIMIT %s OFFSET %s
                """,
                [*params, page_size, offset],
            )
            rows = cursor.fetchall()

        return {
            "items": [self._hydrate_admin_content(dict(row)) for row in rows],
            "page": page,
            "page_size": page_size,
            "total_items": total_items,
            "total_pages": ceil(total_items / page_size) if total_items else 0,
        }

    def get_admin_content(self, content_id: str) -> dict[str, Any] | None:
        with get_cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    id AS content_id,
                    title,
                    slug,
                    description,
                    content_type,
                    release_year,
                    duration_minutes,
                    age_rating,
                    poster_url,
                    video_url,
                    status,
                    published_at,
                    created_at,
                    updated_at
                FROM contents
                WHERE id = %s
                """,
                [content_id],
            )
            row = cursor.fetchone()

        return self._hydrate_admin_content(dict(row)) if row else None

    def slug_exists(self, slug: str, exclude_content_id: str | None = None) -> bool:
        params: list[Any] = [slug]
        exclude_sql = ""
        if exclude_content_id:
            exclude_sql = "AND id <> %s"
            params.append(exclude_content_id)

        with get_cursor() as cursor:
            cursor.execute(
                f"SELECT EXISTS (SELECT 1 FROM contents WHERE slug = %s {exclude_sql}) AS exists",
                params,
            )
            return bool(cursor.fetchone()["exists"])

    def create_content(self, data: dict[str, Any], admin_user_id: str) -> dict[str, Any]:
        with get_cursor(commit=True) as cursor:
            self._set_admin_context(cursor, admin_user_id)
            cursor.execute(
                """
                INSERT INTO contents (
                    title,
                    slug,
                    description,
                    content_type,
                    release_year,
                    duration_minutes,
                    age_rating,
                    poster_url,
                    video_url,
                    status,
                    published_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING
                    id AS content_id,
                    title,
                    slug,
                    description,
                    content_type,
                    release_year,
                    duration_minutes,
                    age_rating,
                    poster_url,
                    video_url,
                    status,
                    published_at,
                    created_at,
                    updated_at
                """,
                [
                    data["title"],
                    data["slug"],
                    data.get("description"),
                    data["content_type"],
                    data.get("release_year"),
                    data.get("duration_minutes"),
                    data.get("age_rating"),
                    data.get("poster_url"),
                    data.get("video_url"),
                    data["status"],
                    data.get("published_at"),
                ],
            )
            content = dict(cursor.fetchone())
            self._replace_relationships(cursor, content["content_id"], data)
            return self._hydrate_admin_content(content)

    def update_content(self, content_id: str, data: dict[str, Any], admin_user_id: str) -> dict[str, Any] | None:
        with get_cursor(commit=True) as cursor:
            self._set_admin_context(cursor, admin_user_id)
            cursor.execute(
                """
                UPDATE contents
                SET
                    title = %s,
                    slug = %s,
                    description = %s,
                    content_type = %s,
                    release_year = %s,
                    duration_minutes = %s,
                    age_rating = %s,
                    poster_url = %s,
                    video_url = %s,
                    status = %s,
                    published_at = %s
                WHERE id = %s
                RETURNING
                    id AS content_id,
                    title,
                    slug,
                    description,
                    content_type,
                    release_year,
                    duration_minutes,
                    age_rating,
                    poster_url,
                    video_url,
                    status,
                    published_at,
                    created_at,
                    updated_at
                """,
                [
                    data["title"],
                    data["slug"],
                    data.get("description"),
                    data["content_type"],
                    data.get("release_year"),
                    data.get("duration_minutes"),
                    data.get("age_rating"),
                    data.get("poster_url"),
                    data.get("video_url"),
                    data["status"],
                    data.get("published_at"),
                    content_id,
                ],
            )
            row = cursor.fetchone()
            if not row:
                return None
            content = dict(row)
            self._replace_relationships(cursor, content_id, data)
            return self._hydrate_admin_content(content)

    def delete_content(self, content_id: str, admin_user_id: str) -> bool:
        with get_cursor(commit=True) as cursor:
            self._set_admin_context(cursor, admin_user_id)
            cursor.execute(
                """
                UPDATE contents
                SET status = 'ARCHIVED'
                WHERE id = %s
                  AND status <> 'ARCHIVED'
                """,
                [content_id],
            )
            return cursor.rowcount > 0

    def schedule_content_release(
        self,
        content_id: str,
        published_at: str,
        admin_user_id: str,
    ) -> dict[str, Any] | None:
        with get_cursor(commit=True) as cursor:
            self._set_admin_context(cursor, admin_user_id)
            cursor.execute(
                """
                UPDATE contents
                SET
                    status = 'PUBLISHED',
                    published_at = %s
                WHERE id = %s
                RETURNING
                    id AS content_id,
                    title,
                    slug,
                    description,
                    content_type,
                    release_year,
                    duration_minutes,
                    age_rating,
                    poster_url,
                    video_url,
                    status,
                    published_at,
                    created_at,
                    updated_at
                """,
                [published_at, content_id],
            )
            row = cursor.fetchone()
            return self._hydrate_admin_content(dict(row)) if row else None

    def get_cast(self, content_id: str) -> list[dict[str, Any]]:
        with get_cursor() as cursor:
            cursor.execute(
                """
                SELECT actor_id, actor_name, character_name, sort_order
                FROM vw_reparto_contenido
                WHERE content_id = %s
                ORDER BY sort_order, actor_name
                """,
                [content_id],
            )
            return [dict(row) for row in cursor.fetchall()]

    def get_seasons_with_episodes(self, content_id: str) -> list[dict[str, Any]]:
        with get_cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    s.id AS season_id,
                    s.season_number,
                    s.title AS season_title,
                    e.id AS episode_id,
                    e.episode_number,
                    e.title AS episode_title,
                    e.duration_minutes AS episode_duration_minutes
                FROM seasons s
                JOIN contents c ON c.id = s.content_id
                LEFT JOIN episodes e ON e.season_id = s.id
                WHERE s.content_id = %s
                  AND c.status = 'PUBLISHED'
                ORDER BY s.season_number, e.episode_number
                """,
                [content_id],
            )
            rows = cursor.fetchall()

        seasons_by_id: dict[str, dict[str, Any]] = {}
        for row in rows:
            season_id = str(row["season_id"])
            season = seasons_by_id.setdefault(
                season_id,
                {
                    "season_id": season_id,
                    "season_number": row["season_number"],
                    "title": row["season_title"] or "",
                    "episodes": [],
                },
            )

            if row["episode_id"] is not None:
                season["episodes"].append(
                    {
                        "episode_id": str(row["episode_id"]),
                        "episode_number": row["episode_number"],
                        "title": row["episode_title"] or "",
                        "duration_minutes": row["episode_duration_minutes"] or 0,
                    }
                )

        return list(seasons_by_id.values())

    def get_recommendation(self, content_id: str) -> dict[str, Any] | None:
        with get_cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    c.id AS content_id,
                    fn_porcentaje_recomendacion(c.id) AS recommendation_percentage,
                    COUNT(r.id)::INT AS total_ratings,
                    COUNT(r.id) FILTER (
                        WHERE normalize_rating_recommendation(
                            r.rating_type,
                            r.stars,
                            r.recommended
                        ) = TRUE
                    )::INT AS positive_ratings
                FROM contents c
                LEFT JOIN ratings r ON r.content_id = c.id
                WHERE c.id = %s
                  AND c.status = 'PUBLISHED'
                GROUP BY c.id
                """,
                [content_id],
            )
            row = cursor.fetchone()

        return dict(row) if row else None

    def list_recommendation_candidates(self) -> list[dict[str, Any]]:
        with get_cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    content_id,
                    title,
                    slug,
                    description,
                    content_type,
                    release_year,
                    duration_minutes,
                    age_rating,
                    poster_url,
                    categories,
                    genres,
                    recommendation_percentage
                FROM vw_catalogo_publicado
                ORDER BY recommendation_percentage DESC, title ASC
                """
            )
            rows = cursor.fetchall()

        return [self._catalog_row_to_item(row) for row in rows]

    def list_contents_by_ids(self, content_ids: list[str]) -> list[dict[str, Any]]:
        if not content_ids:
            return []
        with get_cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    content_id,
                    title,
                    slug,
                    description,
                    content_type,
                    release_year,
                    duration_minutes,
                    age_rating,
                    poster_url,
                    categories,
                    genres,
                    recommendation_percentage
                FROM vw_catalogo_publicado
                WHERE content_id = ANY(%s::uuid[])
                """,
                [content_ids],
            )
            rows = cursor.fetchall()

        items_by_id = {str(row["content_id"]): self._catalog_row_to_item(row) for row in rows}
        return [items_by_id[content_id] for content_id in content_ids if content_id in items_by_id]

    def list_profile_rated_content(self, profile_id: str) -> list[dict[str, Any]]:
        with get_cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    v.content_id,
                    v.title,
                    v.slug,
                    v.description,
                    v.content_type,
                    v.release_year,
                    v.duration_minutes,
                    v.age_rating,
                    v.poster_url,
                    v.categories,
                    v.genres,
                    v.recommendation_percentage,
                    r.rating_type,
                    r.stars,
                    r.recommended
                FROM ratings r
                JOIN vw_catalogo_publicado v ON v.content_id = r.content_id
                WHERE r.profile_id = %s
                ORDER BY r.updated_at DESC
                """,
                [profile_id],
            )
            rows = cursor.fetchall()

        items = []
        for row in rows:
            item = self._catalog_row_to_item(row)
            item["rating_type"] = row.get("rating_type")
            item["stars"] = row.get("stars")
            item["recommended"] = row.get("recommended")
            items.append(item)
        return items

    def _query_catalog(
        self,
        where_clauses: list[str],
        params: list[Any],
        page: int,
        page_size: int,
        order_by: str,
    ) -> dict[str, Any]:
        offset = (page - 1) * page_size
        where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

        with get_cursor() as cursor:
            cursor.execute(
                f"SELECT COUNT(*) AS total_items FROM vw_catalogo_publicado {where_sql}",
                params,
            )
            total_items = int(cursor.fetchone()["total_items"])

            cursor.execute(
                f"""
                SELECT
                    content_id,
                    title,
                    slug,
                    description,
                    content_type,
                    release_year,
                    duration_minutes,
                    age_rating,
                    poster_url,
                    categories,
                    genres,
                    recommendation_percentage
                FROM vw_catalogo_publicado
                {where_sql}
                ORDER BY {order_by}
                LIMIT %s OFFSET %s
                """,
                [*params, page_size, offset],
            )
            rows = cursor.fetchall()

        items = []
        for row in rows:
            items.append(self._catalog_row_to_item(row))

        return {
            "items": items,
            "page": page,
            "page_size": page_size,
            "total_items": total_items,
            "total_pages": ceil(total_items / page_size) if total_items else 0,
        }

    @staticmethod
    def _split_csv(value: str | None) -> list[str]:
        if not value:
            return []
        return [item.strip() for item in value.split(",") if item.strip()]

    def _catalog_row_to_item(self, row: Any) -> dict[str, Any]:
        item = dict(row)
        item["content_id"] = str(item.get("content_id") or "")
        item["categories"] = self._split_csv(item.get("categories"))
        item["genres"] = self._split_csv(item.get("genres"))
        return item

    @staticmethod
    def _set_admin_context(cursor, admin_user_id: str) -> None:
        cursor.execute("SELECT set_config('app.current_user_id', %s, true)", [admin_user_id])

    def _hydrate_admin_content(self, content: dict[str, Any]) -> dict[str, Any]:
        content_id = str(content["content_id"])
        content["categories"] = self._get_linked_names(
            content_id,
            "content_categories",
            "categories",
            "category_id",
        )
        content["genres"] = self._get_linked_names(
            content_id,
            "content_genres",
            "genres",
            "genre_id",
        )
        content["cast"] = self.get_cast_admin(content_id)
        content["seasons"] = self.get_seasons_with_episodes_admin(content_id)
        return content

    def _replace_relationships(self, cursor, content_id: str, data: dict[str, Any]) -> None:
        self._replace_named_links(cursor, content_id, "categories", "content_categories", "category_id", data.get("categories", []))
        self._replace_named_links(cursor, content_id, "genres", "content_genres", "genre_id", data.get("genres", []))
        self._replace_cast(cursor, content_id, data.get("cast", []))
        self._replace_seasons(cursor, content_id, data.get("seasons", []), data.get("content_type"))

    def _replace_named_links(
        self,
        cursor,
        content_id: str,
        entity_table: str,
        link_table: str,
        link_column: str,
        names: list[str],
    ) -> None:
        cursor.execute(f"DELETE FROM {link_table} WHERE content_id = %s", [content_id])
        for name in names:
            normalized = name.strip()
            if not normalized:
                continue
            cursor.execute(
                f"""
                INSERT INTO {entity_table} (name)
                VALUES (%s)
                ON CONFLICT (name) DO UPDATE SET is_active = TRUE, updated_at = NOW()
                RETURNING id
                """,
                [normalized],
            )
            entity_id = cursor.fetchone()["id"]
            cursor.execute(
                f"INSERT INTO {link_table} (content_id, {link_column}) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                [content_id, entity_id],
            )

    def _replace_cast(self, cursor, content_id: str, cast: list[dict[str, Any]]) -> None:
        cursor.execute("DELETE FROM content_cast WHERE content_id = %s", [content_id])
        for index, member in enumerate(cast):
            actor_name = (member.get("actor_name") or "").strip()
            if not actor_name:
                continue
            cursor.execute("SELECT id FROM actors WHERE lower(full_name) = lower(%s) LIMIT 1", [actor_name])
            row = cursor.fetchone()
            if row:
                actor_id = row["id"]
            else:
                cursor.execute("INSERT INTO actors (full_name) VALUES (%s) RETURNING id", [actor_name])
                actor_id = cursor.fetchone()["id"]
            cursor.execute(
                """
                INSERT INTO content_cast (content_id, actor_id, character_name, sort_order)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (content_id, actor_id, character_name) DO NOTHING
                """,
                [content_id, actor_id, (member.get("character_name") or "").strip() or None, member.get("sort_order") or index + 1],
            )

    def _replace_seasons(self, cursor, content_id: str, seasons: list[dict[str, Any]], content_type: str | None) -> None:
        cursor.execute("DELETE FROM seasons WHERE content_id = %s", [content_id])
        if content_type != "SERIES":
            return
        for season in seasons:
            season_number = season.get("season_number") or 0
            if season_number <= 0:
                continue
            cursor.execute(
                """
                INSERT INTO seasons (content_id, season_number, title, description, release_year)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id
                """,
                [
                    content_id,
                    season_number,
                    (season.get("title") or "").strip() or f"Temporada {season_number}",
                    (season.get("description") or "").strip() or None,
                    season.get("release_year") or None,
                ],
            )
            season_id = cursor.fetchone()["id"]
            for episode in season.get("episodes", []):
                episode_number = episode.get("episode_number") or 0
                title = (episode.get("title") or "").strip()
                if episode_number <= 0 or not title:
                    continue
                cursor.execute(
                    """
                    INSERT INTO episodes (season_id, episode_number, title, description, duration_minutes)
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    [
                        season_id,
                        episode_number,
                        title,
                        (episode.get("description") or "").strip() or None,
                        episode.get("duration_minutes") or None,
                    ],
                )

    def _get_linked_names(self, content_id: str, link_table: str, entity_table: str, link_column: str) -> list[str]:
        with get_cursor() as cursor:
            cursor.execute(
                f"""
                SELECT e.name
                FROM {link_table} l
                JOIN {entity_table} e ON e.id = l.{link_column}
                WHERE l.content_id = %s
                ORDER BY e.name
                """,
                [content_id],
            )
            return [row["name"] for row in cursor.fetchall()]

    def get_seasons_with_episodes_admin(self, content_id: str) -> list[dict[str, Any]]:
        with get_cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    s.id AS season_id,
                    s.season_number,
                    s.title AS season_title,
                    e.id AS episode_id,
                    e.episode_number,
                    e.title AS episode_title,
                    e.duration_minutes AS episode_duration_minutes
                FROM seasons s
                LEFT JOIN episodes e ON e.season_id = s.id
                WHERE s.content_id = %s
                ORDER BY s.season_number, e.episode_number
                """,
                [content_id],
            )
            rows = cursor.fetchall()

        seasons_by_id: dict[str, dict[str, Any]] = {}
        for row in rows:
            season_id = str(row["season_id"])
            season = seasons_by_id.setdefault(
                season_id,
                {
                    "season_id": season_id,
                    "season_number": row["season_number"],
                    "title": row["season_title"] or "",
                    "episodes": [],
                },
            )
            if row["episode_id"] is not None:
                season["episodes"].append(
                    {
                        "episode_id": str(row["episode_id"]),
                        "episode_number": row["episode_number"],
                        "title": row["episode_title"] or "",
                        "duration_minutes": row["episode_duration_minutes"] or 0,
                    }
                )
        return list(seasons_by_id.values())

    def get_cast_admin(self, content_id: str) -> list[dict[str, Any]]:
        with get_cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    a.id AS actor_id,
                    a.full_name AS actor_name,
                    cc.character_name,
                    cc.sort_order
                FROM content_cast cc
                JOIN actors a ON a.id = cc.actor_id
                WHERE cc.content_id = %s
                ORDER BY cc.sort_order, a.full_name
                """,
                [content_id],
            )
            return [dict(row) for row in cursor.fetchall()]
