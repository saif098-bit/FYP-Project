"""Verify admin contracts against a disposable PostgreSQL schema and real HTTP server."""
import base64
import contextlib
import copy
import http.cookiejar
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import uuid
from datetime import timedelta
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPCookieProcessor, Request, build_opener

import psycopg2
from dotenv import dotenv_values
from sqlalchemy.engine import make_url


ADMIN = 'portal-admin@example.com'
READER = 'portal-reader@example.com'
PASSWORD = os.environ['STORYSPARK_TEST_PASSWORD']
LIVE_ENV = Path(sys.argv[1]).resolve(strict=True)
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 18857
ORIGIN = f'http://127.0.0.1:{PORT}'
DATA = Path.cwd().parent / 'qa-media'


class Client:
    def __init__(self):
        self.cookie = http.cookiejar.CookieJar()
        self.opener = build_opener(HTTPCookieProcessor(self.cookie))

    def call(self, path, status=200, method='GET', body=None, csrf=True, raw=False, headers=None):
        request_headers = {'Content-Type': 'application/json'}
        if csrf:
            request_headers['X-Requested-With'] = 'StorySpark'
        request_headers.update(headers or {})
        request = Request(ORIGIN + '/api' + path, method=method, headers=request_headers,
                          data=json.dumps(body).encode() if body is not None else None)
        try:
            response = self.opener.open(request, timeout=15)
        except HTTPError as error:
            response = error
        with response:
            body = response.read()
            assert response.status == status, (path, response.status, body[:320])
            if raw:
                return body, response.headers
            return json.loads(body)

    def login(self, email, status=200):
        return self.call('/auth/login', status, 'POST', {'email': email, 'password': PASSWORD})


def wait_ready(url):
    for _ in range(100):
        try:
            with build_opener().open(url, timeout=1) as response:
                if response.status == 200:
                    return
        except (URLError, TimeoutError):
            time.sleep(.15)
    raise RuntimeError('The QA website did not start')


def seed():
    from app.database import SessionLocal
    from app.generation_models import GenerationJob, JobEvent, StoryAsset
    from app.models import ActivityResult, User, Story, utcnow
    from app.security import hash_password

    now = utcnow()
    with SessionLocal.begin() as db:
        users = {email: User(name=name, email=email, password_hash=hash_password(PASSWORD),
                             is_verified=verified, verified_at=now if verified else None)
                 for email, name, verified in ((ADMIN, 'Portal Admin', True), (READER, 'Portal Reader', True),
                                              ('portal-pending@example.com', 'Portal Pending', False))}
        db.add_all(users.values())
        db.flush()
        owner = users[READER]
        story = Story(user_id=owner.id, title='Library Test Story', topic='Sharing books', age_group='5-7',
                      learning_objectives=['Return borrowed books.'], status='completed')
        db.add(story)
        db.flush()
        save = GenerationJob(story_id=story.id, user_id=owner.id, status='completed', finished_at=now,
            result={'content': {'characters': [{'name': 'Reader'}], 'scenes': [{'scene_number': 1, 'text': 'Returns the book.'}],
                'quiz': {'version': 1, 'activities': [{'kind': 'reflect', 'prompt': 'How can you help?', 'feedback': 'Share a book.'}]}}})
        fail = GenerationJob(story_id=story.id, user_id=owner.id, status='failed', finished_at=now,
                             n8n_execution_id='321', error_stage='images', error_code='n8n_execution_failed',
                             error_message='429 bearer test-fixture-secret', stage_state={'images': 'started'})
        db.add_all((save, fail))
        db.flush()
        asset_dir = DATA / str(story.id)
        asset_dir.mkdir(parents=True)
        for index, (kind, name, media, data) in enumerate((('video', 'test.mp4', 'video/mp4', b'qa-video-file'),
                ('comic_page', 'page.jpg', 'image/jpeg', b'\xff\xd8\xff\xd9'), ('scene_image', 'scene.png', 'image/png',
                    base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/X1sAAAAASUVORK5CYII=')))):
            path = asset_dir / name
            path.write_bytes(data)
            db.add(StoryAsset(job_id=save.id, story_id=story.id, user_id=owner.id, kind=kind, page_index=1 if index else 0,
                              size_bytes=len(data), content_type=media, rel_path=path.relative_to(DATA).as_posix()))
        db.add(JobEvent(job_id=fail.id, attempt=1, stage='images', state='started', message='test-fixture-secret'))
        db.add(ActivityResult(story_id=story.id, attempt=uuid.uuid4(), position=1, learner='isolated fixture',
                              prompt='How can you help?', objective='Return borrowed books.', outcome='independent'))
        return owner.id, story.id, fail.id


def verify(owner_id, story_id, job_id, mailbox):
    from app.admin_models import AdminAccountNotification
    from app.database import SessionLocal
    from app.generation_models import GenerationJob
    from app.models import OtpCode, User, utcnow
    from app.security import create_token, password_fingerprint, verify_password
    from app.tools_admin import grant_admin
    from sqlalchemy import delete, select
    from unittest.mock import patch

    notification_file = mailbox.with_suffix('.notifications.jsonl')

    def captured_notifications():
        if not notification_file.exists():
            return []
        return [json.loads(line) for line in notification_file.read_text(encoding='utf-8').splitlines()]

    guest = Client()
    guest.call('/admin/overview', 401)
    reader = Client()
    assert reader.login(READER)['role'] == 'user'
    before = Client()
    before.login(ADMIN)
    assert grant_admin(ADMIN)
    assert not grant_admin(ADMIN)
    before.call('/admin/overview', 401)

    media_path = f'/admin/stories/{story_id}/media/video'
    endpoints = ('/overview', '/users', f'/users/{owner_id}', '/stories', f'/stories/{story_id}',
                 '/generations', f'/generations/{job_id}', '/analytics', '/logs', '/system', '/notifications')
    for suffix in endpoints:
        reader.call('/admin' + suffix, 403)
    reader.call(media_path, 403)
    reader.call(f'/admin/users/{owner_id}/status', 403, 'PUT', {'active': False})
    reader.call(f'/admin/users/{owner_id}', 403, 'PUT', {'name': 'Unauthorized edit', 'email': READER})
    reader.call(f'/admin/users/{owner_id}/password', 403, 'POST',
                {'password': 'Unauthorized-1', 'confirm_password': 'Unauthorized-1'})
    assert captured_notifications() == []
    admin = Client()
    assert admin.call('/auth/login', 200, 'POST', {'email': ADMIN, 'password': PASSWORD, 'remember_me': True})['requires_admin_code']
    code = mailbox.read_text(encoding='utf-8')
    assert re.fullmatch(r'[0-9]{6}', code)
    admin.call('/auth/me', 401)
    admin.call('/admin/overview', 401)
    guest.call('/auth/admin/verify', 401, 'POST', {'code': code})
    guest.call('/auth/admin/resend', 401, 'POST')
    admin.call('/auth/admin/verify', 403, 'POST', {'code': code}, csrf=False)
    admin.call('/auth/admin/verify', 400, 'POST', {'code': '000001' if code == '000000' else '000000'})
    admin.call('/auth/admin/resend', 429, 'POST')
    with SessionLocal.begin() as db:
        user = db.scalar(select(User).where(User.email == ADMIN))
        legacy_token = create_token(str(user.id), 'access', timedelta(hours=1),
                                    password_fingerprint(user.password_hash), session_version=user.session_version)
        otp = db.scalar(select(OtpCode).where(OtpCode.email == ADMIN, OtpCode.purpose == 'admin_login'))
        otp.expires_at = utcnow() - timedelta(seconds=1)
    guest.call('/admin/overview', 401, headers={'Cookie': f'storyspark_admin_qa={legacy_token}'})
    assert admin.call('/auth/admin/verify', 400, 'POST', {'code': code})['detail']['code'] == 'code_expired'
    admin.call('/auth/admin/resend', 200, 'POST')
    code = mailbox.read_text(encoding='utf-8')
    replay = Client()
    for cookie in admin.cookie:
        replay.cookie.set_cookie(copy.copy(cookie))
    identity = admin.call('/auth/admin/verify', 200, 'POST', {'code': code})
    assert identity['role'] == 'admin'
    replay.call('/auth/admin/verify', 400, 'POST', {'code': code})
    assert all(cookie.discard for cookie in admin.cookie)
    admin.call(f'/admin/users/{owner_id}', 403, 'PUT', {'name': 'Missing CSRF', 'email': READER}, csrf=False)
    admin.call(f'/admin/users/{owner_id}/password', 403, 'POST',
               {'password': 'Missing-Csrf-1', 'confirm_password': 'Missing-Csrf-1'}, csrf=False)
    admin.call(f'/admin/users/{uuid.uuid4()}', 404, 'PUT', {'name': 'Missing user', 'email': READER})
    admin.call(f'/admin/users/{owner_id}', 422, 'PUT', {'name': 'x', 'email': READER})
    admin.call(f'/admin/users/{owner_id}', 409, 'PUT', {'name': 'Portal Reader', 'email': ADMIN})
    admin.call(f"/admin/users/{identity['id']}", 409, 'PUT', {'name': 'Admin renamed', 'email': ADMIN})
    with SessionLocal.begin() as db:
        original_user = db.get(User, owner_id)
        original_password_hash = original_user.password_hash
        original_verified_at = original_user.verified_at
    failed_delivery = admin.call(f'/admin/users/{owner_id}', 200, 'PUT',
                                 {'name': 'Notification Failure User', 'email': READER})
    assert failed_delivery['notification']['status'] == 'failed'
    with SessionLocal.begin() as db:
        updated_user = db.get(User, owner_id)
        assert updated_user.name == 'Notification Failure User' and updated_user.email == READER
        assert updated_user.is_verified
        failed_notification = db.scalar(select(AdminAccountNotification).where(
            AdminAccountNotification.target_id == owner_id, AdminAccountNotification.delivery_status == 'failed'))
        assert failed_notification and failed_notification.failure_code == 'EmailDeliveryError'
    assert len(captured_notifications()) == 1
    updated = admin.call(f'/admin/users/{owner_id}', 200, 'PUT', {'name': 'Portal Reader', 'email': READER})
    assert updated['notification']['status'] == 'sent'
    no_op = admin.call(f'/admin/users/{owner_id}', 200, 'PUT', {'name': 'Portal Reader', 'email': READER})
    assert no_op['notification']['status'] == 'not_sent'
    assert len(captured_notifications()) == 2
    updated = admin.call(f'/admin/users/{owner_id}', 200, 'PUT',
                         {'name': 'Updated Portal Reader', 'email': 'updated-portal-reader@example.com'})
    assert updated['name'] == 'Updated Portal Reader' and updated['email'] == 'updated-portal-reader@example.com'
    assert updated['notification']['status'] == 'sent'
    assert 'password' not in updated and 'password_hash' not in updated
    messages = captured_notifications()
    assert len(messages) == 3 and messages[-1]['to'] == READER
    assert any('updated-portal-reader@example.com' in change for change in messages[-1]['changes'])
    assert messages[0]['to'] == READER and messages[1]['to'] == READER
    reader.call('/auth/me', 401)
    with SessionLocal.begin() as db:
        updated_user = db.get(User, owner_id)
        assert not updated_user.is_verified and updated_user.verified_at is None
    unverified_change = admin.call(f'/admin/users/{owner_id}', 200, 'PUT',
                                   {'name': 'Pending Reader', 'email': 'updated-portal-reader@example.com'})
    assert unverified_change['notification']['status'] == 'not_sent'
    assert len(captured_notifications()) == 3
    reader.call('/auth/login', 403, 'POST',
                {'email': 'updated-portal-reader@example.com', 'password': PASSWORD})
    assert reader.call('/auth/verify-email', 200, 'POST', {
        'email': 'updated-portal-reader@example.com', 'code': mailbox.read_text(encoding='utf-8')
    })['email'] == 'updated-portal-reader@example.com'
    reader.call('/auth/me')
    admin.call(f'/admin/users/{owner_id}/password', 422, 'POST',
               {'password': 'weak', 'confirm_password': 'weak'})
    admin.call(f'/admin/users/{owner_id}/password', 422, 'POST',
               {'password': 'Different-Reader-1', 'confirm_password': 'Different-Reader-2'})
    admin.call(f"/admin/users/{identity['id']}/password", 409, 'POST',
               {'password': 'Different-Admin-1', 'confirm_password': 'Different-Admin-1'})
    new_reader_password = 'New-Reader-' + uuid.uuid4().hex
    password_update = admin.call(f'/admin/users/{owner_id}/password', 200, 'POST',
                                 {'password': new_reader_password, 'confirm_password': new_reader_password})
    assert password_update['notification']['status'] == 'sent'
    assert new_reader_password not in json.dumps(captured_notifications())
    assert captured_notifications()[-1]['to'] == 'updated-portal-reader@example.com'
    reader.call('/auth/me', 401)
    with SessionLocal.begin() as db:
        updated_user = db.get(User, owner_id)
        assert updated_user.password_hash != new_reader_password
        assert verify_password(new_reader_password, updated_user.password_hash)
    reader.call('/auth/login', 401, 'POST',
                {'email': 'updated-portal-reader@example.com', 'password': PASSWORD})
    assert reader.login('updated-portal-reader@example.com', 401)['detail']['code'] == 'invalid_credentials'
    assert reader.call('/auth/login', 200, 'POST', {
        'email': 'updated-portal-reader@example.com', 'password': new_reader_password
    })['email'] == 'updated-portal-reader@example.com'
    reader.call('/auth/me')
    with SessionLocal.begin() as db:
        updated_user = db.get(User, owner_id)
        updated_user.email = READER
        updated_user.name = 'Portal Reader'
        updated_user.password_hash = original_password_hash
        updated_user.is_verified = True
        updated_user.verified_at = original_verified_at
        updated_user.session_version += 1
        db.execute(delete(OtpCode).where(OtpCode.email.in_((READER, 'updated-portal-reader@example.com'))))
    assert reader.login(READER)['email'] == READER
    reader.call('/auth/me')
    actions = {row['action'] for row in admin.call('/admin/logs')['items']}
    assert {'account_updated', 'password_reset', 'admin_granted'}.issubset(actions)
    status_path = f'/admin/users/{owner_id}/status'
    admin.call(status_path, 403, 'PUT', {'active': False}, csrf=False)
    admin.call(status_path, 422, 'PUT', {'active': True, 'role': 'admin'})
    admin.call(f"/admin/users/{identity['id']}/status", 409, 'PUT', {'active': False})
    deactivated = admin.call(status_path, 200, 'PUT', {'active': False})
    assert deactivated['status'] == 'inactive' and deactivated['notification']['status'] == 'sent'
    before_status_noop = len(captured_notifications())
    unchanged = admin.call(status_path, 200, 'PUT', {'active': False})
    assert unchanged['notification']['status'] == 'not_sent'
    assert len(captured_notifications()) == before_status_noop
    reader.call('/auth/me', 401)
    reader.login(READER, 403)
    activated = admin.call(status_path, 200, 'PUT', {'active': True})
    assert activated['status'] == 'active' and activated['notification']['status'] == 'sent'
    reader.call('/auth/me', 401)
    reader.login(READER)
    reader.call('/auth/me')
    with SessionLocal.begin() as db:
        pending_notification = AdminAccountNotification(
            target_id=owner_id,
            recipient_email=READER,
            changes=['A queued account detail was changed by an administrator.'],
            delivery_status='pending',
        )
        db.add(pending_notification)
    with patch('app.routers.admin.send_admin_account_change_email') as sender:
        from app.routers.admin import dispatch_pending_account_notifications
        dispatch_pending_account_notifications()
        sender.assert_called_once()
        assert sender.call_args.args[0:3] == (
            READER, 'Portal Reader',
            ['A queued account detail was changed by an administrator.'],
        )
        dispatch_pending_account_notifications()
        sender.assert_called_once()
    with SessionLocal.begin() as db:
        notifications = db.scalars(select(AdminAccountNotification).where(
            AdminAccountNotification.target_id == owner_id)).all()
        assert len(notifications) == 7
        assert [row.delivery_status for row in notifications].count('failed') == 1
        assert [row.delivery_status for row in notifications].count('sent') == 6
        assert all(new_reader_password not in json.dumps(row.changes) for row in notifications)
    assert all('password' not in field and 'token' not in field
               for field in admin.call(f'/admin/users/{owner_id}')['user'])
    messages = captured_notifications()
    assert len(messages) == 6
    assert [message['to'] for message in messages] == [
        READER, READER, READER, 'updated-portal-reader@example.com',
        READER, READER,
    ]
    assert new_reader_password not in json.dumps(messages)
    audit = admin.call('/admin/logs')
    assert audit['total'] == 8
    assert {row['action'] for row in audit['items']} == {
        'account_activated', 'account_deactivated', 'account_updated', 'password_reset', 'admin_granted'
    }
    print('Admin user-management checks passed: authorization, profile/email edit, re-verification, hashed password reset and session revocation.', flush=True)
    print('Account-change alerts passed: verified recipients, old-address email alert, SMTP success/failure, no-op deduplication, password privacy, status changes, and unchanged account updates on delivery failure.', flush=True)
    assert reader.call(f'/stories/{story_id}/experience')['assets']['video']
    assert reader.call(f'/stories/{story_id}/media/video', 206, headers={'Range': 'bytes=0-3'}, raw=True)[0] == b'qa-v'
    dashboard = admin.call('/admin/overview?days=7')
    assert dashboard['metrics'] == {'users': 3, 'active_users': 2, 'stories': 1, 'videos': 1, 'comics': 1, 'generations': 2, 'failed': 1}
    assert len(dashboard['trend']) == 7 and dashboard['trend'][-1]['users'] == 3
    assert dashboard['trend'][-1]['completed'] == dashboard['trend'][-1]['failed'] == 1
    assert admin.call('/admin/users?status=unverified&size=1')['total'] == 1
    assert admin.call('/admin/users?size=1&page=2')['total'] == 3
    assert admin.call('/admin/users?q=portal-reader')['items'][0]['id'] == str(owner_id)
    account = admin.call(f'/admin/users/{owner_id}')
    assert account['story_counts'] == {'completed': 1}
    assert account['job_counts'] == {'completed': 1, 'failed': 1}
    assert admin.call(f'/admin/generations?user_id={owner_id}')['total'] == 2
    assert admin.call(f"/admin/generations?user_id={identity['id']}")['total'] == 0
    reader.call(f'/admin/generations?user_id={owner_id}', 403)
    assert admin.call('/admin/users?q=%25')['total'] == 0
    assert admin.call('/admin/stories?q=Library&topic=sharing&age=5-7&owner=portal-reader')['total'] == 1
    assert admin.call('/admin/stories?start=2026-07-02&end=2026-07-01', 422)['detail']['code'] == 'invalid_date_range'
    assert admin.call(f'/admin/stories/{story_id}')['content']['scenes'][0]['scene_number'] == 1
    assert admin.call(media_path, 206, headers={'Range': 'bytes=0-3'}, raw=True)[1]['Cache-Control'] == 'no-store'
    assert admin.call('/admin/generations?stage=images&status=failed&q=321')['total'] == 1
    failure = admin.call(f'/admin/generations/{job_id}')
    assert failure['job']['error']['message'] == 'A provider reported a request limit.'
    assert len(failure['events']) == 1 and 'test-fixture-secret' not in json.dumps(failure)
    with SessionLocal.begin() as db:
        job = db.get(GenerationJob, job_id)
        job.error_stage = 'script'
        job.error_message = 'Step "Verify All Scenes Generated" failed: confidence too low'
    failure = admin.call(f'/admin/generations/{job_id}')['job']['error']
    assert failure['stage'] == 'images' and 'Verify All Scenes Generated' in failure['message']
    assert admin.call('/admin/logs?source=workflow')['total'] == 1
    assert admin.call('/admin/analytics')['objectives'] == [{'label': 'Return borrowed books.', 'count': 1}]
    assert admin.call('/admin/analytics')['quiz_stories'] == 1
    assert admin.call('/admin/notifications')['count'] == 1
    assert admin.call('/admin/system')['database'] == 'ready'
    new_password = 'New-Admin-' + uuid.uuid4().hex
    change = {'current_password': PASSWORD, 'password': new_password, 'confirm_password': new_password}
    reader.call('/auth/admin/password', 403, 'PUT', change)
    admin.call('/auth/admin/password', 403, 'PUT', change, csrf=False)
    admin.call('/auth/admin/password', 400, 'PUT', {**change, 'current_password': new_password})
    other_session = Client()
    for cookie in admin.cookie:
        other_session.cookie.set_cookie(copy.copy(cookie))
    admin.call('/auth/admin/password', 200, 'PUT', change)
    admin.call('/admin/overview', 401)
    other_session.call('/admin/overview', 401)
    admin.login(ADMIN, 401)
    assert admin.call('/auth/login', 200, 'POST', {'email': ADMIN, 'password': new_password})['requires_admin_code']
    admin.call('/auth/admin/verify', 200, 'POST', {'code': mailbox.read_text(encoding='utf-8')})
    assert admin.call('/admin/logs')['items'][0]['action'] == 'password_changed'
    admin.call('/auth/logout', 200, 'POST')
    admin.call('/admin/overview', 401)
    print('Admin HTTP checks passed: bootstrap, RBAC, CSRF, account edits, password reset, revocation, filters, analytics, protected media and audit.', flush=True)
    print('Admin email and password checks passed: password-only denial, old cookie denial, expiry, resend, single-use code, password update and session revocation.', flush=True)


def verify_new_admin(mailbox):
    from app.tools_admin import create_admin

    email = 'qa-new-admin@example.com'
    initial_password = 'First-Admin-' + uuid.uuid4().hex
    owner_password = 'Owner-Chosen-' + uuid.uuid4().hex
    create_admin(email, 'New Portal Admin', initial_password)
    client = Client()
    client.call('/auth/register', 409, 'POST', {'name': 'Other Name', 'email': email,
                'password': PASSWORD, 'confirm_password': PASSWORD})
    client.call('/auth/verify-email', 400, 'POST', {'email': email, 'code': '123456'})
    client.call('/auth/forgot-password', 200, 'POST', {'email': email})
    setup_code = mailbox.read_text(encoding='utf-8')
    reset = client.call('/auth/verify-reset-code', 200, 'POST', {'email': email, 'code': setup_code})
    password_setup = {**reset, 'password': owner_password, 'confirm_password': owner_password}
    client.call('/auth/reset-password', 200, 'POST', password_setup)
    client.call('/auth/me', 401)
    client.call('/auth/reset-password', 400, 'POST', password_setup)
    client.call('/auth/login', 401, 'POST', {'email': email, 'password': initial_password})
    assert client.call('/auth/login', 200, 'POST', {'email': email, 'password': owner_password})['requires_admin_code']
    client.call('/admin/overview', 401)
    assert client.call('/auth/admin/verify', 200, 'POST', {'code': mailbox.read_text(encoding='utf-8')})['role'] == 'admin'
    client.call('/admin/overview')
    print('Invited administrator set a new password by email and then passed a separate login code. Public registration could not overwrite the account.', flush=True)


def verify_registration(mailbox):
    client = Client()
    email = 'portal-signup@example.com'
    client.call('/auth/register', 201, 'POST', {
        'name': 'Portal Signup', 'email': email, 'password': PASSWORD, 'confirm_password': PASSWORD, 'role': 'admin',
    })
    client.call('/auth/me', 401)
    code = mailbox.read_text(encoding='utf-8')
    user = client.call('/auth/verify-email', 200, 'POST', {'email': email, 'code': code})
    assert user['role'] == 'user'
    client.call('/admin/overview', 403)
    client.call('/auth/logout', 200, 'POST')
    assert client.login(email)['role'] == 'user'
    print('Registration, OTP verification, and regular login passed with a local test email transport.', flush=True)


def main():
    source = dotenv_values(LIVE_ENV)
    url = make_url(source['DATABASE_URL'])
    schema = 'storyspark_admin_qa_' + uuid.uuid4().hex[:12]
    assert re.fullmatch(r'storyspark_admin_qa_[a-f0-9]{12}', schema)
    settings = dict(host=url.host, port=url.port, dbname=url.database, user=url.username, password=url.password)
    connection = psycopg2.connect(**settings)
    connection.autocommit = True
    cursor = connection.cursor()
    from psycopg2.sql import SQL, Identifier

    cursor.execute(SQL('CREATE SCHEMA {}').format(Identifier(schema)))
    try:
        cursor.execute(SQL('''CREATE TABLE {}.users (
            id uuid PRIMARY KEY, name varchar(80) NOT NULL, email varchar(254) UNIQUE NOT NULL,
            password_hash varchar(255) NOT NULL, is_verified boolean NOT NULL,
            created_at timestamptz NOT NULL, verified_at timestamptz)''').format(Identifier(schema)))
        test_url = url.update_query_dict({'options': f'-csearch_path={schema}'}).render_as_string(hide_password=False)
        os.environ.update(DATABASE_URL=test_url, SECRET_KEY=uuid.uuid4().hex + uuid.uuid4().hex,
                          MEDIA_DIR=str(DATA), SMTP_HOST='test.invalid', SMTP_USERNAME='test@example.com',
                          SMTP_PASSWORD='test-transport-only', SMTP_FROM_EMAIL='test@example.com',
                          N8N_WEBHOOK_URL='', N8N_CALLBACK_SECRET='',
                          COOKIE_NAME='storyspark_admin_qa')
        server = """
import sys
import json
from pathlib import Path
import uvicorn
from app import emailer, otp
from app.routers import admin

def store_test_code(email, name, code, purpose):
    Path(sys.argv[2]).write_text(code, encoding='utf-8')

def store_account_notification(email, name, changes, changed_at):
    message = {'to': email, 'name': name, 'changes': changes, 'changed_at': changed_at.isoformat()}
    with Path(sys.argv[2]).with_suffix('.notifications.jsonl').open('a', encoding='utf-8') as output:
        output.write(json.dumps(message) + '\\n')
    if any(' to Notification Failure User.' in change for change in changes):
        raise emailer.EmailDeliveryError('QA simulated SMTP failure')

otp.send_otp_email = store_test_code
admin.send_admin_account_change_email = store_account_notification
uvicorn.run('website:app', host='127.0.0.1', port=int(sys.argv[1]))
"""
        with tempfile.TemporaryDirectory() as temporary, (DATA.parent / 'admin-qa-server.log').open('w', encoding='utf-8') as log:
            mailbox = Path(temporary) / 'otp'
            cmd = [sys.executable, '-c', server, str(PORT), str(mailbox)]
            process = subprocess.Popen(cmd, stdout=log, stderr=subprocess.STDOUT)
            try:
                wait_ready(ORIGIN + '/api/health')
                cursor.execute('SELECT column_name FROM information_schema.columns WHERE table_schema=%s AND table_name=%s', (schema, 'users'))
                assert {'role', 'is_active', 'session_version', 'last_login_at'}.issubset({row[0] for row in cursor.fetchall()})
                verify(*seed(), mailbox)
                verify_registration(mailbox)
                verify_new_admin(mailbox)
                if os.environ.get('STORYSPARK_QA_BROWSER') == '1':
                    from app.tools_admin import create_admin
                    create_admin('qa-portal-browser@example.com', 'Portal Browser QA', PASSWORD)
                    (DATA.parent / 'qa-browser-session.json').write_text(
                        json.dumps(dict(password=PASSWORD, mailbox=str(mailbox))), encoding='utf-8')
                    print(f'QA site available at {ORIGIN}/admin/sign-in. Press Enter after browser testing.', flush=True)
                    with contextlib.suppress(EOFError):
                        input()
                    (DATA.parent / 'qa-browser-session.json').unlink(missing_ok=True)
            finally:
                process.terminate()
                process.wait(timeout=15)
    finally:
        cursor.execute(SQL('DROP SCHEMA {} CASCADE').format(Identifier(schema)))
        connection.close()


if __name__ == '__main__':
    main()
