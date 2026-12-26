import { startSession, type IssueToken, type SessionStore } from "@ss/auth";
import { InvalidCredentialsError } from "../domain/user";
import type { UserRepository } from "./user-repository";

// Checked for an unknown email, so that it takes as long as a wrong password.
const noUserHash = Bun.password.hash("no user has this password");

export async function login(
  users: UserRepository,
  sessions: SessionStore,
  issue: IssueToken,
  { email, password }: { email: string; password: string },
  refreshTtlSeconds?: number,
) {
  const user = await users.findByEmail(email.toLowerCase());
  const matches = await Bun.password.verify(
    password,
    user?.passwordHash ?? (await noUserHash),
  );
  if (!user || !matches) throw new InvalidCredentialsError();
  const sessionId = Bun.randomUUIDv7();
  const refreshToken = await startSession(
    sessions,
    { id: sessionId, userId: user.id },
    refreshTtlSeconds,
  );
  const accessToken = await issue({
    id: user.id,
    role: user.role,
    sessionId,
  });
  return { accessToken, refreshToken };
}
