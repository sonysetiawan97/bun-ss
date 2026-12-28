import { refreshSession } from "@ss/auth";
import { InvalidRefreshTokenError } from "../domain/user";
import type { Dependencies } from "./dependencies";

export async function refresh(
  { users, sessions, issue, refreshTtlSeconds }: Dependencies,
  token: string,
) {
  let accessToken = "";
  const session = await refreshSession(
    sessions,
    token,
    refreshTtlSeconds,
    async ({ id, userId }) => {
      // The user is read again, so that a changed Role reaches the new token.
      const user = await users.read(userId);
      if (!user) throw new InvalidRefreshTokenError();
      accessToken = await issue({
        id: user.id,
        role: user.role,
        sessionId: id,
      });
    },
  );
  if (!session) throw new InvalidRefreshTokenError();
  return { accessToken, refreshToken: session.refreshToken };
}
