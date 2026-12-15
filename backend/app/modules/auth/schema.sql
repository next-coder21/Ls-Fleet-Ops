CREATE TABLE IF NOT EXISTS organizations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text UNIQUE NOT NULL,
    name text NOT NULL,
    timezone text NOT NULL,
    units text NOT NULL,
    gps_stale_seconds integer NOT NULL DEFAULT 30 CHECK (gps_stale_seconds > 0),
    active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL,
    email_normalized text UNIQUE NOT NULL,
    display_name text NOT NULL,
    password_hash text NOT NULL,
    local_demo boolean NOT NULL DEFAULT false,
    active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS memberships (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id),
    user_id uuid NOT NULL REFERENCES users(id),
    active boolean NOT NULL DEFAULT true,
    revision integer NOT NULL DEFAULT 1,
    invited_at timestamptz,
    UNIQUE (organization_id, user_id),
    UNIQUE (organization_id, id)
);

CREATE TABLE IF NOT EXISTS membership_roles (
    organization_id uuid NOT NULL,
    membership_id uuid NOT NULL,
    role_code text NOT NULL CHECK (role_code IN ('ADMIN', 'MANAGER', 'DISPATCHER', 'DRIVER', 'VIEWER')),
    PRIMARY KEY (organization_id, membership_id, role_code),
    FOREIGN KEY (organization_id, membership_id) REFERENCES memberships(organization_id, id)
);

CREATE TABLE IF NOT EXISTS sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL,
    membership_id uuid NOT NULL,
    membership_revision integer NOT NULL,
    token_hash text UNIQUE NOT NULL,
    csrf_hash text NOT NULL,
    expires_at timestamptz NOT NULL,
    last_seen_at timestamptz NOT NULL,
    revoked_at timestamptz,
    FOREIGN KEY (organization_id, membership_id) REFERENCES memberships(organization_id, id)
);

CREATE INDEX IF NOT EXISTS auth_sessions_expires_at_idx ON sessions (expires_at);
