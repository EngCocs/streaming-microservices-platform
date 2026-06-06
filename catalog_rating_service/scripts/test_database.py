import os
from pathlib import Path
from pprint import pprint

import psycopg2
from dotenv import load_dotenv
from psycopg2.extras import RealDictCursor


ROOT_DIR = Path(__file__).resolve().parents[1]
TEST_CONTENT_ID = "44444444-4444-4444-4444-444444444401"
TEST_PROFILE_ID = "99999999-9999-9999-9999-999999999999"


def load_environment() -> None:
    load_dotenv(ROOT_DIR / ".env.local", override=False)
    load_dotenv(ROOT_DIR / ".env", override=False)


def connect():
    return psycopg2.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "5434")),
        dbname=os.getenv("DB_NAME", "catalog_rating_db"),
        user=os.getenv("DB_USER", "postgres"),
        password=os.getenv("DB_PASSWORD", "postgres"),
        cursor_factory=RealDictCursor,
    )


def print_section(title: str) -> None:
    print(f"\n== {title} ==")


def main() -> None:
    load_environment()

    with connect() as connection:
        with connection.cursor() as cursor:
            print_section("Connection")
            cursor.execute("SELECT current_database() AS database, current_user AS user")
            pprint(dict(cursor.fetchone()))

            print_section("vw_catalogo_publicado")
            cursor.execute(
                """
                SELECT content_id, title, content_type, recommendation_percentage
                FROM vw_catalogo_publicado
                ORDER BY title
                LIMIT 10
                """
            )
            catalog_rows = [dict(row) for row in cursor.fetchall()]
            pprint(catalog_rows)

            if not catalog_rows:
                raise RuntimeError("vw_catalogo_publicado returned no rows. Run db/seed.sql first.")

            content_id = str(catalog_rows[0]["content_id"])

            print_section("vw_detalle_contenido")
            cursor.execute(
                """
                SELECT content_id, title, content_type, categories, genres, recommendation_percentage
                FROM vw_detalle_contenido
                WHERE content_id = %s
                """,
                [content_id],
            )
            pprint(dict(cursor.fetchone()))

            print_section("vw_reparto_contenido")
            cursor.execute(
                """
                SELECT actor_name, character_name, sort_order
                FROM vw_reparto_contenido
                WHERE content_id = %s
                ORDER BY sort_order, actor_name
                """,
                [content_id],
            )
            pprint([dict(row) for row in cursor.fetchall()])

            print_section("fn_porcentaje_recomendacion")
            cursor.execute(
                "SELECT fn_porcentaje_recomendacion(%s) AS recommendation_percentage",
                [content_id],
            )
            pprint(dict(cursor.fetchone()))

            print_section("sp_registrar_o_actualizar_calificacion")
            cursor.execute(
                "CALL sp_registrar_o_actualizar_calificacion(%s, %s, %s, %s, %s)",
                [TEST_CONTENT_ID, TEST_PROFILE_ID, "THUMB", None, True],
            )
            cursor.execute(
                """
                SELECT id, content_id, profile_id, rating_type, stars, recommended
                FROM ratings
                WHERE content_id = %s
                  AND profile_id = %s
                """,
                [TEST_CONTENT_ID, TEST_PROFILE_ID],
            )
            pprint(dict(cursor.fetchone()))

            print_section("Updated recommendation")
            cursor.execute(
                """
                SELECT
                    fn_porcentaje_recomendacion(%s) AS recommendation_percentage,
                    COUNT(*)::INT AS total_ratings
                FROM ratings
                WHERE content_id = %s
                """,
                [TEST_CONTENT_ID, TEST_CONTENT_ID],
            )
            pprint(dict(cursor.fetchone()))

        connection.commit()

    print("\nDatabase smoke test completed successfully.")


if __name__ == "__main__":
    main()
