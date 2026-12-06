"""Verify that the browser UI and API can share one local server."""


def test_web_dashboard_is_served(api_client):
    response = api_client.get("/app/")
    assert response.status_code == 200
    assert 'id="overview-view"' in response.text
    assert 'data-theme="dark"' in response.text
    assert 'src="./app.js"' in response.text


def test_web_assets_are_served(api_client):
    for filename in (
        "styles.css",
        "app.js",
        "camera.js",
        "data.js",
        "theme.js",
        "statistics.js",
        "terminal.js",
        "terminal-chart.js",
        "favicon.svg",
    ):
        response = api_client.get(f"/app/{filename}")
        assert response.status_code == 200


def test_web_mount_does_not_replace_api(api_client):
    assert api_client.get("/").json()["message"] == "EmoTrack API is running"
    assert api_client.get("/health").json()["status"] == "healthy"
    assert api_client.get("/emotions/export?format=json").status_code == 200


def test_web_cannot_serve_repository_files(api_client):
    assert api_client.get("/app/../app.py").status_code == 404
    assert api_client.get("/app/.env").status_code == 404
