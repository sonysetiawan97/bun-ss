import type { SessionStore } from "@ss/auth";

export function sessionStore(sql: Bun.SQL): SessionStore {
  return {
    async add(session) {
      await sql`INSERT INTO sessions ${sql(session)}`;
    },
    async removeExpired(userId, now) {
      await sql`
        DELETE FROM sessions WHERE user_id = ${userId} AND expires_at <= ${now}`;
    },
  };
}
