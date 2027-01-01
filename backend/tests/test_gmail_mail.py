import io
import unittest
from email.message import EmailMessage
from unittest.mock import Mock, patch
from urllib.error import HTTPError

from app import gmail_mail, otp
from app.emailer import EmailConfigurationError, EmailDeliveryError


def rejection(url, status, payload=b"{}", headers=None):
    return HTTPError(url, status, "Gmail response", headers or {}, io.BytesIO(payload))


class GmailDeliveryTest(unittest.TestCase):
    def setUp(self):
        self.message = EmailMessage()
        self.message.set_content("A test email")
        request = patch.object(gmail_mail, "urlopen")
        pause = patch.object(gmail_mail.time, "sleep")
        self.urlopen = request.start()
        self.sleep = pause.start()
        self.addCleanup(request.stop)
        self.addCleanup(pause.stop)

    def test_refresh_rejection_needs_reauthorization_and_is_not_retried(self):
        self.urlopen.side_effect = rejection(
            gmail_mail.OAUTH_URL, 400, b'{"error":"invalid_grant","error_description":"private detail"}'
        )
        with self.assertLogs(gmail_mail.log, level="ERROR") as logs:
            with self.assertRaises(EmailConfigurationError):
                gmail_mail.deliver(self.message)
        self.assertIn("invalid_grant", logs.output[0])
        self.assertNotIn("private detail", logs.output[0])
        self.urlopen.assert_called_once()
        self.sleep.assert_not_called()

    def test_reauthorization_failure_rolls_back_the_unsent_code(self):
        database = Mock()
        database.scalar.return_value = None
        with (
            patch.object(otp, "settings", Mock(smtp_configured=True, otp_ttl_minutes=10)),
            patch.object(otp, "send_otp_email", side_effect=EmailConfigurationError),
        ):
            with self.assertRaises(otp.OtpError) as failure:
                otp.issue_otp(database, "qa@example.org", "QA", "admin_login")
        self.assertEqual(failure.exception.code, "email_unavailable")
        database.rollback.assert_called_once()
        database.commit.assert_not_called()

    def test_refresh_retries_once_and_send_reuses_payload_after_rate_limit(self):
        self.urlopen.side_effect = [
            rejection(gmail_mail.OAUTH_URL, 503),
            io.BytesIO(b'{"access_token":"test"}'),
            rejection(gmail_mail.SEND_URL, 429, headers={"Retry-After": "2"}),
            io.BytesIO(b'{"id":"accepted"}'),
        ]
        gmail_mail.deliver(self.message)
        first, second = [call.args[0] for call in self.urlopen.call_args_list[-2:]]
        self.assertEqual(first.data, second.data)
        self.assertEqual([call.args[0] for call in self.sleep.call_args_list], [1, 2])

    def test_long_rate_limit_does_not_retry_early(self):
        self.urlopen.side_effect = [
            io.BytesIO(b'{"access_token":"test"}'),
            rejection(gmail_mail.SEND_URL, 429, headers={"Retry-After": "60"}),
        ]
        with self.assertRaises(EmailDeliveryError):
            gmail_mail.deliver(self.message)
        self.assertEqual(self.urlopen.call_count, 2)
        self.sleep.assert_not_called()

    def test_ambiguous_submit_failures_are_not_replayed(self):
        for error in (TimeoutError(), rejection(gmail_mail.SEND_URL, 503)):
            with self.subTest(error=type(error).__name__):
                self.urlopen.reset_mock()
                self.urlopen.side_effect = [io.BytesIO(b'{"access_token":"test"}'), error]
                with self.assertRaises(EmailDeliveryError):
                    gmail_mail.deliver(self.message)
                self.assertEqual(self.urlopen.call_count, 2)
        self.sleep.assert_not_called()
