from fastapi.testclient import TestClient
from app.main import app


def test_relief_allocation_shortage_and_delivery():
    with TestClient(app) as client:
        assert client.get("/api/health").status_code == 200
        res = client.post(
            "/api/relief/dispatch",
            json={
                "zone_name": "Highland Camp 2",
                "priority": "CRITICAL",
                "item_name": "Potable Water Cases (12L)",
                "units_allocated": 40,
            },
        )
        assert res.status_code == 200
        d_id = res.json()["id"]

        pod = client.post(
            f"/api/relief/dispatches/{d_id}/deliver",
            json={"proof_of_delivery": "Signed by Field Coordinator R. Diaz"},
        )
        assert pod.status_code == 200
        assert pod.json()["status"] == "DELIVERED"
