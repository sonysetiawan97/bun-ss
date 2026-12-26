import type { User } from "../domain/user";

export interface UserRepository {
  /** Throws `EmailTakenError` when a user has the `email`. */
  add(user: User): Promise<void>;
  findByEmail(email: string): Promise<User | undefined>;
}
