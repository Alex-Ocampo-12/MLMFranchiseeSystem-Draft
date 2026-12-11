
import psycopg

from psycopg.rows import dict_row

from app.config import get_settings


def get_postgres_connection():

    settings = get_settings()

    return psycopg.connect(
        host=settings.POSTGRES_HOST,
        port=settings.POSTGRES_PORT,
        dbname=settings.POSTGRES_DB,
        user=settings.POSTGRES_USER,
        password=settings.POSTGRES_PASSWORD.get_secret_value(),
        sslmode="require",
        connect_timeout=10,
        row_factory=dict_row,
    )
