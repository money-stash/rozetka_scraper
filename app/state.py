import json
from fastapi import WebSocket

jobs: dict[str, dict] = {}
ws_clients: dict[str, list[WebSocket]] = {}


def create_job(job_id: str, url: str, max_pages: int | None, started_at: str) -> dict:
    job = {
        "id": job_id,
        "url": url,
        "max_pages": max_pages,
        "status": "pending",
        "pages_done": 0,
        "total_products": 0,
        "started_at": started_at,
        "finished_at": None,
        "products": [],
        "log": [],
    }
    jobs[job_id] = job
    ws_clients[job_id] = []
    return job


def public(job: dict) -> dict:
    return {k: v for k, v in job.items() if k != "products"}


async def broadcast(job_id: str, msg: dict) -> None:
    text = json.dumps(msg)
    dead = []
    for ws in ws_clients.get(job_id, []):
        try:
            await ws.send_text(text)
        except Exception:
            dead.append(ws)
    for ws in dead:
        ws_clients[job_id].remove(ws)
