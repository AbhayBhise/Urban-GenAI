"""
Lightweight Thread-Safe JSONL Audit Trail Logger for UrbanGenAI.

Records model inference, spatial computing, sustainability evaluation, and PDF
export activities to `outputs/audit_trail.jsonl` without storing PII.
"""

from __future__ import annotations

import json
import os
import threading
from collections import deque
from datetime import datetime, timezone
from typing import Any, Dict, List

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIT_LOG_PATH = os.path.join(REPO_ROOT, "outputs", "audit_trail.jsonl")
_AUDIT_LOCK = threading.Lock()
MAX_FILE_BYTES = 2 * 1024 * 1024  # 2 MB cap before trimming to recent 1000 lines

AUDITED_PREFIXES = (
    "/infer/",
    "/generate/",
    "/sustainability/",
    "/urban-studio/",
    "/pipeline/",
    "/transformer/",
    "/pune/ward",
    "/evaluate/",
)


def classify_event(path: str) -> str:
    if path.startswith("/pipeline/"):
        return "sustainable_pipeline"
    if path.startswith("/urban-studio/"):
        return "urban_studio"
    if path.startswith("/infer/") or path.startswith("/transformer/"):
        return "model_inference"
    if path.startswith("/generate/"):
        return "policy_generation"
    if path.startswith("/sustainability/report/pdf"):
        return "pdf_export"
    if path.startswith("/sustainability/"):
        return "sustainability_eval"
    if path.startswith("/pune/"):
        return "spatial_gis"
    if path.startswith("/evaluate/"):
        return "model_evaluation"
    return "system_activity"


def should_audit_path(path: str) -> bool:
    return any(path.startswith(prefix) for prefix in AUDITED_PREFIXES)


def record_audit_event(
    method: str,
    path: str,
    status_code: int,
    duration_ms: float,
    detail: str = "",
) -> None:
    entry = {
        "timestamp": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "category": classify_event(path),
        "method": method,
        "path": path,
        "status_code": int(status_code),
        "outcome": "ok" if status_code < 400 else "rejected_or_error",
        "duration_ms": round(float(duration_ms), 1),
        "detail": detail[:160],
    }
    try:
        os.makedirs(os.path.dirname(AUDIT_LOG_PATH), exist_ok=True)
        with _AUDIT_LOCK:
            if os.path.exists(AUDIT_LOG_PATH) and os.path.getsize(AUDIT_LOG_PATH) > MAX_FILE_BYTES:
                with open(AUDIT_LOG_PATH, "r", encoding="utf-8") as rf:
                    tail = deque(rf, maxlen=1000)
                tmp_path = f"{AUDIT_LOG_PATH}.tmp"
                with open(tmp_path, "w", encoding="utf-8") as wf:
                    wf.writelines(tail)
                os.replace(tmp_path, AUDIT_LOG_PATH)
            with open(AUDIT_LOG_PATH, "a", encoding="utf-8") as af:
                af.write(json.dumps(entry) + "\n")
    except Exception as exc:
        # Never let audit disk I/O break an inference response, but warn on stdout
        print(f"Warning: audit log write failed: {exc}")


def read_audit_events(limit: int = 50) -> Dict[str, Any]:
    capped = max(1, min(int(limit), 200))
    if not os.path.exists(AUDIT_LOG_PATH):
        return {"total_logged": 0, "error_count": 0, "by_category": {}, "events": []}

    events: List[Dict[str, Any]] = []
    by_category: Dict[str, int] = {}
    error_count = 0
    total_logged = 0

    with _AUDIT_LOCK:
        with open(AUDIT_LOG_PATH, "r", encoding="utf-8") as f:
            lines = f.readlines()

    for line in reversed(lines):
        line = line.strip()
        if not line:
            continue
        try:
            item = json.loads(line)
        except Exception:
            continue
        total_logged += 1
        cat = str(item.get("category", "system_activity"))
        by_category[cat] = by_category.get(cat, 0) + 1
        if int(item.get("status_code", 200)) >= 400:
            error_count += 1
        if len(events) < capped:
            events.append(item)

    return {
        "total_logged": total_logged,
        "error_count": error_count,
        "by_category": by_category,
        "events": events,
    }
