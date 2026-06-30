import unittest
import sys
import types

psycopg2_module = types.ModuleType("psycopg2")
psycopg2_module.connect = lambda *args, **kwargs: None
psycopg2_extras_module = types.ModuleType("psycopg2.extras")
psycopg2_extras_module.RealDictCursor = object
dotenv_module = types.ModuleType("dotenv")
dotenv_module.load_dotenv = lambda *args, **kwargs: None
grpc_module = types.ModuleType("grpc")
grpc_module.__version__ = "1.81.1"
grpc_module.StatusCode = types.SimpleNamespace(UNIMPLEMENTED="UNIMPLEMENTED")
grpc_module.unary_unary_rpc_method_handler = lambda *args, **kwargs: None
grpc_module.method_handlers_generic_handler = lambda *args, **kwargs: None
grpc_module.experimental = types.SimpleNamespace(unary_unary=lambda *args, **kwargs: None)
grpc_utilities_module = types.ModuleType("grpc._utilities")
grpc_utilities_module.first_version_is_lower = lambda current, generated: False
sys.modules.setdefault("psycopg2", psycopg2_module)
sys.modules.setdefault("psycopg2.extras", psycopg2_extras_module)
sys.modules.setdefault("dotenv", dotenv_module)
sys.modules.setdefault("grpc", grpc_module)
sys.modules.setdefault("grpc._utilities", grpc_utilities_module)

from app.domain.recommendation_service import RecommendationService


def item(content_id, title, genres=None, categories=None, recommendation_percentage=0):
    return {
        "content_id": content_id,
        "title": title,
        "slug": title.lower().replace(" ", "-"),
        "description": "",
        "content_type": "MOVIE",
        "release_year": 2026,
        "duration_minutes": 90,
        "age_rating": "ALL",
        "poster_url": "",
        "categories": genres and categories or (categories or []),
        "genres": genres or [],
        "recommendation_percentage": recommendation_percentage,
    }


class FakeRecommendationRepository:
    def __init__(self):
        self.by_id = {
            "44444444-4444-4444-4444-444444444401": item(
                "44444444-4444-4444-4444-444444444401",
                "Aventura vista",
                genres=["Aventura"],
                categories=["Familia"],
            ),
        }
        self.rated = []
        self.candidates = []

    def list_contents_by_ids(self, content_ids):
        return [self.by_id[content_id] for content_id in content_ids if content_id in self.by_id]

    def list_profile_rated_content(self, profile_id):
        return self.rated

    def list_recommendation_candidates(self):
        return self.candidates


class RecommendationServiceTest(unittest.TestCase):
    def setUp(self):
        self.repository = FakeRecommendationRepository()
        self.service = RecommendationService(catalog_repository=self.repository)

    def test_recommends_content_matching_recent_history_preferences(self):
        self.repository.candidates = [
            item("44444444-4444-4444-4444-444444444401", "Aventura vista", genres=["Aventura"], categories=["Familia"]),
            item("44444444-4444-4444-4444-444444444402", "Nueva aventura", genres=["Aventura"], categories=["Familia"]),
            item("44444444-4444-4444-4444-444444444403", "Drama lejano", genres=["Drama"], categories=["Adultos"], recommendation_percentage=100),
        ]

        result = self.service.get_personalized_recommendations(
            profile_id="1",
            recent_content_ids=["44444444-4444-4444-4444-444444444401"],
            limit=2,
        )

        self.assertEqual(result["items"][0]["content_id"], "44444444-4444-4444-4444-444444444402")

    def test_uses_positive_ratings_as_preferences(self):
        rated = item("44444444-4444-4444-4444-444444444404", "Drama calificado", genres=["Drama"], categories=["Originales"])
        rated["rating_type"] = "STARS"
        rated["stars"] = 5
        self.repository.rated = [rated]
        self.repository.candidates = [
            item("44444444-4444-4444-4444-444444444405", "Drama recomendado", genres=["Drama"], categories=["Originales"]),
            item("44444444-4444-4444-4444-444444444406", "Comedia", genres=["Comedia"], categories=["Familia"], recommendation_percentage=100),
        ]

        result = self.service.get_personalized_recommendations("1", [], 1)

        self.assertEqual(result["items"][0]["content_id"], "44444444-4444-4444-4444-444444444405")

    def test_excludes_popular_content_without_preference_match(self):
        rated = item("44444444-4444-4444-4444-444444444404", "Drama calificado", genres=["Drama"], categories=["Originales"])
        rated["rating_type"] = "THUMB"
        rated["recommended"] = True
        self.repository.rated = [rated]
        self.repository.candidates = [
            item("44444444-4444-4444-4444-444444444405", "Drama recomendado", genres=["Drama"], categories=["Familia"], recommendation_percentage=0),
            item("44444444-4444-4444-4444-444444444406", "Popular sin match", genres=["Comedia"], categories=["Familia"], recommendation_percentage=100),
        ]

        result = self.service.get_personalized_recommendations("1", [], 10)

        self.assertEqual([content["title"] for content in result["items"]], ["Drama recomendado"])

    def test_returns_no_items_when_profile_has_no_signals(self):
        self.repository.candidates = [
            item("44444444-4444-4444-4444-444444444407", "Baja", recommendation_percentage=10),
            item("44444444-4444-4444-4444-444444444408", "Alta", recommendation_percentage=90),
        ]

        result = self.service.get_personalized_recommendations("1", [], 1)

        self.assertEqual(result["items"], [])

    def test_negative_rating_blocks_similar_content(self):
        rated = item("44444444-4444-4444-4444-444444444409", "Terror rechazado", genres=["Terror"], categories=["Adultos"])
        rated["rating_type"] = "THUMB"
        rated["recommended"] = False
        self.repository.rated = [rated]
        self.repository.candidates = [
            item("44444444-4444-4444-4444-444444444410", "Otro terror", genres=["Terror"], categories=["Adultos"], recommendation_percentage=100),
            item("44444444-4444-4444-4444-444444444411", "Comedia neutra", genres=["Comedia"], categories=["Familia"], recommendation_percentage=100),
        ]

        result = self.service.get_personalized_recommendations("1", [], 10)

        self.assertEqual(result["items"], [])

    def test_grpc_handler_returns_personalized_recommendations(self):
        try:
            from app.grpc_server import CatalogRatingServicer
            from app.generated import catalog_rating_pb2 as pb2
        except RuntimeError as exc:
            self.skipTest(f"gRPC generated dependencies are unavailable: {exc}")

        self.repository.candidates = [
            item("44444444-4444-4444-4444-444444444402", "Nueva aventura", genres=["Aventura"], categories=["Familia"]),
        ]
        servicer = CatalogRatingServicer(
            catalog_service=object(),
            rating_service=object(),
            recommendation_service=self.service,
        )
        request = pb2.PersonalizedRecommendationsRequest(
            profile_id="1",
            recent_content_ids=["44444444-4444-4444-4444-444444444401"],
            limit=1,
        )

        response = servicer.GetPersonalizedRecommendations(request, context=None)

        self.assertEqual(len(response.items), 1)
        self.assertEqual(response.items[0].title, "Nueva aventura")


if __name__ == "__main__":
    unittest.main()
