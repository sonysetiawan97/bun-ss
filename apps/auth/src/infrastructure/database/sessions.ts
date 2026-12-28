import type { Session } from "@ss/auth";
import type { SessionRepository } from "../../application/session-repository";

export function sessionStore(sql: Bun.SQL): SessionRepository {
  return {
    async add(session) {
      await sql`INSERT INTO sessions ${sql(session)}`;
    },
    async removeExpired(userId, now) {
      await sql`
        DELETE FROM sessions WHERE user_id = ${userId} AND expires_at <= ${now}`;
    },
    async findByTokenHash(hash) {
      const [session] = await sql<Session[]>`
        SELECT * FROM sessions
        WHERE refresh_token_hash = ${hash} OR previous_token_hash = ${hash}`;
      return session;
    },
    async replace(session, expectedHash) {
      const rows = await sql`
        UPDATE sessions SET ${sql(session)}
        WHERE id = ${session.id} AND refresh_token_hash = ${expectedHash}
        RETURNING id`;
      return rows.length > 0;
    },
    async remove(id) {
      await sql`DELETE FROM sessions WHERE id = ${id}`;
    },
    async removeAll(userId) {
      await sql`DELETE FROM sessions WHERE user_id = ${userId}`;
    },
  };
}
