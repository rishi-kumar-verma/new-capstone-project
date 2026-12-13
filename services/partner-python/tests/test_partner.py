from fastapi.testclient import TestClient
from app.main import app, CHAOS_CONFIG

client = TestClient(app)


def test_assign_and_idempotent_callback():
    CHAOS_CONFIG["latency_ms"] = 0
    CHAOS_CONFIG["failure_rate"] = 0.0

    assign = client.post(
        "/tasks",
        json={"transactionId": "tx-99", "providerType": "Title", "providerName": "Pacific Title"},
    )
    assert assign.status_code == 201
    task_id = assign.json()["id"]

    first = client.post(
        f"/tasks/{task_id}/callback",
        headers={"Idempotency-Key": "cb-key-1"},
        json={"status": "COMPLETED", "comments": "Title cleared"},
    )
    assert first.status_code == 200
    assert first.json()["idempotentReplay"] is False
    assert first.json()["task"]["status"] == "COMPLETED"

    replay = client.post(
        f"/tasks/{task_id}/callback",
        headers={"Idempotency-Key": "cb-key-1"},
        json={"status": "COMPLETED", "comments": "Duplicate delivery"},
    )
    assert replay.status_code == 200
    assert replay.json()["idempotentReplay"] is True


def test_chaos_failure_simulation():
    CHAOS_CONFIG["failure_rate"] = 1.0
    res = client.post("/tasks/eeeeeee1-eeee-eeee-eeee-eeeeeeeeeee1/callback", json={"status": "COMPLETED"})
    assert res.status_code == 503
    CHAOS_CONFIG["failure_rate"] = 0.0
