from functools import lru_cache
from hmac import compare_digest
from urllib.parse import urlsplit
from uuid import uuid4

from fastapi import APIRouter, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from psycopg import OperationalError, ProgrammingError
from redis import Redis
from redis.exceptions import RedisError

from app.core.config import get_settings
from app.modules.auth.contracts import AuthFailure, Login, Membership, Session, SwitchTenant, TenantSelection
from app.modules.auth.database import database
from app.modules.auth.security import digest, dummy_hash, verify_password
from app.modules.auth.sessions import (
    active_session,
    issue_session,
    memberships,
    revoke,
    session_payload,
)

SESSION_COOKIE = "fleet_session"
CSRF_COOKIE = "fleet_csrf"


class AuthError(Exception):
    def __init__(self, status, code, message, *, choices=None, headers=None):
        self.status = status
        self.code = code
        self.message = message
        self.choices = choices
        self.headers = headers or {}


class AuthRoute(APIRoute):
    unavailable_message = "Sign-in service is temporarily unavailable."

    def get_route_handler(self):
        handle = super().get_route_handler()

        async def auth_handler(request):
            try:
                response = await handle(request)
                response.headers["Cache-Control"] = "no-store"
                response.headers["X-Correlation-ID"] = str(uuid4())
                return response
            except RequestValidationError:
                error = AuthError(422, "INVALID_INPUT", "Check the submitted fields.")
            except (OperationalError, ProgrammingError, RedisError):
                error = AuthError(503, "SERVICE_UNAVAILABLE", self.unavailable_message)
            except AuthError as exc:
                error = exc

            correlation_id = str(uuid4())
            payload = {"code": error.code, "message": error.message, "correlation_id": correlation_id}
            if error.choices is not None:
                payload["memberships"] = [
                    Membership.model_validate(choice).model_dump(mode="json") for choice in error.choices
                ]
            return JSONResponse(payload, status_code=error.status,
                                headers={**error.headers, "Cache-Control": "no-store",
                                         "X-Correlation-ID": correlation_id})

        return auth_handler


router = APIRouter(prefix="/auth", tags=["auth"], route_class=AuthRoute, responses={
    401: {"model": AuthFailure},
    503: {"model": AuthFailure},
})


@lru_cache
def limiter():
    return Redis.from_url(get_settings().valkey_url, socket_connect_timeout=2, socket_timeout=2)


def check_login_rate(request, email):
    address = request.client.host if request.client else "unknown"
    with limiter().pipeline(transaction=True) as pipe:
        for category, value in (("ip", address), ("account", f"{address}:{email}")):
            key = f"fleet:auth:login:{category}:{digest(value)}"
            pipe.incr(key)
            pipe.expire(key, 60, nx=True)
            pipe.ttl(key)
        counts = pipe.execute()
    for count, ttl, limit in ((counts[0], counts[2], 60), (counts[3], counts[5], 5)):
        if count > limit:
            raise AuthError(429, "RATE_LIMITED", "Too many sign-in attempts. Try again shortly.",
                            headers={"Retry-After": str(max(1, ttl))})


def require_origin(request):
    settings = get_settings()
    origin = request.headers.get("origin")
    configured = settings.auth_origin
    if settings.auth_local_demo:
        allowed = {configured} if configured else {
            "http://localhost:3000", "http://127.0.0.1:3000",
            "http://localhost:8000", "http://127.0.0.1:8000",
        }
        if (origin and origin in allowed and request.client
                and request.client.host in ("127.0.0.1", "::1")
                and urlsplit(origin).hostname in ("localhost", "127.0.0.1", "::1")):
            return
    elif configured and origin == configured and urlsplit(configured).scheme == "https":
        return
    raise AuthError(403, "FORBIDDEN", "This sign-in request was refused.")


def set_cookies(response, token, csrf):
    secure = not get_settings().auth_local_demo
    response.set_cookie(SESSION_COOKIE, token, secure=secure, httponly=True, samesite="lax")
    response.set_cookie(CSRF_COOKIE, csrf, secure=secure, samesite="lax")


def require_session(connection, request):
    session = active_session(connection, request.cookies.get(SESSION_COOKIE))
    if not session:
        raise AuthError(401, "UNAUTHENTICATED", "Sign in to continue.")
    return session


def require_csrf(request, session):
    header = request.headers.get("x-csrf-token", "")
    cookie = request.cookies.get(CSRF_COOKIE, "")
    if not header.isascii() or not cookie.isascii() or len(header) != 43 or not (
        compare_digest(header, cookie) and compare_digest(digest(header), session["csrf_hash"])
    ):
        raise AuthError(403, "CSRF_INVALID", "Refresh the page and try again.")


@router.post("/login", response_model=Session, responses={
    403: {"model": AuthFailure | TenantSelection},
    409: {"model": TenantSelection},
    422: {"model": AuthFailure},
    429: {"model": AuthFailure},
})
def login(data: Login, request: Request, response: Response):
    require_origin(request)
    check_login_rate(request, data.email)
    with database() as connection:
        user = connection.execute(
            """
            SELECT id, email, display_name, password_hash FROM users
            WHERE email_normalized = %s AND active AND (NOT local_demo OR %s)
            """,
            (data.email, get_settings().auth_local_demo),
        ).fetchone()
        verified = verify_password(data.password.get_secret_value(),
                                   user["password_hash"] if user else dummy_hash())
        if not verified or not user:
            raise AuthError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.")

        choices = memberships(connection, user["id"])
        if not choices:
            raise AuthError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.")
        if data.organization_slug is None and len(choices) > 1:
            raise AuthError(409, "TENANT_SELECTION_REQUIRED", "Choose an organization.", choices=choices)
        membership = next((choice for choice in choices if choice["slug"] == data.organization_slug), None)
        if data.organization_slug is None:
            membership = choices[0]
        if membership is None:
            raise AuthError(403, "FORBIDDEN", "Choose an organization you can access.", choices=choices)

        previous = active_session(connection, request.cookies.get(SESSION_COOKIE))
        if previous:
            revoke(connection, previous["session_id"])
        session, token, csrf = issue_session(connection, user, membership, choices)

    set_cookies(response, token, csrf)
    return session


@router.get("/session", response_model=Session)
def get_session(request: Request):
    with database() as connection:
        session = require_session(connection, request)
        choices = memberships(connection, session["id"])
        membership = next((choice for choice in choices if choice["membership_id"] == session["membership_id"]), None)
        if not membership:
            raise AuthError(401, "UNAUTHENTICATED", "Sign in to continue.")
        connection.execute("UPDATE sessions SET last_seen_at = now() WHERE id = %s", (session["session_id"],))
        return session_payload(connection, session, membership, choices, session["expires_at"])


@router.post("/switch-tenant", response_model=Session, responses={
    403: {"model": AuthFailure},
    422: {"model": AuthFailure},
})
def switch_tenant(data: SwitchTenant, request: Request, response: Response):
    require_origin(request)
    with database() as connection:
        session = require_session(connection, request)
        require_csrf(request, session)
        choices = memberships(connection, session["id"])
        membership = next((choice for choice in choices if choice["organization_id"] == data.organization_id), None)
        if not membership:
            raise AuthError(403, "FORBIDDEN", "Choose an organization you can access.")
        revoke(connection, session["session_id"])
        result, token, csrf = issue_session(connection, session, membership, choices)

    set_cookies(response, token, csrf)
    return result


@router.post("/logout", status_code=204, responses={403: {"model": AuthFailure}})
def logout(request: Request, response: Response):
    require_origin(request)
    with database() as connection:
        session = require_session(connection, request)
        require_csrf(request, session)
        revoke(connection, session["session_id"])
    secure = not get_settings().auth_local_demo
    response.delete_cookie(SESSION_COOKIE, secure=secure, httponly=True, samesite="lax")
    response.delete_cookie(CSRF_COOKIE, secure=secure, samesite="lax")
