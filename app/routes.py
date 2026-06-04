import asyncio
import uuid
from datetime import datetime

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from app import scraper, state

router = APIRouter(prefix="/api")


@router.post("/jobs")
async def create_job(request: Request):
    body = await request.json()
    url = body.get("url", "").strip()
    if not url:
        return JSONResponse({"error": "url is required"}, status_code=400)

    max_pages = body.get("max_pages")
    if max_pages:
        max_pages = int(max_pages)

    job_id = str(uuid.uuid4())
    state.create_job(job_id, url, max_pages, datetime.now().isoformat())
    asyncio.create_task(scraper.run(job_id))
    return {"job_id": job_id}


@router.get("/jobs")
async def list_jobs():
    return [state.public(job) for job in state.jobs.values()]


@router.get("/jobs/{job_id}")
async def get_job(job_id: str):
    if job_id not in state.jobs:
        return JSONResponse({"error": "not found"}, status_code=404)
    return state.public(state.jobs[job_id])


@router.get("/jobs/{job_id}/products")
async def get_products(job_id: str):
    if job_id not in state.jobs:
        return JSONResponse({"error": "not found"}, status_code=404)
    return state.jobs[job_id]["products"]


@router.post("/jobs/{job_id}/cancel")
async def cancel_job(job_id: str):
    if job_id not in state.jobs:
        return JSONResponse({"error": "not found"}, status_code=404)
    state.jobs[job_id]["status"] = "cancelled"
    return {"ok": True}
