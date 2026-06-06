import os
import sys
from pathlib import Path

import grpc
from dotenv import load_dotenv


ROOT_DIR = Path(__file__).resolve().parents[1]
GENERATED_DIR = ROOT_DIR / "app" / "generated"
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))
if str(GENERATED_DIR) not in sys.path:
    sys.path.insert(0, str(GENERATED_DIR))

from app.generated import catalog_rating_pb2 as pb2
from app.generated import catalog_rating_pb2_grpc as pb2_grpc


STARS_PROFILE_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1"
THUMB_PROFILE_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2"
MISSING_CONTENT_ID = "00000000-0000-0000-0000-000000000000"


def load_environment() -> None:
    load_dotenv(ROOT_DIR / ".env.local", override=False)
    load_dotenv(ROOT_DIR / ".env", override=False)


def grpc_target() -> str:
    host = os.getenv("GRPC_HOST", "localhost")
    if host == "0.0.0.0":
        host = "localhost"
    port = os.getenv("GRPC_PORT", "50053")
    return f"{host}:{port}"


def print_section(title: str) -> None:
    print(f"\n== {title} ==")


def print_catalog_response(response: pb2.CatalogResponse) -> None:
    print(
        f"page={response.page} page_size={response.page_size} "
        f"total_items={response.total_items} total_pages={response.total_pages}"
    )
    for item in response.items:
        print(
            f"- {item.content_id} | {item.title} | "
            f"{pb2.ContentType.Name(item.content_type)} | "
            f"recommendation={item.recommendation_percentage:.2f}%"
        )


def print_recommendation(response: pb2.RecommendationResponse) -> None:
    print(
        f"content_id={response.content_id} "
        f"recommendation={response.recommendation_percentage:.2f}% "
        f"total={response.total_ratings} positive={response.positive_ratings}"
    )


def expect_grpc_error(label: str, fn, expected_codes: set[grpc.StatusCode]) -> None:
    try:
        fn()
    except grpc.RpcError as exc:
        code = exc.code()
        details = exc.details()
        print(f"{label}: code={code.name} details={details}")
        if code not in expected_codes:
            raise AssertionError(f"{label} returned {code}, expected {expected_codes}") from exc
        return

    raise AssertionError(f"{label} did not return a gRPC error.")


def main() -> None:
    load_environment()
    target = grpc_target()

    print_section("Connection")
    print(f"Connecting to {target}")

    with grpc.insecure_channel(target) as channel:
        grpc.channel_ready_future(channel).result(timeout=10)
        stub = pb2_grpc.CatalogRatingServiceStub(channel)

        print_section("ListCatalog")
        catalog = stub.ListCatalog(
            pb2.ListCatalogRequest(
                pagination=pb2.Pagination(page=1, page_size=10),
                sort_order=pb2.SORT_ORDER_TITLE_ASC,
            )
        )
        print_catalog_response(catalog)
        if not catalog.items:
            raise RuntimeError("ListCatalog returned no items. Run db/seed.sql first.")

        content_id = catalog.items[0].content_id
        title_query = catalog.items[0].title.split(" ")[0]

        print_section("SearchContent by title")
        search_by_title = stub.SearchContent(
            pb2.SearchContentRequest(
                query=title_query,
                pagination=pb2.Pagination(page=1, page_size=10),
                sort_order=pb2.SORT_ORDER_TITLE_ASC,
            )
        )
        print_catalog_response(search_by_title)

        print_section("SearchContent by category")
        search_by_category = stub.SearchContent(
            pb2.SearchContentRequest(
                category="Originales",
                pagination=pb2.Pagination(page=1, page_size=10),
                sort_order=pb2.SORT_ORDER_TITLE_ASC,
            )
        )
        print_catalog_response(search_by_category)

        print_section("SearchContent by genre")
        search_by_genre = stub.SearchContent(
            pb2.SearchContentRequest(
                genre="Drama",
                pagination=pb2.Pagination(page=1, page_size=10),
                sort_order=pb2.SORT_ORDER_TITLE_ASC,
            )
        )
        print_catalog_response(search_by_genre)

        print_section("GetContentDetail")
        detail = stub.GetContentDetail(pb2.ContentDetailRequest(content_id=content_id))
        print(
            f"{detail.content_id} | {detail.title} | "
            f"cast={len(detail.cast)} seasons={len(detail.seasons)} "
            f"recommendation={detail.recommendation_percentage:.2f}%"
        )

        print_section("GetRecommendation before rating")
        recommendation = stub.GetRecommendation(pb2.RecommendationRequest(content_id=content_id))
        print_recommendation(recommendation)

        print_section("RateContent STARS create")
        stars_create = stub.RateContent(
            pb2.RateContentRequest(
                content_id=content_id,
                profile_id=STARS_PROFILE_ID,
                rating_type=pb2.RATING_TYPE_STARS,
                stars=5,
            )
        )
        print(
            f"success={stars_create.success} rating_id={stars_create.rating_id} "
            f"message={stars_create.message}"
        )
        print_recommendation(stars_create.recommendation)

        print_section("RateContent STARS update same profile")
        stars_update = stub.RateContent(
            pb2.RateContentRequest(
                content_id=content_id,
                profile_id=STARS_PROFILE_ID,
                rating_type=pb2.RATING_TYPE_STARS,
                stars=4,
            )
        )
        print(
            f"success={stars_update.success} rating_id={stars_update.rating_id} "
            f"message={stars_update.message}"
        )
        print_recommendation(stars_update.recommendation)

        print_section("RateContent THUMB explicit recommended=true")
        thumb_create = stub.RateContent(
            pb2.RateContentRequest(
                content_id=content_id,
                profile_id=THUMB_PROFILE_ID,
                rating_type=pb2.RATING_TYPE_THUMB,
                recommended=True,
            )
        )
        print(
            f"success={thumb_create.success} rating_id={thumb_create.rating_id} "
            f"message={thumb_create.message}"
        )
        print_recommendation(thumb_create.recommendation)

        print_section("GetRecommendation after ratings")
        recommendation_after = stub.GetRecommendation(pb2.RecommendationRequest(content_id=content_id))
        print_recommendation(recommendation_after)

        print_section("Negative tests")
        expect_grpc_error(
            "RateContent STARS invalid stars",
            lambda: stub.RateContent(
                pb2.RateContentRequest(
                    content_id=content_id,
                    profile_id="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3",
                    rating_type=pb2.RATING_TYPE_STARS,
                    stars=0,
                )
            ),
            {grpc.StatusCode.INVALID_ARGUMENT},
        )
        expect_grpc_error(
            "RateContent THUMB missing recommended",
            lambda: stub.RateContent(
                pb2.RateContentRequest(
                    content_id=content_id,
                    profile_id="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4",
                    rating_type=pb2.RATING_TYPE_THUMB,
                )
            ),
            {grpc.StatusCode.INVALID_ARGUMENT},
        )
        expect_grpc_error(
            "GetContentDetail missing content",
            lambda: stub.GetContentDetail(pb2.ContentDetailRequest(content_id=MISSING_CONTENT_ID)),
            {grpc.StatusCode.NOT_FOUND},
        )

    print("\ngRPC smoke test completed successfully.")


if __name__ == "__main__":
    main()
