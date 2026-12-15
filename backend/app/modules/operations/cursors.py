from base64 import urlsafe_b64decode, urlsafe_b64encode
from datetime import datetime
from hashlib import sha256
from hmac import compare_digest, digest
from json import dumps, loads
from secrets import token_bytes
from uuid import UUID

from app.api.routes.auth import AuthError
from app.core.config import get_settings

local_key = token_bytes(32)


def key():
    configured = get_settings().operations_cursor_secret
    return configured.get_secret_value().encode() if configured else local_key


def fingerprint(context):
    return sha256(dumps(context, default=str, sort_keys=True).encode()).hexdigest()


def encode_cursor(row, field, context):
    data = dumps([row[field].isoformat(), str(row["id"]), fingerprint(context)]).encode()
    return urlsafe_b64encode(digest(key(), data, "sha256") + data).decode()


def decode_cursor(cursor, context):
    if not cursor:
        return None, None
    try:
        raw = urlsafe_b64decode(cursor)
        signature, data = raw[:32], raw[32:]
        if not compare_digest(signature, digest(key(), data, "sha256")):
            raise ValueError
        timestamp, row_id, scope = loads(data)
        if scope != fingerprint(context):
            raise ValueError
        return datetime.fromisoformat(timestamp), UUID(row_id)
    except (ValueError, TypeError):
        raise AuthError(422, "INVALID_CURSOR", "Refresh the list and try again.") from None
