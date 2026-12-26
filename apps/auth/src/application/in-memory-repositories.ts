import type { Session, SessionStore } from "@ss/auth";
import { EmailTakenError, type User } from "../domain/user";
import type { UserRepository } from "./user-repository";

export function inMemoryUserRepository(users: User[] = []): UserRepository {
  return {
    async add(user) {
      if (users.some(({ email }) => email === user.email))
        throw new EmailTakenError();
      users.push(user);
    },
    async findByEmail(email) {
      return users.find((user) => user.email === email);
    },
  };
}

export function inMemorySessionStore(sessions: Session[] = []): SessionStore {
  return {
    async add(session) {
      sessions.push(session);
    },
    async removeExpired(userId, now) {
      for (let i = sessions.length - 1; i >= 0; i--)
        if (sessions[i]!.userId === userId && sessions[i]!.expiresAt <= now)
          sessions.splice(i, 1);
    },
  };
}
