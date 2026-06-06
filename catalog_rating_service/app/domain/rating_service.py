from uuid import UUID

from app.repositories.catalog_repository import CatalogRepository
from app.repositories.rating_repository import RatingRepository
from app.utils.errors import NotFoundError, UnauthenticatedError, ValidationError


class RatingService:
    def __init__(
        self,
        rating_repository: RatingRepository | None = None,
        catalog_repository: CatalogRepository | None = None,
    ):
        self.rating_repository = rating_repository or RatingRepository()
        self.catalog_repository = catalog_repository or CatalogRepository()

    def rate_content(
        self,
        content_id: str,
        profile_id: str,
        rating_type: str,
        stars: int | None,
        recommended: bool | None,
    ) -> dict:
        self._validate_uuid(content_id, "content_id")
        self._validate_profile_id(profile_id)

        if self.catalog_repository.get_content_detail(content_id) is None:
            raise NotFoundError("Published content was not found.")

        if rating_type == "STARS":
            if recommended is not None:
                raise ValidationError("recommended must not be sent for STARS ratings.")
            self._validate_stars(stars)
            normalized_stars = stars
            normalized_recommended = None
        elif rating_type == "THUMB":
            if recommended is None:
                raise ValidationError("recommended is required for THUMB ratings.")
            normalized_stars = None
            normalized_recommended = recommended
        else:
            raise ValidationError("rating_type must be STARS or THUMB.")

        rating = self.rating_repository.rate_content(
            content_id=content_id,
            profile_id=profile_id,
            rating_type=rating_type,
            stars=normalized_stars,
            recommended=normalized_recommended,
        )
        recommendation = self.rating_repository.get_recommendation(content_id)

        return {
            "success": True,
            "message": "Rating registered or updated successfully.",
            "rating_id": rating["rating_id"],
            "recommendation": recommendation,
        }

    def get_recommendation(self, content_id: str) -> dict:
        self._validate_uuid(content_id, "content_id")
        recommendation = self.rating_repository.get_recommendation(content_id)
        if recommendation is None:
            raise NotFoundError("Published content was not found.")
        return recommendation

    @staticmethod
    def _validate_profile_id(profile_id: str) -> None:
        if not profile_id:
            raise UnauthenticatedError("profile_id is required.")
        try:
            UUID(profile_id)
        except ValueError as exc:
            raise ValidationError("profile_id must be a valid UUID.") from exc

    @staticmethod
    def _validate_uuid(value: str, field_name: str) -> None:
        if not value:
            raise ValidationError(f"{field_name} is required.")
        try:
            UUID(value)
        except ValueError as exc:
            raise ValidationError(f"{field_name} must be a valid UUID.") from exc

    @staticmethod
    def _validate_stars(stars: int | None) -> None:
        if stars is None or stars < 1 or stars > 5:
            raise ValidationError("stars must be between 1 and 5.")
