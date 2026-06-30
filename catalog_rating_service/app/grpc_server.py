import sys
from concurrent import futures
from pathlib import Path

import grpc

from app.config import get_settings
from app.domain.catalog_service import CatalogService
from app.domain.rating_service import RatingService
from app.domain.recommendation_service import RecommendationService
from app.utils.errors import NotFoundError, ServiceError, UnauthenticatedError, ValidationError


GENERATED_DIR = Path(__file__).resolve().parent / "generated"
if str(GENERATED_DIR) not in sys.path:
    sys.path.insert(0, str(GENERATED_DIR))

try:
    from app.generated import catalog_rating_pb2 as pb2
    from app.generated import catalog_rating_pb2_grpc as pb2_grpc
except ImportError as exc:
    raise RuntimeError(
        "Generated gRPC stubs are missing. Run: "
        "python -m grpc_tools.protoc -I proto "
        "--python_out=app/generated --grpc_python_out=app/generated "
        "proto/catalog_rating.proto"
    ) from exc


SORT_ORDER_BY_VALUE = {
    pb2.SORT_ORDER_TITLE_ASC: "TITLE_ASC",
    pb2.SORT_ORDER_TITLE_DESC: "TITLE_DESC",
    pb2.SORT_ORDER_RELEASE_YEAR_DESC: "RELEASE_YEAR_DESC",
    pb2.SORT_ORDER_RECOMMENDATION_DESC: "RECOMMENDATION_DESC",
}

CONTENT_TYPE_BY_VALUE = {
    pb2.CONTENT_TYPE_MOVIE: "MOVIE",
    pb2.CONTENT_TYPE_SERIES: "SERIES",
}

CONTENT_STATUS_BY_VALUE = {
    pb2.CONTENT_STATUS_DRAFT: "DRAFT",
    pb2.CONTENT_STATUS_PUBLISHED: "PUBLISHED",
    pb2.CONTENT_STATUS_UNAVAILABLE: "UNAVAILABLE",
    pb2.CONTENT_STATUS_ARCHIVED: "ARCHIVED",
}

PB_CONTENT_TYPE_BY_DB = {
    "MOVIE": pb2.CONTENT_TYPE_MOVIE,
    "SERIES": pb2.CONTENT_TYPE_SERIES,
}

PB_CONTENT_STATUS_BY_DB = {
    "DRAFT": pb2.CONTENT_STATUS_DRAFT,
    "PUBLISHED": pb2.CONTENT_STATUS_PUBLISHED,
    "UNAVAILABLE": pb2.CONTENT_STATUS_UNAVAILABLE,
    "ARCHIVED": pb2.CONTENT_STATUS_ARCHIVED,
}

RATING_TYPE_BY_VALUE = {
    pb2.RATING_TYPE_STARS: "STARS",
    pb2.RATING_TYPE_THUMB: "THUMB",
}


class CatalogRatingServicer(pb2_grpc.CatalogRatingServiceServicer):
    def __init__(
        self,
        catalog_service: CatalogService | None = None,
        rating_service: RatingService | None = None,
        recommendation_service: RecommendationService | None = None,
    ):
        self.catalog_service = catalog_service or CatalogService()
        self.rating_service = rating_service or RatingService()
        self.recommendation_service = recommendation_service or RecommendationService()

    def ListCatalog(self, request, context):
        try:
            result = self.catalog_service.list_catalog(
                page=request.pagination.page,
                page_size=request.pagination.page_size,
                sort_order=_sort_order_from_request(request.sort_order),
            )
            return _catalog_response(result)
        except Exception as exc:
            _abort(context, exc)

    def SearchContent(self, request, context):
        try:
            result = self.catalog_service.search_content(
                query=request.query.strip() or None,
                category=request.category.strip() or None,
                genre=request.genre.strip() or None,
                content_type=_content_type_from_request(request.content_type),
                page=request.pagination.page,
                page_size=request.pagination.page_size,
                sort_order=_sort_order_from_request(request.sort_order),
            )
            return _catalog_response(result)
        except Exception as exc:
            _abort(context, exc)

    def GetContentDetail(self, request, context):
        try:
            detail = self.catalog_service.get_content_detail(request.content_id)
            return _content_detail_response(detail)
        except Exception as exc:
            _abort(context, exc)

    def RateContent(self, request, context):
        try:
            result = self.rating_service.rate_content(
                content_id=request.content_id,
                profile_id=request.profile_id,
                rating_type=_rating_type_from_request(request.rating_type),
                stars=request.stars,
                recommended=_optional_bool_from_request(request, "recommended"),
            )
            return pb2.RateContentResponse(
                success=result["success"],
                message=result["message"],
                rating_id=result["rating_id"],
                recommendation=_recommendation_response(result["recommendation"]),
            )
        except Exception as exc:
            _abort(context, exc)

    def GetRecommendation(self, request, context):
        try:
            recommendation = self.rating_service.get_recommendation(request.content_id)
            return _recommendation_response(recommendation)
        except Exception as exc:
            _abort(context, exc)

    def GetPersonalizedRecommendations(self, request, context):
        try:
            result = self.recommendation_service.get_personalized_recommendations(
                profile_id=request.profile_id,
                recent_content_ids=list(request.recent_content_ids),
                limit=request.limit,
            )
            return pb2.PersonalizedRecommendationsResponse(
                items=[_catalog_item(item) for item in result["items"]]
            )
        except Exception as exc:
            _abort(context, exc)

    def ListAdminContent(self, request, context):
        try:
            result = self.catalog_service.list_admin_content(
                page=request.pagination.page,
                page_size=request.pagination.page_size,
                status=_content_status_from_request(request.status),
                content_type=_content_type_from_request(request.content_type),
                query=request.query.strip() or None,
            )
            return _admin_content_list_response(result)
        except Exception as exc:
            _abort(context, exc)

    def GetAdminContent(self, request, context):
        try:
            content = self.catalog_service.get_admin_content(request.content_id)
            return pb2.AdminContentResponse(content=_admin_content_item(content))
        except Exception as exc:
            _abort(context, exc)

    def CreateContent(self, request, context):
        try:
            content = self.catalog_service.create_content(
                data=_content_payload_from_request(request),
                admin_user_id=request.admin_user_id,
            )
            return pb2.AdminContentResponse(content=_admin_content_item(content))
        except Exception as exc:
            _abort(context, exc)

    def UpdateContent(self, request, context):
        try:
            content = self.catalog_service.update_content(
                content_id=request.content_id,
                data=_content_payload_from_request(request),
                admin_user_id=request.admin_user_id,
            )
            return pb2.AdminContentResponse(content=_admin_content_item(content))
        except Exception as exc:
            _abort(context, exc)

    def DeleteContent(self, request, context):
        try:
            result = self.catalog_service.delete_content(
                content_id=request.content_id,
                admin_user_id=request.admin_user_id,
            )
            return pb2.DeleteContentResponse(success=result["success"], message=result["message"])
        except Exception as exc:
            _abort(context, exc)

    def ScheduleContentRelease(self, request, context):
        try:
            content = self.catalog_service.schedule_content_release(
                content_id=request.content_id,
                published_at=request.published_at,
                admin_user_id=request.admin_user_id,
            )
            return pb2.AdminContentResponse(content=_admin_content_item(content))
        except Exception as exc:
            _abort(context, exc)


def create_server() -> grpc.Server:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=10))
    pb2_grpc.add_CatalogRatingServiceServicer_to_server(CatalogRatingServicer(), server)
    return server


def serve() -> None:
    settings = get_settings()
    address = f"{settings.grpc_host}:{settings.grpc_port}"
    server = create_server()
    server.add_insecure_port(address)
    server.start()
    print(f"catalog-rating-service listening on {address}", flush=True)
    server.wait_for_termination()


def _sort_order_from_request(value: int) -> str:
    return SORT_ORDER_BY_VALUE.get(value, "TITLE_ASC")


def _content_type_from_request(value: int) -> str | None:
    return CONTENT_TYPE_BY_VALUE.get(value)


def _content_status_from_request(value: int) -> str | None:
    return CONTENT_STATUS_BY_VALUE.get(value)


def _rating_type_from_request(value: int) -> str:
    return RATING_TYPE_BY_VALUE.get(value, "UNSPECIFIED")


def _optional_bool_from_request(request, field_name: str) -> bool | None:
    try:
        return getattr(request, field_name) if request.HasField(field_name) else None
    except ValueError as exc:
        raise ValidationError(
            f"{field_name} presence is not available. Regenerate stubs from the optional proto field."
        ) from exc
    except AttributeError as exc:
        raise ValidationError(
            f"{field_name} presence is not available in this protobuf runtime."
        ) from exc


def _catalog_response(result: dict) -> pb2.CatalogResponse:
    return pb2.CatalogResponse(
        items=[_catalog_item(item) for item in result["items"]],
        page=result["page"],
        page_size=result["page_size"],
        total_items=result["total_items"],
        total_pages=result["total_pages"],
    )


def _catalog_item(item: dict) -> pb2.CatalogItem:
    return pb2.CatalogItem(
        content_id=str(item.get("content_id") or ""),
        title=item.get("title") or "",
        slug=item.get("slug") or "",
        description=item.get("description") or "",
        content_type=PB_CONTENT_TYPE_BY_DB.get(item.get("content_type"), pb2.CONTENT_TYPE_UNSPECIFIED),
        release_year=item.get("release_year") or 0,
        duration_minutes=item.get("duration_minutes") or 0,
        age_rating=item.get("age_rating") or "",
        poster_url=item.get("poster_url") or "",
        categories=item.get("categories") or [],
        genres=item.get("genres") or [],
        recommendation_percentage=float(item.get("recommendation_percentage") or 0),
    )


def _admin_content_list_response(result: dict) -> pb2.AdminContentListResponse:
    return pb2.AdminContentListResponse(
        items=[_admin_content_item(item) for item in result["items"]],
        page=result["page"],
        page_size=result["page_size"],
        total_items=result["total_items"],
        total_pages=result["total_pages"],
    )


def _admin_content_item(item: dict) -> pb2.AdminContentItem:
    return pb2.AdminContentItem(
        content_id=str(item.get("content_id") or ""),
        title=item.get("title") or "",
        slug=item.get("slug") or "",
        description=item.get("description") or "",
        content_type=PB_CONTENT_TYPE_BY_DB.get(item.get("content_type"), pb2.CONTENT_TYPE_UNSPECIFIED),
        release_year=item.get("release_year") or 0,
        duration_minutes=item.get("duration_minutes") or 0,
        age_rating=item.get("age_rating") or "",
        poster_url=item.get("poster_url") or "",
        video_url=item.get("video_url") or "",
        status=PB_CONTENT_STATUS_BY_DB.get(item.get("status"), pb2.CONTENT_STATUS_UNSPECIFIED),
        published_at=_datetime_to_string(item.get("published_at")),
        created_at=_datetime_to_string(item.get("created_at")),
        updated_at=_datetime_to_string(item.get("updated_at")),
        categories=item.get("categories") or [],
        genres=item.get("genres") or [],
        cast=[_cast_member(member) for member in item.get("cast", [])],
        seasons=[_season(season) for season in item.get("seasons", [])],
    )


def _content_payload_from_request(request) -> dict:
    return {
        "title": request.title,
        "slug": request.slug,
        "description": request.description,
        "content_type": _content_type_from_request(request.content_type),
        "release_year": request.release_year or None,
        "duration_minutes": request.duration_minutes or None,
        "age_rating": request.age_rating,
        "poster_url": request.poster_url,
        "video_url": request.video_url,
        "status": _content_status_from_request(request.status) or "DRAFT",
        "published_at": request.published_at,
        "categories": list(request.categories),
        "genres": list(request.genres),
        "cast": [_cast_payload(member) for member in request.cast],
        "seasons": [_season_payload(season) for season in request.seasons],
    }


def _datetime_to_string(value) -> str:
    return value.isoformat() if hasattr(value, "isoformat") else str(value or "")


def _content_detail_response(detail: dict) -> pb2.ContentDetailResponse:
    return pb2.ContentDetailResponse(
        content_id=str(detail.get("content_id") or ""),
        title=detail.get("title") or "",
        slug=detail.get("slug") or "",
        description=detail.get("description") or "",
        content_type=PB_CONTENT_TYPE_BY_DB.get(detail.get("content_type"), pb2.CONTENT_TYPE_UNSPECIFIED),
        release_year=detail.get("release_year") or 0,
        duration_minutes=detail.get("duration_minutes") or 0,
        age_rating=detail.get("age_rating") or "",
        poster_url=detail.get("poster_url") or "",
        trailer_url=detail.get("trailer_url") or "",
        categories=detail.get("categories") or [],
        genres=detail.get("genres") or [],
        cast=[_cast_member(member) for member in detail.get("cast", [])],
        seasons=[_season(season) for season in detail.get("seasons", [])],
        recommendation_percentage=float(detail.get("recommendation_percentage") or 0),
        video_url=detail.get("video_url") or "",
    )


def _cast_payload(member) -> dict:
    return {
        "actor_name": member.actor_name,
        "character_name": member.character_name,
        "sort_order": member.sort_order,
    }


def _season_payload(season) -> dict:
    return {
        "season_number": season.season_number,
        "title": season.title,
        "description": season.description,
        "release_year": season.release_year,
        "episodes": [_episode_payload(episode) for episode in season.episodes],
    }


def _episode_payload(episode) -> dict:
    return {
        "episode_number": episode.episode_number,
        "title": episode.title,
        "description": episode.description,
        "duration_minutes": episode.duration_minutes,
    }


def _cast_member(member: dict) -> pb2.CastMember:
    return pb2.CastMember(
        actor_id=str(member.get("actor_id") or ""),
        actor_name=member.get("actor_name") or "",
        character_name=member.get("character_name") or "",
        sort_order=member.get("sort_order") or 0,
    )


def _season(season: dict) -> pb2.Season:
    return pb2.Season(
        season_id=str(season.get("season_id") or ""),
        season_number=season.get("season_number") or 0,
        title=season.get("title") or "",
        episodes=[_episode(episode) for episode in season.get("episodes", [])],
    )


def _episode(episode: dict) -> pb2.Episode:
    return pb2.Episode(
        episode_id=str(episode.get("episode_id") or ""),
        episode_number=episode.get("episode_number") or 0,
        title=episode.get("title") or "",
        duration_minutes=episode.get("duration_minutes") or 0,
    )


def _recommendation_response(recommendation: dict | None) -> pb2.RecommendationResponse:
    recommendation = recommendation or {}
    return pb2.RecommendationResponse(
        content_id=str(recommendation.get("content_id") or ""),
        recommendation_percentage=float(recommendation.get("recommendation_percentage") or 0),
        total_ratings=recommendation.get("total_ratings") or 0,
        positive_ratings=recommendation.get("positive_ratings") or 0,
    )


def _abort(context, exc: Exception):
    if isinstance(exc, ValidationError):
        context.abort(grpc.StatusCode.INVALID_ARGUMENT, exc.message)
    if isinstance(exc, UnauthenticatedError):
        context.abort(grpc.StatusCode.UNAUTHENTICATED, exc.message)
    if isinstance(exc, NotFoundError):
        context.abort(grpc.StatusCode.NOT_FOUND, exc.message)
    if isinstance(exc, ServiceError):
        context.abort(grpc.StatusCode.INVALID_ARGUMENT, exc.message)
    context.abort(grpc.StatusCode.INTERNAL, "Internal server error.")
