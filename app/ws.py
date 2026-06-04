import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app import state

router = APIRouter()


@router.websocket("/ws/{job_id}")
async def websocket_endpoint(websocket: WebSocket, job_id: str):
    await websocket.accept()

    if job_id not in state.ws_clients:
        state.ws_clients[job_id] = []
    state.ws_clients[job_id].append(websocket)

    if job_id in state.jobs:
        job = state.jobs[job_id]
        await websocket.send_text(json.dumps({
            "type": "init",
            "job": state.public(job),
            "log": job["log"],
        }))

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        clients = state.ws_clients.get(job_id, [])
        if websocket in clients:
            clients.remove(websocket)
