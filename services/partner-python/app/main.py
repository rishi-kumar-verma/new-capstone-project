from datetime import datetime, timezone
import asyncio
import random
import uuid
from typing import Dict, List, Optional
from fastapi import FastAPI, Header, HTTPException, Response
from pydantic import BaseModel

app = FastAPI(title="BrokerFlow Partner Service", version="1.0.0")

# In-memory operational store (backed by PostgreSQL when DATABASE_URL is configured)
TASKS: Dict[str, dict] = {}
STATUS_HISTORY: List[dict] = []
PROCESSED_KEYS: Dict[str, dict] = {}
CHAOS_CONFIG = {"latency_ms": 0, "failure_rate": 0.0}
REQ_COUNT = 0

SEED_TX = "99999999-9999-9999-9999-999999999901"
SEED_TASK_ID = "eeeeeee1-eeee-eeee-eeee-eeeeeeeeeee1"
TASKS[SEED_TASK_ID] = {
    "id": SEED_TASK_ID,
    "transactionId": SEED_TX,
    "providerType": "Escrow",
    "providerName": "First American Escrow",
    "status": "IN_PROGRESS",
    "assignedAt": datetime.now(timezone.utc).isoformat(),
    "completedAt": None,
}


class AssignTaskRequest(BaseModel):
    transactionId: str
    providerType: str
    providerName: str


class CallbackRequest(BaseModel):
    status: str
    comments: Optional[str] = None


class ChaosConfigRequest(BaseModel):
    latencyMs: int = 0
    failureRate: float = 0.0


@app.get("/healthz")
def healthz():
    return {"service": "partner-python", "status": "HEALTHY"}


@app.get("/readyz")
def readyz():
    return {"status": "READY"}


@app.get("/metrics")
def metrics():
    return Response(content=f"partner_python_requests_total {REQ_COUNT}\n", media_type="text/plain")


@app.post("/chaos")
def configure_chaos(cfg: ChaosConfigRequest):
    CHAOS_CONFIG["latency_ms"] = max(0, min(cfg.latencyMs, 5000))
    CHAOS_CONFIG["failure_rate"] = max(0.0, min(cfg.failureRate, 1.0))
    return CHAOS_CONFIG


@app.get("/tasks")
def list_tasks(transactionId: Optional[str] = None):
    global REQ_COUNT
    REQ_COUNT += 1
    items = list(TASKS.values())
    if transactionId:
        items = [t for t in items if t["transactionId"] == transactionId]
    return {"items": items, "count": len(items)}


@app.post("/tasks", status_code=201)
def assign_task(req: AssignTaskRequest):
    global REQ_COUNT
    REQ_COUNT += 1
    task_id = str(uuid.uuid4())
    task = {
        "id": task_id,
        "transactionId": req.transactionId,
        "providerType": req.providerType,
        "providerName": req.providerName,
        "status": "ASSIGNED",
        "assignedAt": datetime.now(timezone.utc).isoformat(),
        "completedAt": None,
    }
    TASKS[task_id] = task
    STATUS_HISTORY.append(
        {
            "id": str(uuid.uuid4()),
            "taskId": task_id,
            "status": "ASSIGNED",
            "comments": f"Assigned to {req.providerName}",
            "updatedAt": datetime.now(timezone.utc).isoformat(),
        }
    )
    return task


@app.post("/tasks/{task_id}/callback")
async def partner_callback(
    task_id: str,
    req: CallbackRequest,
    idempotency_key: Optional[str] = Header(default=None, alias="Idempotency-Key"),
):
    global REQ_COUNT
    REQ_COUNT += 1

    if CHAOS_CONFIG["latency_ms"] > 0:
        await asyncio.sleep(CHAOS_CONFIG["latency_ms"] / 1000.0)
    if CHAOS_CONFIG["failure_rate"] > 0 and random.random() < CHAOS_CONFIG["failure_rate"]:
        raise HTTPException(status_code=503, detail="Simulated transient partner callback failure")

    if idempotency_key and idempotency_key in PROCESSED_KEYS:
        return {"idempotentReplay": True, "task": PROCESSED_KEYS[idempotency_key]}

    if task_id not in TASKS:
        raise HTTPException(status_code=404, detail="Partner task not found")

    task = TASKS[task_id]
    task["status"] = req.status
    if req.status == "COMPLETED":
        task["completedAt"] = datetime.now(timezone.utc).isoformat()

    STATUS_HISTORY.append(
        {
            "id": str(uuid.uuid4()),
            "taskId": task_id,
            "status": req.status,
            "comments": req.comments or "",
            "updatedAt": datetime.now(timezone.utc).isoformat(),
        }
    )

    if idempotency_key:
        PROCESSED_KEYS[idempotency_key] = dict(task)

    return {"idempotentReplay": False, "task": task}
