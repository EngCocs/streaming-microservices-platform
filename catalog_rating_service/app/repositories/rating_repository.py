from typing import Any

from app.repositories.connection import get_cursor


class RatingRepository:
    def rate_content(
        self,
        content_id: str,
        profile_id: str,
        rating_type: str,
        stars: int | None,
        recommended: bool | None,
    ) -> dict[str, Any]:
        with get_cursor(commit=True) as cursor:
            cursor.execute(
                "CALL sp_registrar_o_actualizar_calificacion(%s, %s, %s, %s, %s)",
                [content_id, profile_id, rating_type, stars, recommended],
            )
            cursor.execute(
                """
                SELECT id AS rating_id
                FROM ratings
                WHERE content_id = %s
                  AND profile_id = %s
                """,
                [content_id, profile_id],
            )
            row = cursor.fetchone()

        return {"rating_id": str(row["rating_id"])}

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
