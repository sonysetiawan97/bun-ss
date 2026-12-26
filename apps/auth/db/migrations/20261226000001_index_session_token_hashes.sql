-- migrate:up
-- Refresh is public and finds a Session by either hash.
CREATE INDEX sessions_refresh_token_hash_index ON sessions (refresh_token_hash);
CREATE INDEX sessions_previous_token_hash_index ON sessions (previous_token_hash);

-- migrate:down
DROP INDEX sessions_refresh_token_hash_index;
DROP INDEX sessions_previous_token_hash_index;
