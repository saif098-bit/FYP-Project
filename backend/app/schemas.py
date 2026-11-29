import re
import uuid
from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

Email = Annotated[EmailStr, AfterValidator(lambda v: v.strip().lower())]


def validate_password_strength(pw: str) -> str:
    if len(pw) < 8:
        raise ValueError("Password must be at least 8 characters.")
    if len(pw.encode("utf-8")) > 72:
        raise ValueError("Password is too long (max 72 bytes).")
    if not re.search(r"[a-z]", pw) or not re.search(r"[A-Z]", pw):
        raise ValueError("Use both uppercase and lowercase letters.")
    if not re.search(r"\d", pw):
        raise ValueError("Include at least one number.")
    return pw


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: Email
    password: str
    confirm_password: str

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        v = " ".join(v.split())
        if len(v) < 2:
            raise ValueError("Please enter your name.")
        return v

    @field_validator("password")
    @classmethod
    def _pw(cls, v: str) -> str:
        return validate_password_strength(v)

    @model_validator(mode="after")
    def _match(self):
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class EmailIn(BaseModel):
    email: Email


class VerifyCodeIn(BaseModel):
    email: Email
    code: str = Field(pattern=r"^\d{6}$")


class LoginIn(BaseModel):
    email: Email
    password: str = Field(min_length=1, max_length=200)
    remember_me: bool = False


class ResetPasswordIn(BaseModel):
    reset_token: str
    password: str
    confirm_password: str

    @field_validator("password")
    @classmethod
    def _pw(cls, v: str) -> str:
        return validate_password_strength(v)

    @model_validator(mode="after")
    def _match(self):
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    name: str
    email: str
    created_at: datetime


class OtpSentOut(BaseModel):
    message: str
    email: str
    cooldown_seconds: int
    expires_in_seconds: int


class ResetTokenOut(BaseModel):
    reset_token: str


class MessageOut(BaseModel):
    message: str
