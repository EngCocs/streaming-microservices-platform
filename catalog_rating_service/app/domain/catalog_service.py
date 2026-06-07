from uuid import UUID

from app.repositories.catalog_repository import CatalogRepository
from app.utils.errors import NotFoundError, ValidationError


DEFAULT_PAGE = 1
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100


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
