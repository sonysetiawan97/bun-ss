import type { Session } from "@ss/auth";
import { EmailTakenError, type User } from "../domain/user";
import type { SessionRepository } from "./session-repository";
import type { UserRepository } from "./user-repository";

export function inMemoryUserRepository(users: User[] = []): UserRepository {
  return {
    async add(user) {
      if (users.some(({ email }) => email === user.email))
        throw new EmailTakenError();
      users.push(user);
    },
    async read(id) {
      return users.find((user) => user.id === id);
    },
    async findByEmail(email) {
      return users.find((user) => user.email === email);
    },
  };
}

export function inMemorySessionStore(
  sessions: Session[] = [],
): SessionRepository {
  return {
    async add(session) {
      sessions.push(session);
    },
    async removeExpired(userId, now) {
      for (let i = sessions.length - 1; i >= 0; i--)
        if (sessions[i]!.userId === userId && sessions[i]!.expiresAt <= now)
          sessions.splice(i, 1);
    },
    async findByTokenHash(hash) {
      return sessions.find(
        (s) => s.refreshTokenHash === hash || s.previousTokenHash === hash,
      );
    },
    async replace(session, expectedHash) {
      const i = sessions.findIndex(
        (s) => s.id === session.id && s.refreshTokenHash === expectedHash,
      );
      if (i >= 0) sessions[i] = session;
      return i >= 0;
    },
    async remove(id) {
      const i = sessions.findIndex((s) => s.id === id);
      if (i >= 0) sessions.splice(i, 1);
    },
    async removeAll(userId) {
      for (let i = sessions.length - 1; i >= 0; i--)
        if (sessions[i]!.userId === userId) sessions.splice(i, 1);
    },
  };
}
