from collections import defaultdict
from uuid import UUID

from app.repositories.catalog_repository import CatalogRepository
from app.utils.errors import ValidationError


DEFAULT_LIMIT = 10
MAX_LIMIT = 50


class RecommendationService:
    def __init__(self, catalog_repository: CatalogRepository | None = None):
        self.catalog_repository = catalog_repository or CatalogRepository()

    def get_personalized_recommendations(
        self,
        profile_id: str,
        recent_content_ids: list[str] | None,
        limit: int | None,
    ) -> dict:
        profile_id = self._validate_profile_id(profile_id)
        normalized_limit = self._validate_limit(limit)
        recent_ids = self._validate_recent_content_ids(recent_content_ids or [])

        recent_items = self.catalog_repository.list_contents_by_ids(recent_ids)
        rated_items = self.catalog_repository.list_profile_rated_content(profile_id)
        candidates = self.catalog_repository.list_recommendation_candidates()

        if not candidates:
            return {"items": []}

        interacted_ids = {item["content_id"] for item in recent_items + rated_items}
        genre_weights: dict[str, float] = defaultdict(float)
        category_weights: dict[str, float] = defaultdict(float)

        if not interacted_ids:
            return {"items": []}

        for index, item in enumerate(recent_items):
            weight = max(3.0 - (index * 0.35), 1.0)
            self._accumulate_preferences(item, weight, genre_weights, category_weights)

        for item in rated_items:
            weight = self._rating_weight(item)
            self._accumulate_preferences(item, weight, genre_weights, category_weights)

        scored_items = [
            (
                self._score_candidate(item, genre_weights, category_weights),
                self._preference_score(item, genre_weights, category_weights),
                item,
            )
            for item in candidates
        ]
        scored_items.sort(
            key=lambda item_score: (
                item_score[0],
                float(item_score[2].get("recommendation_percentage") or 0),
                str(item_score[2].get("title") or ""),
            ),
            reverse=True,
        )

        unseen = [
            item
            for score, preference_score, item in scored_items
            if score > 0 and preference_score > 0 and item["content_id"] not in interacted_ids
        ]
        return {"items": unseen[:normalized_limit]}

    @staticmethod
    def _accumulate_preferences(
        item: dict,
        weight: float,
        genre_weights: dict[str, float],
        category_weights: dict[str, float],
    ) -> None:
        if weight == 0:
            return
        for genre in item.get("genres") or []:
            genre_weights[genre.strip().lower()] += weight
        for category in item.get("categories") or []:
            category_weights[category.strip().lower()] += weight

    @staticmethod
    def _rating_weight(item: dict) -> float:
        rating_type = item.get("rating_type")
        if rating_type == "STARS":
            stars = int(item.get("stars") or 0)
            return ((stars - 3) / 2) * 2.5
        if rating_type == "THUMB":
            return 2.5 if item.get("recommended") else -2.0
        return 0

    @staticmethod
    def _score_candidate(
        item: dict,
        genre_weights: dict[str, float],
        category_weights: dict[str, float],
    ) -> float:
        preference_score = RecommendationService._preference_score(item, genre_weights, category_weights)
        global_score = float(item.get("recommendation_percentage") or 0) / 100
        return preference_score + global_score

    @staticmethod
    def _preference_score(
        item: dict,
        genre_weights: dict[str, float],
        category_weights: dict[str, float],
    ) -> float:
        genre_score = sum(genre_weights.get(genre.strip().lower(), 0) for genre in item.get("genres") or [])
        category_score = sum(category_weights.get(category.strip().lower(), 0) for category in item.get("categories") or [])
        return (genre_score * 0.45) + (category_score * 0.25)

    @staticmethod
    def _validate_profile_id(profile_id: str) -> str:
        normalized = str(profile_id or "").strip()
        if not normalized:
            raise ValidationError("profile_id is required.")
        return normalized

    @staticmethod
    def _validate_limit(limit: int | None) -> int:
        normalized = limit or DEFAULT_LIMIT
        if normalized < 1 or normalized > MAX_LIMIT:
            raise ValidationError(f"limit must be between 1 and {MAX_LIMIT}.")
        return normalized

    @staticmethod
    def _validate_recent_content_ids(content_ids: list[str]) -> list[str]:
        normalized: list[str] = []
        for content_id in content_ids:
            value = str(content_id or "").strip()
            if not value or value in normalized:
                continue
            try:
                UUID(value)
            except ValueError as exc:
                raise ValidationError("recent_content_ids must contain valid UUID values.") from exc
            normalized.append(value)
        return normalized
