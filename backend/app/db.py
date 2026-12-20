import os
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://disastersupply:disastersupply_dev_password@127.0.0.1:16005/disastersupply",
)

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class ReliefStock(Base):
    __tablename__ = "relief_stocks"

    id = Column(Integer, primary_key=True, index=True)
    item_name = Column(String(120), unique=True, nullable=False)
    warehouse = Column(String(120), nullable=False)
    available_units = Column(Integer, nullable=False, default=0)
    min_threshold = Column(Integer, nullable=False, default=100)


class ReliefDispatch(Base):
    __tablename__ = "relief_dispatches"

    id = Column(Integer, primary_key=True, index=True)
    zone_name = Column(String(120), nullable=False)
    lat = Column(Float, nullable=False, default=14.59)
    lng = Column(Float, nullable=False, default=120.98)
    priority = Column(String(24), nullable=False, default="CRITICAL")  # CRITICAL, HIGH, MEDIUM
    item_name = Column(String(120), nullable=False)
    units_allocated = Column(Integer, nullable=False)
    status = Column(String(32), nullable=False, default="DISPATCHED")  # DISPATCHED | DELIVERED
    proof_of_delivery = Column(String(200), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


def init_db() -> None:
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
