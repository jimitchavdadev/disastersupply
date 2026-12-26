import os
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from redis import Redis
from sqlalchemy import desc, text
from sqlalchemy.orm import Session

from .db import ReliefDispatch, ReliefStock, SessionLocal, get_db, init_db

REDIS_URL = os.getenv("REDIS_URL", "redis://127.0.0.1:16905/0")


def _ping_redis() -> str:
    try:
        client = Redis.from_url(REDIS_URL, socket_connect_timeout=1)
        return "ok" if client.ping() else "error"
    except Exception:
        return "unavailable"


def _seed_if_empty(db: Session) -> None:
    if db.query(ReliefStock).count() > 0:
        return
    db.add_all(
        [
            ReliefStock(item_name="Potable Water Cases (12L)", warehouse="Central Depot A", available_units=420, min_threshold=150),
            ReliefStock(item_name="Emergency Medical Kits", warehouse="Central Depot A", available_units=85, min_threshold=100),
            ReliefStock(item_name="Solar Shelter Tarps", warehouse="Port Hub B", available_units=260, min_threshold=100),
        ]
    )
    db.add(
        ReliefDispatch(
            zone_name="Coastal Sector 4",
            lat=14.61,
            lng=120.95,
            priority="CRITICAL",
            item_name="Potable Water Cases (12L)",
            units_allocated=60,
            status="DISPATCHED",
        )
    )
    db.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    db = SessionLocal()
    try:
        _seed_if_empty(db)
    finally:
        db.close()
    yield


app = FastAPI(title="DisasterSupply API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:13605", "http://localhost:13605"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class DispatchCreate(BaseModel):
    zone_name: str = Field(..., min_length=2, max_length=120)
    priority: str = Field(default="CRITICAL", pattern="^(CRITICAL|HIGH|MEDIUM)$")
    item_name: str = Field(..., min_length=2, max_length=120)
    units_allocated: int = Field(..., gt=0, le=10000)


class DeliveryProof(BaseModel):
    proof_of_delivery: str = Field(..., min_length=3, max_length=200)


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "service": "disastersupply-api",
        "postgres": "ok",
        "redis": _ping_redis(),
        "dispatches": db.query(ReliefDispatch).count(),
    }


@app.get("/api/relief/overview")
def overview(db: Session = Depends(get_db)):
    stocks = db.query(ReliefStock).order_by(ReliefStock.id).all()
    dispatches = db.query(ReliefDispatch).order_by(desc(ReliefDispatch.id)).limit(30).all()
    shortages = [s for s in stocks if s.available_units < s.min_threshold]
    return {
        "metrics": {
            "stock_lines": len(stocks),
            "shortage_alerts": len(shortages),
            "active_dispatches": sum(1 for d in dispatches if d.status == "DISPATCHED"),
            "delivered": sum(1 for d in dispatches if d.status == "DELIVERED"),
        },
        "stocks": [
            {
                "id": s.id,
                "item_name": s.item_name,
                "warehouse": s.warehouse,
                "available_units": s.available_units,
                "min_threshold": s.min_threshold,
                "shortage": s.available_units < s.min_threshold,
            }
            for s in stocks
        ],
        "dispatches": [
            {
                "id": d.id,
                "zone_name": d.zone_name,
                "priority": d.priority,
                "item_name": d.item_name,
                "units_allocated": d.units_allocated,
                "status": d.status,
                "proof_of_delivery": d.proof_of_delivery,
            }
            for d in dispatches
        ],
    }


@app.post("/api/relief/dispatch")
def allocate_dispatch(payload: DispatchCreate, db: Session = Depends(get_db)):
    stock = db.query(ReliefStock).filter(ReliefStock.item_name == payload.item_name).with_for_update().first()
    if not stock or stock.available_units < payload.units_allocated:
        raise HTTPException(status_code=400, detail="Insufficient relief stock")
    stock.available_units -= payload.units_allocated
    dispatch = ReliefDispatch(
        zone_name=payload.zone_name.strip(),
        priority=payload.priority,
        item_name=payload.item_name,
        units_allocated=payload.units_allocated,
        status="DISPATCHED",
    )
    db.add(dispatch)
    db.commit()
    db.refresh(dispatch)
    return {"id": dispatch.id, "remaining_stock": stock.available_units, "shortage": stock.available_units < stock.min_threshold}


@app.post("/api/relief/dispatches/{dispatch_id}/deliver")
def confirm_delivery(dispatch_id: int, body: DeliveryProof, db: Session = Depends(get_db)):
    d = db.query(ReliefDispatch).filter(ReliefDispatch.id == dispatch_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Dispatch not found")
    if d.status == "DELIVERED":
        raise HTTPException(status_code=400, detail="Dispatch already delivered")
    d.status = "DELIVERED"
    d.proof_of_delivery = body.proof_of_delivery.strip()
    db.commit()
    return {"id": d.id, "status": d.status}
