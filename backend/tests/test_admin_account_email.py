import unittest
from datetime import datetime, timezone
from unittest.mock import MagicMock, PropertyMock, patch

from app.config import Settings, settings
from app.emailer import EmailDeliveryError, send_admin_account_change_email, send_otp_email


class AdminAccountEmailTests(unittest.TestCase):
    def assert_inline_logo(self, message):
        rich = message.get_body(preferencelist=("html",))
        self.assertIn("cid:lernova-logo", rich.get_content())
        logos = [part for part in message.walk() if part.get_content_type() == "image/png"]
        self.assertEqual(len(logos), 1)
        self.assertEqual(logos[0]["Content-ID"], "<lernova-logo>")
        self.assertEqual(logos[0].get_content_disposition(), "inline")
        self.assertEqual(logos[0].get_filename(), "lernova-logo.png")

    @patch("app.emailer._deliver_message")
    def test_security_email_names_changes_utc_time_and_never_contains_a_password(self, deliver):
        send_admin_account_change_email(
            "previous@example.com",
            "Learner",
            [
                "Email address changed from previous@example.com to next@example.com.",
                "Password changed by an administrator. The new password is not included.",
            ],
            datetime(2026, 3, 5, 12, 30, tzinfo=timezone.utc),
        )
        message = deliver.call_args.args[0]
        plain = message.get_body(preferencelist=("plain",)).get_content()
        rich = message.get_body(preferencelist=("html",)).get_content()
        for content in (plain, rich):
            self.assertIn("administrator", content.lower())
            self.assertIn("Email address changed", content)
            self.assertIn("Password changed", content)
            self.assertIn("2026-03-05 12:30 UTC", content)
            self.assertNotIn("actual-password", content)
        self.assert_inline_logo(message)
        self.assertEqual(message["To"], "previous@example.com")
        self.assertIn("security", message["Subject"].lower())

    @patch("app.emailer._deliver_message")
    @patch.object(Settings, "smtp_configured", new_callable=PropertyMock, return_value=True)
    def test_otp_email_embeds_the_shared_logo(self, configured, deliver):
        send_otp_email("learner@example.com", "Learner", "123456", "register")
        self.assert_inline_logo(deliver.call_args.args[0])

    @patch("app.emailer._deliver_message", side_effect=EmailDeliveryError("SMTPUnavailable"))
    def test_delivery_errors_are_not_hidden(self, deliver):
        with self.assertRaises(EmailDeliveryError):
            send_admin_account_change_email(
                "learner@example.com", "Learner", ["Name changed by an administrator."],
                datetime.now(timezone.utc),
            )
        deliver.assert_called_once()

    @patch("app.emailer.smtplib.SMTP")
    @patch.object(Settings, "smtp_configured", new_callable=PropertyMock, return_value=True)
    def test_configured_transport_delivers_the_composed_message(self, configured, smtp_factory):
        smtp = MagicMock()
        smtp.__enter__.return_value = smtp
        smtp_factory.return_value = smtp
        with (
            patch.object(settings, "smtp_host", "smtp.test"),
            patch.object(settings, "smtp_username", "qa-user"),
            patch.object(settings, "smtp_password", "not-a-real-password"),
            patch.object(settings, "smtp_from_email", "no-reply@example.test"),
            patch.object(settings, "smtp_from_name", "Lernova AI"),
            patch.object(settings, "smtp_port", 587),
        ):
            send_admin_account_change_email(
                "learner@example.test", "Learner", ["Name changed by an administrator."],
                datetime.now(timezone.utc),
            )
        smtp.starttls.assert_called_once()
        smtp.login.assert_called_once_with("qa-user", "not-a-real-password")
        smtp.send_message.assert_called_once()
        self.assertEqual(smtp.send_message.call_args.args[0]["To"], "learner@example.test")


if __name__ == "__main__":
    unittest.main()
