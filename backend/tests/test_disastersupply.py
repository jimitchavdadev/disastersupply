from fastapi.testclient import TestClient
from app.main import app


def test_relief_allocation_shortage_and_delivery():
    with TestClient(app) as client:
        h = client.get("/api/health")
        assert h.status_code == 200
        assert h.json()["postgres"] == "ok"

        res = client.post(
            "/api/relief/dispatch",
            json={
                "zone_name": "Highland Camp 2",
                "priority": "CRITICAL",
                "item_name": "Potable Water Cases (12L)",
                "units_allocated": 10,
            },
        )
        assert res.status_code == 200
        d_id = res.json()["id"]

        # Insufficient stock returns 400
        bad = client.post(
            "/api/relief/dispatch",
            json={
                "zone_name": "Excess Zone",
                "priority": "HIGH",
                "item_name": "Potable Water Cases (12L)",
                "units_allocated": 9999,
            },
        )
        assert bad.status_code == 400

        pod = client.post(
            f"/api/relief/dispatches/{d_id}/deliver",
            json={"proof_of_delivery": "Signed by Field Coordinator R. Diaz"},
        )
        assert pod.status_code == 200
        assert pod.json()["status"] == "DELIVERED"

        # Double delivery blocked
        dup_pod = client.post(
            f"/api/relief/dispatches/{d_id}/deliver",
            json={"proof_of_delivery": "Duplicate"},
        )
        assert dup_pod.status_code == 400

        # Unknown dispatch returns 404
        missing = client.post(
            "/api/relief/dispatches/999999/deliver",
            json={"proof_of_delivery": "Unknown"},
        )
        assert missing.status_code == 404
