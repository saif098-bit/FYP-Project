"""Run inside the status image with --network none, no mounts and test-only SQLite files."""
import http.client
import json
import os
import secrets
import sqlite3
import sys
import threading
import time
import uuid

sys.path.insert(0, "/")
import router as relay

os.environ.update(DATABASE_URL="sqlite:////tmp/test.db", SECRET_KEY=secrets.token_hex(32),
                  N8N_CALLBACK_SECRET=secrets.token_hex(32), N8N_WEBHOOK_SECRET=secrets.token_hex(32))
import uvicorn
from fastapi import FastAPI
from app.database import SessionLocal, Base, engine
from app.generation_models import GenerationJob
from app.models import Story
from app.generation_security import make_job_token
from app.routers import n8n_callbacks

assert engine.url.database == "/tmp/test.db"
Base.metadata.create_all(engine)
n8n_callbacks.dispatch_pending = lambda: None
app = FastAPI()
app.include_router(n8n_callbacks.router, prefix="/api")
web = uvicorn.Server(uvicorn.Config(app,host="127.0.0.1",port=8000,log_level="warning"))
threading.Thread(target=web.run,daemon=True).start()
for _ in range(100):
    if web.started:
        break
    time.sleep(.05)
assert web.started
relay.DB = "file:/tmp/history.db?mode=ro"
db = sqlite3.connect("/tmp/history.db")
db.executescript("create table execution_entity(id,workflowId,mode,status,deletedAt);create table execution_data(executionId,data);")
server = relay.Server(("127.0.0.1",8097),relay.Relay)
state = sqlite3.connect(":memory:",check_same_thread=False)
monitor = server.monitor = relay.Monitor(state,1)


def seed(eid, status, origin="http://127.0.0.1:8000"):
    uid, sid, jid = uuid.uuid4(), uuid.uuid4(), uuid.uuid4()
    with SessionLocal() as session:
        session.add(Story(id=sid,user_id=uid,title="Example",topic="Teamwork",age_group="5-7",status="generating"))
        session.add(GenerationJob(id=jid,story_id=sid,user_id=uid,n8n_execution_id=str(eid),status="running",current_stage="planning"))
        session.commit()
    data = [{"resultData":"1"},{"runData":"2"},{"StorySpark Webhook":"3"},["4"],{"data":"5"},
            {"main":"6"},["7"],["8"],{"json":"9"},{"body":"10"},{"callback":"11","job_id":"12"},
            {"token":"13","base_url":"14"},str(jid),make_job_token(os.environ["N8N_CALLBACK_SECRET"],jid,1),origin]
    db.execute("insert into execution_entity values(?,?,?,?,null)",(eid,relay.FLOW,"webhook",status))
    db.execute("insert into execution_data values(?,?)",(eid,json.dumps(data)))
    db.commit()
    return jid


def verify(jid, code):
    with SessionLocal() as s:
        job = s.get(GenerationJob,jid)
        story = s.get(Story,job.story_id)
        if code:
            assert job.error_code == code and job.retryable and job.status == story.status == "failed"
        else:
            assert job.status == "running" and story.status == "generating"


def report(eid):
    thread = threading.Thread(target=server.handle_request)
    thread.start()
    client = http.client.HTTPConnection("127.0.0.1",8097,timeout=10)
    client.request("POST","/failure",json.dumps({"execution_id":str(eid),"node":"Test","message":"test failure"}),
                   {"X-StorySpark-Secret":os.environ["N8N_WEBHOOK_SECRET"]})
    result = client.getresponse().status
    client.close()
    thread.join()
    return result


failed=seed(1,"error")
stopped=seed(2,"canceled")
active=seed(3,"running")
crash=seed(4,"crashed")
assert report(1)==204 and report(1)==204 and report(3)==409
verify(failed,"n8n_execution_failed")
monitor.scan(db)
verify(stopped,"n8n_execution_stopped")
verify(crash,"n8n_execution_failed")
verify(active,None)
print("PASS: actual HTTP error relay, duplicate notice, manual stop, crash, active protection, job and story updates.")
web.should_exit=True
