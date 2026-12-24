"""Private heartbeat and queue notification shared by the cloud API and worker."""
import json
import time
import uuid

PREFIX = "lernova/control/"


def _storage():
    from . import cloud_media
    return cloud_media.client(), cloud_media.bucket


def _put(name, body):
    client, bucket = _storage()
    client.put_object(Bucket=bucket, Key=PREFIX + name, Body=json.dumps(body).encode(),
                      ContentType="application/json", CacheControl="no-store")


def heartbeat():
    _put("worker.json", {"at": time.time()})


def ready():
    try:
        client, bucket = _storage()
        with client.get_object(Bucket=bucket, Key=PREFIX+"worker.json")["Body"] as stream:
            age = time.time() - float(json.load(stream)["at"])
            return -10 <= age < 75
    except Exception:
        return False


def notify():
    _put("queue.json", {"id": str(uuid.uuid4())})


def queue_version():
    from botocore.exceptions import ClientError
    client, bucket = _storage()
    try:
        return client.head_object(Bucket=bucket, Key=PREFIX+"queue.json")["ETag"]
    except ClientError as exc:
        if exc.response.get("Error", {}).get("Code") in {"404", "NoSuchKey", "NotFound"}:
            return None
        raise
