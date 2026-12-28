import type { UserRepository } from "../../application/user-repository";
import { EmailTakenError, type User } from "../../domain/user";

export function userRepository(sql: Bun.SQL): UserRepository {
  return {
    async add(user) {
      try {
        await sql`INSERT INTO users ${sql(user)}`;
      } catch (error) {
        // The `id` never collides, so a unique violation means the `email` is taken.
        if ((error as { errno?: unknown }).errno !== "23505") throw error;
        throw new EmailTakenError();
      }
    },
    async read(id) {
      const [user] = await sql<User[]>`
        SELECT * FROM users WHERE id = ${id} AND deleted_at IS NULL`;
      return user;
    },
    async findByEmail(email) {
      const [user] = await sql<User[]>`
        SELECT * FROM users WHERE email = ${email} AND deleted_at IS NULL`;
      return user;
    },
  };
}
