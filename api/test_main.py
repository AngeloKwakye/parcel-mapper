from fastapi.testclient import TestClient

from main import app

client = TestClient(app)

PARCELS = {
    "type": "FeatureCollection",
    "features": [
        {
            "type": "Feature",
            "properties": {},
            "geometry": {"type": "Polygon", "coordinates": [[[0, 0], [1, 0], [1, 1], [0, 0]]]},
        }
    ],
}


def test_saves_and_returns_parcels(tmp_path, monkeypatch):
    monkeypatch.setenv("DB_PATH", str(tmp_path / "test.db"))
    assert client.get("/parcels").json()["features"] == []
    assert client.put("/parcels", json=PARCELS).status_code == 204
    assert client.get("/parcels").json() == PARCELS


def test_rejects_non_polygons(tmp_path, monkeypatch):
    monkeypatch.setenv("DB_PATH", str(tmp_path / "test.db"))
    point = {"type": "Feature", "geometry": {"type": "Point", "coordinates": [0, 0]}}
    response = client.put("/parcels", json={"type": "FeatureCollection", "features": [point]})
    assert response.status_code == 422
