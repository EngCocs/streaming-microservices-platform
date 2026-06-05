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
            item = dict(row)
            item["categories"] = self._split_csv(item.get("categories"))
            item["genres"] = self._split_csv(item.get("genres"))
            items.append(item)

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
