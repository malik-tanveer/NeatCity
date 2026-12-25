from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file='.env', env_file_encoding='utf-8', extra='ignore')

    app_env: str = 'development'
    app_name: str = 'NeatCity API'
    api_prefix: str = '/api/v1'
    frontend_origins: str = 'http://localhost:5173'
    frontend_app_url: str = 'http://localhost:5173'
    invitation_expiry_days: int = 7
    firebase_project_id: str = ''
    firebase_storage_bucket: str = ''
    google_application_credentials: str = ''
    firebase_service_account_json_base64: str = ''
    bootstrap_admin_uid: str = ''
    # Vercel Functions default to a 4.5 MB request body limit. Leave room for
    # multipart headers and form fields when accepting an uploaded image.
    max_upload_bytes: int = 4 * 1024 * 1024
    ai_model_base_url: str = ''
    ai_model_api_key: str = ''

    @property
    def cors_origins(self) -> list[str]:
        return [item.strip() for item in self.frontend_origins.split(',') if item.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
