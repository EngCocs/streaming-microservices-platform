import unittest
import sys
import types

psycopg2_module = types.ModuleType("psycopg2")
psycopg2_module.connect = lambda *args, **kwargs: None
psycopg2_extras_module = types.ModuleType("psycopg2.extras")
psycopg2_extras_module.RealDictCursor = object
dotenv_module = types.ModuleType("dotenv")
dotenv_module.load_dotenv = lambda *args, **kwargs: None
sys.modules.setdefault("psycopg2", psycopg2_module)
sys.modules.setdefault("psycopg2.extras", psycopg2_extras_module)
sys.modules.setdefault("dotenv", dotenv_module)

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


if __name__ == "__main__":
    unittest.main()
