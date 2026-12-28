import type { Actor } from "@ss/auth";
import { expect, test } from "bun:test";
import { InvalidRefreshTokenError, type User } from "../domain/user";
import {
  inMemorySessionStore,
  inMemoryUserRepository,
} from "./in-memory-repositories";
import { login } from "./login";
import { refresh } from "./refresh";
import { register } from "./register";

const issue = async (actor: Actor) => JSON.stringify(actor);
const fail = async () => {
  throw new Error("out of order");
};

async function loggedIn() {
  const stored: User[] = [];
  const users = inMemoryUserRepository(stored);
  const sessions = inMemorySessionStore();
  const input = { email: "ada@example.com", password: "correct horse battery" };
  await register(users, input);
  const dependencies = { users, sessions, issue };
  const { refreshToken } = await login(dependencies, input);
  return { stored, dependencies, refreshToken };
}

test("a failure to read the user leaves the refresh token usable", async () => {
  const { dependencies, refreshToken } = await loggedIn();
  await expect(
    refresh(
      { ...dependencies, users: { ...dependencies.users, read: fail } },
      refreshToken,
    ),
  ).rejects.toThrow("out of order");
  await refresh(dependencies, refreshToken);
});

test("a failure to sign the access token leaves the refresh token usable", async () => {
  const { dependencies, refreshToken } = await loggedIn();
  await expect(
    refresh({ ...dependencies, issue: fail }, refreshToken),
  ).rejects.toThrow("out of order");
  await refresh(dependencies, refreshToken);
});

test("the token of a user who is gone is refused", async () => {
  const { stored, dependencies, refreshToken } = await loggedIn();
  stored.length = 0;
  await expect(refresh(dependencies, refreshToken)).rejects.toThrow(
    InvalidRefreshTokenError,
  );
});
