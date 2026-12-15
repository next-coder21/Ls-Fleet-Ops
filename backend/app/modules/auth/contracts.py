from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, SecretStr, field_validator


class Login(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(min_length=3, max_length=254)
    password: SecretStr = Field(min_length=1, max_length=1024)
    organization_slug: str | None = Field(default=None, max_length=100)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower() if isinstance(value, str) else value


class SwitchTenant(BaseModel):
    organization_id: UUID


class User(BaseModel):
    id: UUID
    email: str
    display_name: str


class Organization(BaseModel):
    id: UUID
    slug: str
    name: str
    timezone: str
    units: str
    gps_stale_seconds: int


class Membership(BaseModel):
    organization_id: UUID
    slug: str
    name: str


class AuthFailure(BaseModel):
    code: str
    message: str
    correlation_id: UUID


class TenantSelection(AuthFailure):
    memberships: list[Membership]


class Session(BaseModel):
    user: User
    organization: Organization
    membership_id: UUID
    role_codes: list[str]
    permissions: list[str]
    memberships: list[Membership]
    expires_at: datetime
