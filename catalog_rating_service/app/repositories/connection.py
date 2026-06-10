from contextlib import contextmanager

import psycopg2
from psycopg2.extras import RealDictCursor

from app.config import get_settings


def get_connection():
    """Create a PostgreSQL connection using psycopg2-binary."""
    settings = get_settings()
    return psycopg2.connect(
        host=settings.db_host,
        port=settings.db_port,
        dbname=settings.db_name,
        user=settings.db_user,
        password=settings.db_password,
        cursor_factory=RealDictCursor,
    )


@contextmanager
def get_cursor(commit: bool = False):
    connection = get_connection()
    try:
        with connection.cursor() as cursor:
            yield cursor
        if commit:
            connection.commit()
    except Exception:
        if commit:
            connection.rollback()
        raise
    finally:
        connection.close()
