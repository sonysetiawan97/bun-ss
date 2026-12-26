import { route } from "@ss/http";
import { afterAll, expect, spyOn, test } from "bun:test";
import { resolve } from "node:path";
import { z } from "zod";
import { checkContract } from "./contract-check";
import { openDatabase } from "./database/database";
import { sessionStore } from "./database/sessions";
import { userRepository } from "./database/users";
import { appRoutes, createApi } from "./routes";
import { issue, verify } from "./test-keys";

// `bun run test:integration` starts PostgreSQL and builds this database from the migrations.
const databaseUrl = process.env.AUTH_DATABASE_URL;
const sql = openDatabase(databaseUrl);
// Stands in for the first route that needs a token.
const guarded = route({
  method: "GET",
  path: "/guarded",
  access: "authenticated",
  response: z.null(),
  handler: () => null,
});
const server = Bun.serve({
  port: 0,
  ...createApi(verify, [
    ...appRoutes(userRepository(sql), sessionStore(sql), issue),
    guarded,
  ]),
});
const stdout = spyOn(console, "log");
afterAll(async () => {
  stdout.mockRestore();
  server.stop(true);
  await sql.close();
});

const post = (path: string, body: object) =>
  fetch(new URL(path, server.url), {
    method: "POST",
    body: JSON.stringify(body),
  });
const password = "correct horse battery";
const newEmail = () => `${crypto.randomUUID()}@example.com`;

async function register(email = newEmail(), extra: object = {}) {
  const res = await post("/auth/register", { email, password, ...extra });
  expect(res.status).toBe(201);
  const body = await checkContract(res, "POST", "/auth/register");
  return (body as { data: { id: string; email: string; role: string } }).data;
}

async function logIn(email: string) {
  const res = await post("/auth/login", { email, password });
  expect(res.status).toBe(200);
  const body = await checkContract(res, "POST", "/auth/login");
  return (body as { data: { accessToken: string; refreshToken: string } }).data;
}

const sessionsOf = (userId: string) =>
  sql`SELECT * FROM sessions WHERE user_id = ${userId}`;

test("register answers the new user, recorded as its own creator, with a hashed password", async () => {
  const email = newEmail();
  const user = await register(email.toUpperCase(), { role: "admin" });
  expect(user).toEqual({ id: expect.any(String), email, role: "user" });

  const [row] = await sql`SELECT * FROM users WHERE id = ${user.id}`;
  expect(row).toMatchObject({ createdBy: user.id, updatedBy: user.id });
  expect(await Bun.password.verify(password, row.passwordHash)).toBeTrue();
  expect(JSON.stringify(row)).not.toContain(password);
});

test.each([
  ["a password of 11 characters", { password: "a".repeat(11) }, "password"],
  ["a malformed email", { email: "nobody" }, "email"],
])("register with %s answers 400", async (_, fields, field) => {
  const res = await post("/auth/register", {
    email: newEmail(),
    password,
    ...fields,
  });
  expect(res.status).toBe(400);
  expect(await checkContract(res, "POST", "/auth/register")).toMatchObject({
    error: { code: "VALIDATION_ERROR", details: [{ field }] },
  });
});

test("register with a taken email answers 409, whatever its letter case", async () => {
  const { email } = await register();
  const res = await post("/auth/register", {
    email: email.toUpperCase(),
    password,
  });
  expect(res.status).toBe(409);
  expect(await checkContract(res, "POST", "/auth/register")).toMatchObject({
    error: { code: "CONFLICT" },
  });
});

test("each login stores one Session, and only the hash of its refresh token", async () => {
  const { id, email } = await register();
  const first = await logIn(email.toUpperCase());
  await logIn(email);

  const sessions = await sessionsOf(id);
  expect(sessions).toHaveLength(2);
  expect(JSON.stringify(sessions)).not.toContain(first.refreshToken);

  const actor = await verify(first.accessToken);
  expect(actor).toEqual({ id, role: "user", sessionId: expect.any(String) });
  expect(sessions.map((s: { id: string }) => s.id)).toContain(actor!.sessionId);
});

test("a wrong password and an unknown email give the same 401", async () => {
  const { email } = await register();
  const answers = [];
  for (const body of [
    { email, password: "wrong password!!" },
    { email: newEmail(), password },
  ]) {
    const res = await post("/auth/login", body);
    expect(res.status).toBe(401);
    const { error } = (await checkContract(res, "POST", "/auth/login")) as {
      error: object;
    };
    answers.push(error);
  }
  expect(answers[0]).toEqual(answers[1]!);
});

test("login clears the user's expired Sessions, and only those", async () => {
  const { id, email } = await register();
  const other = await register();
  await logIn(email);
  await logIn(other.email);
  await sql`UPDATE sessions SET expires_at = now() - interval '1 second'
    WHERE user_id IN ${sql([id, other.id])}`;
  await logIn(email);
  expect(await sessionsOf(id)).toHaveLength(1);
  expect(await sessionsOf(other.id)).toHaveLength(1);
});

test("after register and login, no password or token is in the log", async () => {
  stdout.mockClear();
  const { email } = await register();
  const tokens = await logIn(email);
  const log = stdout.mock.calls.join("\n");
  expect(log).toContain("/auth/login");
  for (const secret of [password, tokens.accessToken, tokens.refreshToken])
    expect(log).not.toContain(secret);
});

test("a route that is not public takes an issued token, and no other request", async () => {
  const { email } = await register();
  const { accessToken } = await logIn(email);
  const get = (headers?: Record<string, string>) =>
    fetch(new URL("/guarded", server.url), { headers });
  expect((await get()).status).toBe(401);
  expect((await get({ Authorization: `Bearer ${accessToken}` })).status).toBe(
    200,
  );
});

const addAdmin = async (email: string, input: string) => {
  const script = Bun.spawn(
    [
      process.execPath,
      resolve(import.meta.dir, "../../scripts/add-admin.ts"),
      email,
    ],
    {
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdin: new TextEncoder().encode(`${input}\n`),
      stdout: "ignore",
      stderr: "ignore",
    },
  );
  return script.exited;
};

test("the script makes an admin, under the same rules as register", async () => {
  const email = newEmail();
  expect(await addAdmin(email, "short")).not.toBe(0);
  expect(await addAdmin(email, password)).toBe(0);
  expect(await addAdmin(email, password)).not.toBe(0);
  const actor = await verify((await logIn(email)).accessToken);
  expect(actor!.role).toBe("admin");
});
