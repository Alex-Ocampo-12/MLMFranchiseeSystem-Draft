
from supabase import Client, ClientOptions, create_client

from app.config import get_settings


def get_supabase_client() -> Client:

    settings = get_settings()

    return create_client(
        settings.SUPABASE_URL,
        settings.SUPABASE_PUBLISHABLE_KEY,
        options=ClientOptions(
            auto_refresh_token=False,
            persist_session=False,
        ),
    )


def get_supabase_admin() -> Client:

    settings = get_settings()

    return create_client(
        settings.SUPABASE_URL,
        settings.SUPABASE_SECRET_KEY.get_secret_value(),
        options=ClientOptions(
            auto_refresh_token=False,
            persist_session=False,
        ),
    )
