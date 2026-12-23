import uuid
from sqlalchemy import inspect
from sqlalchemy.exc import IntegrityError
from app.database import Base, engine, SessionLocal
from app.models import Story, User
from app import generation_models, admin_models

assert engine.url.database == "lernova_ci" and engine.url.host == "127.0.0.1"
Base.metadata.create_all(engine)
tables = set(inspect(engine).get_table_names())
assert {"users", "stories", "story_assets", "generation_jobs", "otp_codes"} <= tables
with SessionLocal() as db:
    account = User(name="Test", email="fixture@example.org", password_hash="unused")
    db.add(account)
    db.flush()
    story = Story(user_id=account.id, title="Moon", topic="Phases", age_group="7-11")
    db.add(story)
    db.flush()
    assert db.get(Story, story.id).user_id == account.id
    story.user_id = uuid.uuid4()
    try:
        db.flush()
    except IntegrityError as exc:
        assert exc.orig.pgcode == "23503"
    else:
        raise AssertionError("An orphan story was accepted")
    finally:
        db.rollback()

