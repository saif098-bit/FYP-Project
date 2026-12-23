from datetime import timedelta
from app.security import create_token, decode_token, hash_otp, hash_password, verify_password

password = "synthetic-passphrase"
encoded = hash_password(password)
assert encoded != password and verify_password(password, encoded)
assert not verify_password("wrong", encoded)
email = "learner@example.org"
assert hash_otp(email, "reset", "345678") != hash_otp(email, "register", "345678")
token = create_token("test", "session", timedelta(minutes=1), "test-only")
assert decode_token(token, "session")["sub"] == "test"
assert decode_token(token, "reset") is None
expired = create_token("test", "session", timedelta(minutes=-1), "test-only")
assert decode_token(expired, "session") is None

