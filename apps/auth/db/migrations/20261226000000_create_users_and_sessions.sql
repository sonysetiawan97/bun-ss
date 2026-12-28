-- migrate:up
CREATE TABLE users (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at timestamptz(3) NOT NULL,
  created_by uuid NOT NULL,
  updated_at timestamptz(3) NOT NULL,
  updated_by uuid NOT NULL,
  deleted_at timestamptz(3),
  deleted_by uuid
);

CREATE TABLE sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  refresh_token_hash text NOT NULL,
  previous_token_hash text,
  refreshed_at timestamptz(3),
  expires_at timestamptz(3) NOT NULL
);

CREATE INDEX sessions_user_id_index ON sessions (user_id);

-- migrate:down
DROP TABLE sessions;
DROP TABLE users;
