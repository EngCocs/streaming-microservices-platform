from locust import HttpUser, task, between

class QuetxalTvUser(HttpUser):
    wait_time = between(1, 3)

    @task(4)
    def home(self):
        self.client.get("/", name="GET /")

    @task(4)
    def catalog(self):
        self.client.get("/api/catalog?page=1&pageSize=5", name="GET /api/catalog")

    @task(2)
    def docs(self):
        self.client.get("/docs", name="GET /docs")

    @task(2)
    def plans(self):
        self.client.get("/api/plans?currency=GTQ", name="GET /api/plans")

    @task(1)
    def recommendations(self):
        self.client.get(
            "/api/catalog/recommendations/for-you?profileId=1&limit=12",
            name="GET /api/catalog/recommendations"
        )

    @task(1)
    def playback_recent(self):
        self.client.get("/api/playback/recent?profileId=1", name="GET /api/playback/recent")