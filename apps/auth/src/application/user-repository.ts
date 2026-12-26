import type { User } from "../domain/user";

export interface UserRepository {
  /** Throws `EmailTakenError` when a user has the `email`. */
  add(user: User): Promise<void>;
  read(id: string): Promise<User | undefined>;
  findByEmail(email: string): Promise<User | undefined>;
}
