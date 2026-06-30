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

from app.domain.catalog_service import CatalogService
from app.utils.errors import ValidationError


class FakeCatalogRepository:
    def __init__(self):
        self.created_payload = None

    def slug_exists(self, slug, exclude_content_id=None):
        return False

    def create_content(self, data, admin_user_id):
        self.created_payload = data
        return {
            "content_id": "44444444-4444-4444-4444-444444444499",
            "status": data["status"],
            "created_at": None,
            "updated_at": None,
            **data,
        }


class CatalogServiceAgeRatingTest(unittest.TestCase):
    def setUp(self):
        self.repository = FakeCatalogRepository()
        self.service = CatalogService(catalog_repository=self.repository)

    def create_content(self, age_rating):
        return self.service.create_content(
            {
                "title": "Contenido de prueba",
                "content_type": "MOVIE",
                "status": "PUBLISHED",
                "age_rating": age_rating,
            },
            admin_user_id="admin-1",
        )

    def test_defaults_empty_age_rating_to_all(self):
        content = self.create_content("")

        self.assertEqual(content["age_rating"], "ALL")
        self.assertEqual(self.repository.created_payload["age_rating"], "ALL")

    def test_normalizes_public_audience_aliases_to_all(self):
        for value in ["ALL", "PG", "Apta para todo publico", "Apta para todo público"]:
            with self.subTest(value=value):
                content = self.create_content(value)
                self.assertEqual(content["age_rating"], "ALL")

    def test_normalizes_pg13_aliases(self):
        for value in ["PG13", "PG-13", "PG 13", "+13"]:
            with self.subTest(value=value):
                content = self.create_content(value)
                self.assertEqual(content["age_rating"], "PG13")

    def test_accepts_r_rating_aliases(self):
        for value in ["R", "18", "+18"]:
            with self.subTest(value=value):
                content = self.create_content(value)
                self.assertEqual(content["age_rating"], "R")

    def test_rejects_unknown_age_rating(self):
        with self.assertRaises(ValidationError):
            self.create_content("NC17")


if __name__ == "__main__":
    unittest.main()
