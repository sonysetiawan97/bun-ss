import { startSession } from "@ss/auth";
import { InvalidCredentialsError, normalizeEmail } from "../domain/user";
import type { Dependencies } from "./dependencies";

// Checked for an unknown email, so that it takes as long as a wrong password.
const noUserHash = Bun.password.hash("no user has this password");

export async function login(
  { users, sessions, issue, refreshTtlSeconds }: Dependencies,
  { email, password }: { email: string; password: string },
) {
  const user = await users.findByEmail(normalizeEmail(email));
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
