import type { Role, User } from "../domain/user";
import type { UserRepository } from "./user-repository";

/** No endpoint passes `role`: only the script that makes the first admin does. */
export async function register(
  users: UserRepository,
  { email, password }: { email: string; password: string },
  role: Role = "user",
): Promise<User> {
  const id = Bun.randomUUIDv7();
  const now = new Date();
  const user: User = {
    id,
    email: email.toLowerCase(),
    passwordHash: await Bun.password.hash(password),
    role,
    createdAt: now,
    createdBy: id,
    updatedAt: now,
    updatedBy: id,
    deletedAt: null,
    deletedBy: null,
  };
  await users.add(user);
  return user;
}
