"""Authorize or create a Lernova AI administrator from the server shell."""
import argparse
import getpass
import secrets
import warnings

from pydantic import TypeAdapter
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from .admin_models import AdminAudit, migrate_admin_schema
from .config import settings
from .database import SessionLocal, engine
from .models import User
from .schemas import Email, validate_password_strength
from .security import hash_password


def grant_admin(email: str) -> bool:
    with SessionLocal.begin() as db:
        user = db.scalar(select(User).where(User.email == email.strip().lower()).with_for_update())
        if not user or not user.is_verified or not user.is_active:
            raise ValueError("Use an existing, verified and enabled Lernova AI account.")
        if user.role == "admin":
            return False
        user.role = "admin"
        user.session_version += 1
        db.add(AdminAudit(target_id=user.id, action="admin_granted"))
        return True


def create_admin(email: str, name: str, password: str) -> None:
    email = TypeAdapter(Email).validate_python(email)
    name = name.strip()
    if not 2 <= len(name) <= 80:
        raise ValueError("Enter a name between 2 and 80 characters.")
    password_hash = hash_password(validate_password_strength(password))
    try:
        with SessionLocal.begin() as db:
            user = User(email=email, name=name, password_hash=password_hash, role="admin")
            db.add(user)
            db.flush()
            db.add(AdminAudit(target_id=user.id, action="admin_created"))
    except IntegrityError as error:
        raise ValueError("This email already has a Lernova AI account. Authorize the existing verified account instead.") from error


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("email", help="Email of the Lernova AI administrator")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--create", action="store_true", help="Create a new account using a hidden password prompt")
    mode.add_argument("--invite", action="store_true", help="Create an account whose owner sets their password by email")
    parser.add_argument("--name", default="Administrator", help="Display name for a new account")
    args = parser.parse_args()
    migrate_admin_schema(engine)
    AdminAudit.__table__.create(engine, checkfirst=True)
    try:
        if args.invite or args.create:
            if not settings.smtp_configured:
                raise ValueError("Configure Lernova AI email delivery before creating an administrator.")
            if args.invite:
                create_admin(args.email, args.name, f"Admin1-{secrets.token_urlsafe(32)}")
                print("Administrator created. The account owner can choose a password using Forgot password.")
                return
            with warnings.catch_warnings():
                warnings.simplefilter("error", getpass.GetPassWarning)
                password = getpass.getpass("New administrator password: ")
                if password != getpass.getpass("Confirm administrator password: "):
                    raise ValueError("Passwords do not match.")
            create_admin(args.email, args.name, password)
            print("Administrator created. Sign in and verify the code sent to the account email.")
            return
        changed = grant_admin(args.email)
    except (getpass.GetPassWarning, EOFError):
        parser.error("Use an interactive terminal with hidden password input.")
    except ValueError as error:
        parser.error(str(error))
    print("Administrator authorized. Sign in again." if changed else "The account already has administrator access.")


if __name__ == "__main__":
    main()
