-- WishVerse PostgreSQL schema
-- End-to-end encrypted wishes: ciphertext columns are opaque BYTEA blobs; server never decrypts.

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  username VARCHAR(24) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  public_key TEXT NOT NULL,
  wrapped_private_key TEXT NOT NULL,
  key_salt VARCHAR(64) NOT NULL,
  key_iv VARCHAR(32) NOT NULL,
  recovery_wrapped_key TEXT NULL,
  reveal_at TIMESTAMPTZ NOT NULL DEFAULT '2027-01-01T00:00:00+05:30',
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  blocked_senders JSONB NOT NULL DEFAULT '[]'::jsonb,
  suspended BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_created_at ON users (created_at);

CREATE TABLE IF NOT EXISTS wishes (
  id UUID PRIMARY KEY,
  recipient_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  sender_name VARCHAR(80) NOT NULL,
  has_clue BOOLEAN NOT NULL DEFAULT FALSE,
  clue VARCHAR(240) NULL,
  identified BOOLEAN NOT NULL DEFAULT FALSE,
  guess_attempts SMALLINT NOT NULL DEFAULT 0,
  float_type VARCHAR(24) NULL,
  seal VARCHAR(16) NULL,
  lantern_colour VARCHAR(16) NOT NULL DEFAULT 'amber'
    CHECK (lantern_colour IN ('amber', 'rose', 'jade', 'violet')),
  lantern_shape VARCHAR(16) NOT NULL DEFAULT 'round'
    CHECK (lantern_shape IN ('round', 'sky', 'diamond')),
  ciphertext BYTEA NOT NULL,
  iv VARCHAR(32) NOT NULL,
  ephemeral_public_key TEXT NOT NULL,
  opened BOOLEAN NOT NULL DEFAULT FALSE,
  favourite BOOLEAN NOT NULL DEFAULT FALSE,
  hidden BOOLEAN NOT NULL DEFAULT FALSE,
  reaction VARCHAR(32) NULL,
  reply TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wishes_recipient_created ON wishes (recipient_id, created_at);
CREATE INDEX IF NOT EXISTS idx_wishes_recipient_hidden ON wishes (recipient_id, hidden);

CREATE TABLE IF NOT EXISTS wish_media (
  id UUID PRIMARY KEY,
  wish_id UUID NOT NULL REFERENCES wishes (id) ON DELETE CASCADE,
  kind VARCHAR(16) NOT NULL CHECK (kind IN ('photo', 'voice')),
  file_path VARCHAR(512) NOT NULL,
  iv VARCHAR(32) NOT NULL,
  size INTEGER NOT NULL,
  mime_type VARCHAR(64) NOT NULL DEFAULT 'application/octet-stream',
  seconds NUMERIC(6, 2) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wish_media_wish ON wish_media (wish_id);

CREATE TABLE IF NOT EXISTS reports (
  id BIGSERIAL PRIMARY KEY,
  wish_id UUID NOT NULL REFERENCES wishes (id) ON DELETE CASCADE,
  reason VARCHAR(1000) NOT NULL,
  attached_plaintext TEXT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_wish ON reports (wish_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports (status);

CREATE TABLE IF NOT EXISTS admins (
  id BIGSERIAL PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  totp_secret VARCHAR(128) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  admin_id BIGINT NULL REFERENCES admins (id) ON DELETE SET NULL,
  action VARCHAR(64) NOT NULL,
  target VARCHAR(255) NULL,
  ip VARCHAR(64) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_admin ON audit_log (admin_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log (created_at);

-- Session store table for connect-pg-simple
CREATE TABLE IF NOT EXISTS "session" (
  "sid" VARCHAR NOT NULL COLLATE "default",
  "sess" JSON NOT NULL,
  "expire" TIMESTAMP(6) NOT NULL,
  CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);

CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");
