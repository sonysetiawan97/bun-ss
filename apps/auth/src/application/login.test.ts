import type { Actor, Session } from "@ss/auth";
import { expect, setSystemTime, test } from "bun:test";
import { InvalidCredentialsError, type User } from "../domain/user";
import {
  inMemorySessionStore,
  inMemoryUserRepository,
} from "./in-memory-repositories";
import { login } from "./login";
import { register } from "./register";

const users: User[] = [];
const sessions: Session[] = [];
const userRepository = inMemoryUserRepository(users);
const sessionStore = inMemorySessionStore(sessions);
const issue = async (actor: Actor) => JSON.stringify(actor);

const password = "correct horse battery";
const user = await register(userRepository, {
  email: "Ada@Example.com",
  password,
});
const logIn = (email = "ada@example.com", given = password) =>
  login(userRepository, sessionStore, issue, { email, password: given });

test("register stores a user with a hashed password, as its own creator", () => {
  expect(user).toMatchObject({
    email: "ada@example.com",
    role: "user",
    createdBy: user.id,
    updatedBy: user.id,
  });
  expect(user.passwordHash).not.toContain(password);
});

test("login starts one Session each time, for any letter case of the email", async () => {
  const { accessToken, refreshToken } = await logIn("ADA@example.com");
  await logIn();
  expect(sessions).toHaveLength(2);
  expect(JSON.parse(accessToken)).toEqual({
    id: user.id,
    role: "user",
    sessionId: sessions[0]!.id,
  });
  expect(JSON.stringify(sessions)).not.toContain(refreshToken);
});

test.each([
  ["ada@example.com", "wrong password!!"],
  ["nobody@example.com", password],
])("login of %s is refused", async (email, given) => {
  await expect(logIn(email, given)).rejects.toThrow(InvalidCredentialsError);
});

test("login clears the user's expired Sessions", async () => {
  setSystemTime(new Date(Date.now() + 31 * 86_400_000));
  await logIn();
  setSystemTime();
  expect(sessions).toHaveLength(1);
});
