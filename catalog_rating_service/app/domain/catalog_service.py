from uuid import UUID
import re
import unicodedata
from datetime import datetime

from app.repositories.catalog_repository import CatalogRepository
from app.utils.errors import NotFoundError, ValidationError


DEFAULT_PAGE = 1
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100
CONTENT_TYPES = {"MOVIE", "SERIES"}
CONTENT_STATUSES = {"DRAFT", "PUBLISHED", "UNAVAILABLE", "ARCHIVED"}
AGE_RATINGS = {"ALL", "PG13", "R"}
AGE_RATING_ALIASES = {
    "ALL": "ALL",
    "G": "ALL",
    "PG": "ALL",
    "ATP": "ALL",
    "TODO PUBLICO": "ALL",
    "APTA PARA TODO PUBLICO": "ALL",
    "PG13": "PG13",
    "PG-13": "PG13",
    "PG 13": "PG13",
    "13": "PG13",
    "+13": "PG13",
    "R": "R",
    "18": "R",
    "+18": "R",
}


class CatalogService:
    def __init__(self, catalog_repository: CatalogRepository | None = None):
        self.catalog_repository = catalog_repository or CatalogRepository()

    def list_catalog(self, page: int, page_size: int, sort_order: str) -> dict:
        page, page_size = self._validate_pagination(page, page_size)
        return self.catalog_repository.list_catalog(page, page_size, sort_order)

    def search_content(
        self,
        query: str | None,
        category: str | None,
        genre: str | None,
        content_type: str | None,
        page: int,
        page_size: int,
        sort_order: str,
    ) -> dict:
        page, page_size = self._validate_pagination(page, page_size)
        return self.catalog_repository.search_content(
            query=query,
            category=category,
            genre=genre,
            content_type=content_type,
            page=page,
            page_size=page_size,
            sort_order=sort_order,
        )

    def get_content_detail(self, content_id: str) -> dict:
        self._validate_uuid(content_id, "content_id")
        detail = self.catalog_repository.get_content_detail(content_id)
        if detail is None:
            raise NotFoundError("Published content was not found.")
        return detail

    def get_recommendation(self, content_id: str) -> dict:
        self._validate_uuid(content_id, "content_id")
        recommendation = self.catalog_repository.get_recommendation(content_id)
        if recommendation is None:
            raise NotFoundError("Published content was not found.")
        return recommendation

    def list_admin_content(
        self,
        page: int,
        page_size: int,
        status: str | None,
        content_type: str | None,
        query: str | None,
    ) -> dict:
        page, page_size = self._validate_pagination(page, page_size)
        normalized_status = self._validate_optional_status(status)
        normalized_content_type = self._validate_optional_content_type(content_type)
        return self.catalog_repository.list_admin_content(
            page=page,
            page_size=page_size,
            status=normalized_status,
            content_type=normalized_content_type,
            query=query.strip() if query else None,
        )

    def get_admin_content(self, content_id: str) -> dict:
        self._validate_uuid(content_id, "content_id")
        content = self.catalog_repository.get_admin_content(content_id)
        if content is None:
            raise NotFoundError("Content was not found.")
        return content

    def create_content(self, data: dict, admin_user_id: str) -> dict:
        normalized = self._validate_content_payload(data)
        self._validate_admin_user(admin_user_id)
        self._ensure_slug_available(normalized["slug"])
        return self.catalog_repository.create_content(normalized, admin_user_id)

    def update_content(self, content_id: str, data: dict, admin_user_id: str) -> dict:
        self._validate_uuid(content_id, "content_id")
        self._validate_admin_user(admin_user_id)
        if self.catalog_repository.get_admin_content(content_id) is None:
            raise NotFoundError("Content was not found.")
        normalized = self._validate_content_payload(data)
        self._ensure_slug_available(normalized["slug"], exclude_content_id=content_id)
        content = self.catalog_repository.update_content(content_id, normalized, admin_user_id)
        if content is None:
            raise NotFoundError("Content was not found.")
        return content

    def delete_content(self, content_id: str, admin_user_id: str) -> dict:
        self._validate_uuid(content_id, "content_id")
        self._validate_admin_user(admin_user_id)
        if self.catalog_repository.get_admin_content(content_id) is None:
            raise NotFoundError("Content was not found.")
        deleted = self.catalog_repository.delete_content(content_id, admin_user_id)
        return {
            "success": deleted,
            "message": "Content archived successfully." if deleted else "Content was already archived.",
        }

    def schedule_content_release(self, content_id: str, published_at: str, admin_user_id: str) -> dict:
        self._validate_uuid(content_id, "content_id")
        self._validate_admin_user(admin_user_id)
        if not published_at:
            raise ValidationError("published_at is required.")
        self._validate_iso_datetime(published_at, "published_at")
        content = self.catalog_repository.schedule_content_release(content_id, published_at, admin_user_id)
        if content is None:
            raise NotFoundError("Content was not found.")
        return content

    @staticmethod
    def _validate_pagination(page: int, page_size: int) -> tuple[int, int]:
        normalized_page = page or DEFAULT_PAGE
        normalized_page_size = page_size or DEFAULT_PAGE_SIZE

        if normalized_page < 1:
            raise ValidationError("page must be greater than or equal to 1.")
        if normalized_page_size < 1 or normalized_page_size > MAX_PAGE_SIZE:
            raise ValidationError(f"page_size must be between 1 and {MAX_PAGE_SIZE}.")

        return normalized_page, normalized_page_size

    @staticmethod
    def _validate_uuid(value: str, field_name: str) -> None:
        if not value:
            raise ValidationError(f"{field_name} is required.")
        try:
            UUID(value)
        except ValueError as exc:
            raise ValidationError(f"{field_name} must be a valid UUID.") from exc

    def _validate_content_payload(self, data: dict) -> dict:
        title = (data.get("title") or "").strip()
        if not title:
            raise ValidationError("title is required.")

        content_type = self._validate_required_content_type(data.get("content_type"))
        status = self._validate_required_status(data.get("status") or "DRAFT")
        slug = (data.get("slug") or self._slugify(title)).strip()
        if not slug:
            raise ValidationError("slug is required.")

        release_year = self._optional_positive_int(data.get("release_year"), "release_year")
        if release_year is not None and release_year < 1888:
            raise ValidationError("release_year must be greater than or equal to 1888.")

        duration_minutes = self._optional_positive_int(data.get("duration_minutes"), "duration_minutes")
        published_at = (data.get("published_at") or "").strip() or None
        if published_at:
            self._validate_iso_datetime(published_at, "published_at")

        return {
            "title": title,
            "slug": slug,
            "description": (data.get("description") or "").strip() or None,
            "content_type": content_type,
            "release_year": release_year,
            "duration_minutes": duration_minutes,
            "age_rating": self._validate_age_rating(data.get("age_rating")),
            "poster_url": (data.get("poster_url") or "").strip() or None,
            "video_url": (data.get("video_url") or "").strip() or None,
            "status": status,
            "published_at": published_at,
            "categories": self._normalize_string_list(data.get("categories", [])),
            "genres": self._normalize_string_list(data.get("genres", [])),
            "cast": self._normalize_cast(data.get("cast", [])),
            "seasons": self._normalize_seasons(data.get("seasons", []), content_type),
        }

    def _ensure_slug_available(self, slug: str, exclude_content_id: str | None = None) -> None:
        if self.catalog_repository.slug_exists(slug, exclude_content_id=exclude_content_id):
            raise ValidationError("slug already exists.")

    @staticmethod
    def _validate_admin_user(admin_user_id: str) -> None:
        if not admin_user_id or not admin_user_id.strip():
            raise ValidationError("admin_user_id is required.")

    @staticmethod
    def _validate_optional_content_type(value: str | None) -> str | None:
        if not value:
            return None
        normalized = value.strip().upper()
        if normalized not in CONTENT_TYPES:
            raise ValidationError("content_type must be MOVIE or SERIES.")
        return normalized

    @staticmethod
    def _validate_required_content_type(value: str | None) -> str:
        normalized = CatalogService._validate_optional_content_type(value)
        if normalized is None:
            raise ValidationError("content_type is required.")
        return normalized

    @staticmethod
    def _validate_optional_status(value: str | None) -> str | None:
        if not value:
            return None
        normalized = value.strip().upper()
        if normalized not in CONTENT_STATUSES:
            raise ValidationError("status must be DRAFT, PUBLISHED, UNAVAILABLE or ARCHIVED.")
        return normalized

    @staticmethod
    def _validate_required_status(value: str | None) -> str:
        normalized = CatalogService._validate_optional_status(value)
        if normalized is None:
            raise ValidationError("status is required.")
        return normalized

    @staticmethod
    def _validate_age_rating(value: str | None) -> str:
        if not value or not str(value).strip():
            return "ALL"
        raw = str(value).strip().upper()
        normalized_key = unicodedata.normalize("NFKD", raw).encode("ascii", "ignore").decode("ascii")
        normalized_key = re.sub(r"\s+", " ", normalized_key).strip()
        normalized = AGE_RATING_ALIASES.get(normalized_key)
        if normalized not in AGE_RATINGS:
            raise ValidationError("age_rating must be ALL, PG13 or R.")
        return normalized

    @staticmethod
    def _optional_positive_int(value: int | str | None, field_name: str) -> int | None:
        if value in (None, ""):
            return None
        try:
            normalized = int(value)
        except (TypeError, ValueError) as exc:
            raise ValidationError(f"{field_name} must be an integer.") from exc
        if normalized <= 0:
            raise ValidationError(f"{field_name} must be greater than 0.")
        return normalized

    @staticmethod
    def _validate_iso_datetime(value: str, field_name: str) -> None:
        try:
            datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError as exc:
            raise ValidationError(f"{field_name} must be an ISO datetime.") from exc

    @staticmethod
    def _slugify(value: str) -> str:
        normalized = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
        normalized = re.sub(r"[^a-zA-Z0-9]+", "-", normalized.lower()).strip("-")
        return normalized[:220]

    @staticmethod
    def _normalize_string_list(values: list | None) -> list[str]:
        if not values:
            return []
        normalized: list[str] = []
        for value in values:
            text = str(value or "").strip()
            if text and text.lower() not in {item.lower() for item in normalized}:
                normalized.append(text)
        return normalized

    @staticmethod
    def _normalize_cast(values: list | None) -> list[dict]:
        if not values:
            return []
        normalized: list[dict] = []
        for index, value in enumerate(values):
            actor_name = str(value.get("actor_name") or value.get("actorName") or "").strip()
            if not actor_name:
                continue
            normalized.append(
                {
                    "actor_name": actor_name,
                    "character_name": str(value.get("character_name") or value.get("characterName") or "").strip(),
                    "sort_order": int(value.get("sort_order") or value.get("sortOrder") or index + 1),
                }
            )
        return normalized

    def _normalize_seasons(self, values: list | None, content_type: str) -> list[dict]:
        if content_type != "SERIES" or not values:
            return []
        normalized: list[dict] = []
        for season_index, value in enumerate(values):
            season_number = self._optional_positive_int(
                value.get("season_number") or value.get("seasonNumber") or season_index + 1,
                "season_number",
            )
            if season_number is None:
                continue
            episodes: list[dict] = []
            for episode_index, episode in enumerate(value.get("episodes") or []):
                title = str(episode.get("title") or "").strip()
                if not title:
                    continue
                episode_number = self._optional_positive_int(
                    episode.get("episode_number") or episode.get("episodeNumber") or episode_index + 1,
                    "episode_number",
                )
                duration_minutes = self._optional_positive_int(
                    episode.get("duration_minutes") or episode.get("durationMinutes"),
                    "episode_duration_minutes",
                )
                episodes.append(
                    {
                        "episode_number": episode_number,
                        "title": title,
                        "description": str(episode.get("description") or "").strip(),
                        "duration_minutes": duration_minutes,
                    }
                )
            normalized.append(
                {
                    "season_number": season_number,
                    "title": str(value.get("title") or "").strip(),
                    "description": str(value.get("description") or "").strip(),
                    "release_year": self._optional_positive_int(value.get("release_year") or value.get("releaseYear"), "season_release_year"),
                    "episodes": episodes,
                }
            )
        return normalized
