from datetime import datetime, timedelta, timezone
from secrets import token_urlsafe

from app.core.config import get_settings

from .contracts import Session
from .security import digest


def memberships(connection, user_id):
    return connection.execute(
        """
        SELECT m.id AS membership_id, m.revision, o.id AS organization_id, o.slug, o.name,
               o.timezone, o.units, o.gps_stale_seconds
        FROM memberships m
        JOIN organizations o ON o.id = m.organization_id AND o.active
        WHERE m.user_id = %s AND m.active
        ORDER BY o.slug
        """,
        (user_id,),
    ).fetchall()


def active_session(connection, token, *, lock=True):
    if not token or len(token) != 43:
        return None

    now = datetime.now(timezone.utc)
    idle_cutoff = now - timedelta(minutes=get_settings().auth_idle_minutes)
    return connection.execute(
        """
        SELECT s.id AS session_id, s.csrf_hash, s.expires_at, s.membership_id,
               s.organization_id, u.id, u.email, u.display_name, o.timezone
        FROM sessions s
        JOIN memberships m ON m.id = s.membership_id AND m.active
                           AND m.revision = s.membership_revision
        JOIN organizations o ON o.id = s.organization_id AND o.active
        JOIN users u ON u.id = m.user_id AND u.active
        WHERE s.token_hash = %s AND s.revoked_at IS NULL AND s.expires_at > %s
          AND s.last_seen_at > %s AND (NOT u.local_demo OR %s)
        """ + (" FOR UPDATE OF s" if lock else ""),
        (digest(token), now, idle_cutoff, get_settings().auth_local_demo),
    ).fetchone()


def revoke(connection, session_id):
    connection.execute("UPDATE sessions SET revoked_at = now() WHERE id = %s", (session_id,))


def session_payload(connection, user, membership, choices, expires_at):
    roles = connection.execute(
        """
        SELECT role_code FROM membership_roles
        WHERE organization_id = %s AND membership_id = %s ORDER BY role_code
        """,
        (membership["organization_id"], membership["membership_id"]),
    ).fetchall()
    return Session(
        user=user,
        organization={**membership, "id": membership["organization_id"]},
        membership_id=membership["membership_id"],
        role_codes=[role["role_code"] for role in roles],
        permissions=[],
        memberships=choices,
        expires_at=expires_at,
    )


def issue_session(connection, user, membership, choices):
    token, csrf = token_urlsafe(32), token_urlsafe(32)
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=get_settings().auth_max_minutes)
    connection.execute(
        """
        INSERT INTO sessions (organization_id, membership_id, membership_revision,
                              token_hash, csrf_hash, expires_at, last_seen_at)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        """,
        (membership["organization_id"], membership["membership_id"], membership["revision"],
         digest(token), digest(csrf), expires_at, now),
    )
    return session_payload(connection, user, membership, choices, expires_at), token, csrf
