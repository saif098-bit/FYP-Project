"""Loopback-only relay and terminal-state watcher for Veloura webhook jobs."""
import http.client
import json
import logging
import os
import re
import sqlite3
import time
import uuid
from contextlib import closing
from http.server import BaseHTTPRequestHandler, HTTPServer

FLOW = "velouraFinal163"
DB = "file:/history/database.sqlite?mode=ro"
ROUTES = {"http://127.0.0.1:8000": "127.0.0.1",
          "http://host.docker.internal:8000": "host.docker.internal"}
TERMINAL = ("error", "crashed", "canceled", "cancelled")
log = logging.getLogger("status")


def origin(raw):
    # Follow only the saved trigger output in n8n's flattened execution format.
    a = json.loads(raw)
    def ref(value):
        return a[int(value)]
    node = a[0]
    for key in ("resultData","runData","StorySpark Webhook",0,"data","main",0,0,"json","body"):
        node = ref(node[key])
    callback = ref(node["callback"])
    host = ROUTES[ref(callback["base_url"]).rstrip("/")]
    job = str(uuid.UUID(ref(node["job_id"])))
    token = ref(callback["token"])
    if not re.fullmatch("[0-9a-f]{64}", token):
        raise ValueError("Invalid job credential")
    return host, job, token


def post(host, path, headers, payload):
    # Never follow redirects or send credentials to a supplied URL.
    with closing(http.client.HTTPConnection(host, 8000, timeout=6)) as client:
        client.request("POST", "/api/internal/n8n/" + path, json.dumps(payload),
                       {"Content-Type": "application/json", **headers})
        return client.getresponse().status


class Monitor:
    def __init__(self, state, first):
        self.state = state
        self.first = first
        state.execute("CREATE TABLE IF NOT EXISTS delivered (id INTEGER PRIMARY KEY)")
        self.retry = {}

    def deliver(self, db, eid, secret=None, body=None):
        if eid < self.first or self.state.execute("SELECT 1 FROM delivered WHERE id=?", (eid,)).fetchone():
            return 204
        row = db.execute("""SELECT status FROM execution_entity WHERE id=? AND workflowId=?
                         AND mode='webhook' AND deletedAt IS NULL""", (eid,FLOW)).fetchone()
        if not row or row[0] not in TERMINAL:
            return 409
        raw = db.execute("SELECT data FROM execution_data WHERE executionId=?", (eid,)).fetchone()
        if not raw:
            return 503
        host, job, token = origin(raw[0])
        canceled = row[0] in ("canceled","cancelled")
        if secret and not canceled:
            # Preserve the backend's moderation recovery and active execution lock.
            result = post(host, "executions/fail", {"X-StorySpark-Secret":secret},
                          {"execution_id":str(eid), "node":body.get("node"),
                           "message":body.get("message")})
        else:
            # Manual stops can skip the error trigger. Scope recovery to this attempt.
            result = post(host, "jobs/" + job + "/fail", {"Authorization":"Bearer " + token},
                          {"retryable":True,
                           "code":"n8n_execution_stopped" if canceled else "n8n_execution_failed",
                           "message":"Generation was stopped. You can try again." if canceled else
                                     "Story generation stopped before completion. Please try again."})
        if 200 <= result < 300 or (not secret and result == 409):
            self.state.execute("INSERT OR IGNORE INTO delivered VALUES (?)", (eid,))
            self.state.commit()
            self.retry.pop(eid,None)
            log.info("Execution %s %s acknowledged by %s", eid,row[0],host)
            return 204
        return 503

    def scan(self, db):
        rows = db.execute("""SELECT id,status FROM execution_entity WHERE id>=? AND workflowId=?
            AND mode='webhook' AND deletedAt IS NULL AND status IN (?,?,?,?)""",
            (self.first,FLOW,*TERMINAL)).fetchall()
        done = {r[0] for r in self.state.execute("SELECT id FROM delivered")}
        for eid, status in rows:
            if eid in done:
                continue
            now = time.monotonic()
            due, delay = self.retry.setdefault(eid,(now + (4 if status == "error" else 0),2))
            if now < due:
                continue
            self.retry[eid] = (now+delay,min(delay*2,60))
            try:
                if self.deliver(db,eid) != 204:
                    log.warning("Execution %s pending retry",eid)
            except Exception as exc:
                log.warning("Execution %s pending retry (%s)",eid,type(exc).__name__)


class Relay(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def do_POST(self):
        status = 400
        try:
            size = int(self.headers.get("Content-Length",0))
            secret = self.headers.get("X-StorySpark-Secret","")
            if self.path == "/failure" and 0 < size <= 65536 and len(secret)>=16:
                data = json.loads(self.rfile.read(size))
                with closing(sqlite3.connect(DB,uri=True,timeout=1)) as db:
                    status = self.server.monitor.deliver(db,int(data["execution_id"]),secret,data)
        except Exception as exc:
            log.warning("Relay pending retry (%s)",type(exc).__name__)
            status = 503
        self.send_response(status)
        self.end_headers()


class Server(HTTPServer):
    def get_request(self):
        conn, addr = super().get_request()
        conn.settimeout(3)
        return conn,addr


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    server = Server(("127.0.0.1",8097), Relay)
    server.monitor = Monitor(sqlite3.connect("/state/receipts.db"),int(os.environ["FIRST_EXECUTION"]))
    server.timeout = 2
    log.info("Status monitor ready")
    while True:
        server.handle_request()
        try:
            with closing(sqlite3.connect(DB,uri=True,timeout=1)) as db:
                server.monitor.scan(db)
        except sqlite3.Error as exc:
            log.warning("History unavailable (%s)",type(exc).__name__)
        else:
            open("/tmp/healthy","w").close()
