import { refreshSession, type IssueToken, type SessionStore } from "@ss/auth";
import { InvalidRefreshTokenError } from "../domain/user";
import type { UserRepository } from "./user-repository";

export async function refresh(
  users: UserRepository,
  sessions: SessionStore,
  issue: IssueToken,
  token: string,
  refreshTtlSeconds?: number,
) {
  const session = await refreshSession(sessions, token, refreshTtlSeconds);
  // The user is read again, so that a changed Role reaches the new token.
  const user = session && (await users.read(session.userId));
  if (!user) throw new InvalidRefreshTokenError();
  const accessToken = await issue({
    id: user.id,
    role: user.role,
    sessionId: session.id,
  });
  return { accessToken, refreshToken: session.refreshToken };
}
