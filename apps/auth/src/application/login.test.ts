import type { Actor, Session } from "@ss/auth";
import { afterEach, expect, setSystemTime, test } from "bun:test";
import { InvalidCredentialsError } from "../domain/user";
import {
  inMemorySessionStore,
  inMemoryUserRepository,
} from "./in-memory-repositories";
import { login } from "./login";
import { register } from "./register";

afterEach(() => {
  setSystemTime();
});

const password = "correct horse battery";

/** A registered user, with no Session yet. */
async function registered() {
  const sessions: Session[] = [];
  const dependencies = {
    users: inMemoryUserRepository(),
    sessions: inMemorySessionStore(sessions),
    issue: async (actor: Actor) => JSON.stringify(actor),
  };
  const user = await register(dependencies.users, {
    email: "ada@example.com",
    password,
  });
  const logIn = (email = "ada@example.com", given = password) =>
    login(dependencies, { email, password: given });
  return { user, sessions, logIn };
}

test("login gives an access token for its Session, and stores no refresh token", async () => {
  const { user, sessions, logIn } = await registered();
  const { accessToken, refreshToken } = await logIn();
  expect(JSON.parse(accessToken)).toEqual({
    id: user.id,
    role: "user",
    sessionId: sessions[0]!.id,
  });
  expect(JSON.stringify(sessions)).not.toContain(refreshToken);
});

test("login starts one Session each time, for any letter case of the email", async () => {
  const { sessions, logIn } = await registered();
  await logIn();
  await logIn("ADA@example.com");
  expect(sessions).toHaveLength(2);
});

test.each([
  ["ada@example.com", "wrong password!!"],
  ["nobody@example.com", password],
])("login of %s is refused", async (email, given) => {
  const { logIn } = await registered();
  await expect(logIn(email, given)).rejects.toThrow(InvalidCredentialsError);
});

test("login clears the user's expired Sessions", async () => {
  const { sessions, logIn } = await registered();
  await logIn();
  setSystemTime(new Date(Date.now() + 31 * 86_400_000));
  await logIn();
  expect(sessions).toHaveLength(1);
});
