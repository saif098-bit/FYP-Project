import time
from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import settings
from .generation_settings import gen_settings

engine = create_engine(settings.database_url, pool_pre_ping=True)


def connect_worker(dialect, record, args, kwargs):
    """Retry DNS resolution only, before any transaction or query starts."""
    for delay in (1, 3, 6, None):
        try:
            return dialect.connect(*args, **kwargs)
        except dialect.dbapi.OperationalError as exc:
            if delay is None or not any(s in str(exc).lower() for s in (
                "could not translate host name", "temporary failure in name resolution"
            )):
                raise
            time.sleep(delay)


if gen_settings.cloud_worker:
    event.listen(engine, "do_connect", connect_worker)

SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
