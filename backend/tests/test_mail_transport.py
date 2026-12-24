import smtplib
import unittest
from email.message import EmailMessage
from unittest.mock import MagicMock, patch
from app import emailer


class MailTransportTest(unittest.TestCase):
    def setUp(self):
        self.msg = EmailMessage()
        self.msg["To"] = "qa@example.org"
        self.msg.set_content("delivery test")
        for key, value in {
            "smtp_host":"smtp.gmail.com","smtp_port":587,"smtp_username":"qa",
            "smtp_password":"fake","smtp_from_email":"sender@example.org"
        }.items():
            item = patch.object(emailer.settings,key,value)
            item.start()
            self.addCleanup(item.stop)
        for attr in ("_StartTLS","_ImplicitTLS","time"):
            item = patch.object(emailer,attr)
            setattr(self,attr,item.start())
            self.addCleanup(item.stop)
        self.conn = self._StartTLS.return_value.__enter__.return_value
        self.second = self._ImplicitTLS.return_value.__enter__.return_value

    def test_connect_timeout_switches_to_465(self):
        self._StartTLS.side_effect = TimeoutError()
        emailer._deliver_message(self.msg)
        self.assertEqual(self._ImplicitTLS.call_args.args[1],465)
        self.second.send_message.assert_called_once_with(self.msg)

    def test_auth_rejection_stops(self):
        self.conn.login.side_effect = smtplib.SMTPAuthenticationError(535,b"denied")
        with self.assertRaises(emailer.EmailDeliveryError):
            emailer._deliver_message(self.msg)
        self._ImplicitTLS.assert_not_called()

    def test_explicit_temporary_rejection_reuses_message(self):
        self.conn.send_message.side_effect = smtplib.SMTPDataError(451,b"unavailable")
        emailer._deliver_message(self.msg)
        self.second.send_message.assert_called_once_with(self.msg)

    def test_ambiguous_timeout_does_not_resend(self):
        self.conn.send_message.side_effect = TimeoutError()
        with self.assertRaises(emailer.EmailDeliveryError):
            emailer._deliver_message(self.msg)
        self._ImplicitTLS.assert_not_called()

    def test_disconnect_after_acceptance_keeps_code(self):
        self._StartTLS.return_value.__exit__.side_effect = smtplib.SMTPServerDisconnected("QUIT")
        emailer._deliver_message(self.msg)
        self.conn.send_message.assert_called_once()
        self._ImplicitTLS.assert_not_called()

    def test_ipv6_unreachable_tries_ipv4(self):
        import socket
        first,second = MagicMock(), MagicMock()
        first.connect.side_effect = OSError(101,"unreachable")
        addresses=[(socket.AF_INET,1,6,"",("127.0.0.1",587)),(socket.AF_INET6,1,6,"",("::1",587,0,0))]
        with patch.object(socket,"getaddrinfo",return_value=addresses), patch.object(socket,"socket",side_effect=[first,second]):
            self.assertIs(emailer._DualStack()._get_socket("smtp.gmail.com",587,10),second)
            first.close.assert_called_once()
            second.connect.assert_called_once_with(("127.0.0.1",587))
