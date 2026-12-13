"""Shared Python observability helpers for BrokerFlow Nexus services."""
from datetime import datetime, timezone
import json
import uuid


def structured_log(service: str, event: str, correlation_id: str | None = None, **fields) -> str:
    payload = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "service": service,
        "event": event,
        "correlationId": correlation_id or str(uuid.uuid4()),
        **fields,
    }
    line = json.dumps(payload)
    print(line, flush=True)
    return line

