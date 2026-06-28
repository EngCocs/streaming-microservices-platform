import os
from typing import Any

from locust import HttpUser, between, task


def _extract_items(payload: Any) -> list[dict[str, Any]]:
    if isinstance(payload, list):
        return [item for item in payload if isinstance(item, dict)]
    if isinstance(payload, dict):
        for key in ("items", "data", "contents", "catalog", "results"):
            if key in payload:
                return _extract_items(payload[key])
    return []


def _first_content_id(payload: Any) -> str | None:
    for item in _extract_items(payload):
        content_id = item.get("contentId") or item.get("content_id") or item.get("id")
        if content_id:
            return str(content_id)
    return None


class QuetxalUser(HttpUser):
    wait_time = between(1, 3)
    host = os.getenv("HOST", "http://8.232.127.115")

    def on_start(self) -> None:
        self.catalog_id: str | None = None
        self.auth_token = os.getenv("LOCUST_AUTH_TOKEN")
        self.auth_headers = (
            {"Authorization": f"Bearer {self.auth_token}"}
            if self.auth_token
            else {}
        )

    @task(3)
    def catalog_flow(self) -> None:
        with self.client.get(
            "/api/catalog",
            name="/api/catalog",
            headers=self.auth_headers,
            catch_response=True,
        ) as response:
            if response.status_code != 200:
                response.failure(f"catalog returned {response.status_code}")
                return
            try:
                payload = response.json()
            except ValueError as exc:
                response.failure(f"catalog response is not JSON: {exc}")
                return
            self.catalog_id = _first_content_id(payload)
            if not self.catalog_id:
                response.failure("catalog did not include a content id")

        if self.catalog_id:
            self.client.get(
                f"/api/catalog/{self.catalog_id}",
                name="/api/catalog/{id}",
                headers=self.auth_headers,
            )

    @task(1)
    def plans_flow(self) -> None:
        self.client.get("/api/plans?currency=GTQ", name="/api/plans?currency=GTQ")

    @task(1)
    def frontend_home(self) -> None:
        self.client.get("/", name="/")

    @task(1)
    def docs(self) -> None:
        self.client.get("/docs", name="/docs")

    @task(1)
    def auth_placeholder(self) -> None:
        # Use LOCUST_AUTH_TOKEN for protected endpoints. Do not commit test credentials.
        if not self.auth_token:
            return
        self.client.get(
            "/api/admin/reports/audit?format=json&limit=10&offset=0",
            name="/api/admin/reports/audit",
            headers={"Authorization": f"Bearer {self.auth_token}"},
        )
