import { route } from "@ss/http";
import { toOpenApi } from "@ss/http/openapi";
import {
  afterAll,
  afterEach,
  expect,
  setSystemTime,
  spyOn,
  test,
} from "bun:test";
import { decodeJwt } from "jose";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { z } from "zod";
import { checkContract } from "./contract-check";
import { openDatabase } from "./database/database";
import { sessionStore } from "./database/sessions";
import { userRepository } from "./database/users";
import { appRoutes, createApi } from "./routes";
import { issue, privatePem, publicPem, verify } from "./test-keys";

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
const guardedContract = toOpenApi([guarded], { title: "test", version: "1" });
const server = Bun.serve({
  port: 0,
  ...createApi(verify, [
    ...appRoutes({
      users: userRepository(sql),
      sessions: sessionStore(sql),
      issue,
    }),
    guarded,
  ]),
});
const stdout = spyOn(console, "log");
afterAll(async () => {
  stdout.mockRestore();
  server.stop(true);
  await sql.close();
});

afterEach(() => {
  setSystemTime();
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

test("register answers the new user, always with the Role user", async () => {
  const email = newEmail();
  const user = await register(email.toUpperCase(), { role: "admin" });
  expect(user).toEqual({ id: expect.any(String), email, role: "user" });
});

const userRow = async (id: string) =>
  (await sql`SELECT * FROM users WHERE id = ${id}`)[0];

test("register records the user as its own creator", async () => {
  const { id } = await register();
  expect(await userRow(id)).toMatchObject({ createdBy: id, updatedBy: id });
});

test("register stores only a hash of the password", async () => {
  const row = await userRow((await register()).id);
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
});

test("the access token names the user, the Role and the Session", async () => {
  const { id, email } = await register();
  const { accessToken } = await logIn(email);
  const [session] = await sessionsOf(id);
  expect(await verify(accessToken)).toEqual({
    id,
    role: "user",
    sessionId: session.id,
  });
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
  const refused = await get();
  expect(refused.status).toBe(401);
  await checkContract(refused, "GET", "/guarded", guardedContract);
  const accepted = await get({ Authorization: `Bearer ${accessToken}` });
  expect(accepted.status).toBe(200);
  await checkContract(accepted, "GET", "/guarded", guardedContract);
});

const postRefresh = (refreshToken: string) =>
  post("/auth/refresh", { refreshToken });

async function refresh(refreshToken: string) {
  const res = await postRefresh(refreshToken);
  expect(res.status).toBe(200);
  const body = await checkContract(res, "POST", "/auth/refresh");
  return (body as { data: { accessToken: string; refreshToken: string } }).data;
}

async function expectRefused(refreshToken: string) {
  const res = await postRefresh(refreshToken);
  expect(res.status).toBe(401);
  expect(await checkContract(res, "POST", "/auth/refresh")).toMatchObject({
    error: { code: "UNAUTHENTICATED" },
  });
}

const later = (ms: number) => setSystemTime(new Date(Date.now() + ms));
const day = 86_400_000;

async function newSession() {
  const { id, email } = await register();
  return { id, email, ...(await logIn(email)) };
}

test("refresh answers new tokens and a new 30-day period", async () => {
  const { id, refreshToken } = await newSession();
  later(day);
  const tokens = await refresh(refreshToken);
  const [session] = await sessionsOf(id);
  const days = (session.expiresAt.getTime() - Date.now()) / day;

  expect(tokens.refreshToken).not.toBe(refreshToken);
  expect(days).toBeCloseTo(30, 3);
  expect(JSON.stringify(session)).not.toContain(tokens.refreshToken);
});

test("the previous token within 10 seconds answers 401, and the Session continues", async () => {
  const first = await newSession();
  setSystemTime(new Date());
  const second = await refresh(first.refreshToken);
  later(10_000);
  await expectRefused(first.refreshToken);
  await refresh(second.refreshToken);
});

test("the previous token after 10 seconds answers 401 and ends the Session", async () => {
  const first = await newSession();
  setSystemTime(new Date());
  const second = await refresh(first.refreshToken);
  later(10_001);
  await expectRefused(first.refreshToken);
  await expectRefused(second.refreshToken);
  expect(await sessionsOf(first.id)).toHaveLength(0);
});

test("of two refreshes at once with one token, exactly one succeeds", async () => {
  // Repeated, as one pair may happen to run one after the other.
  for (let i = 0; i < 5; i++) {
    const { refreshToken } = await newSession();
    const answers = await Promise.all([
      postRefresh(refreshToken),
      postRefresh(refreshToken),
    ]);
    expect(answers.map((res) => res.status).sort()).toEqual([200, 401]);
    const winner = answers.find((res) => res.ok)!;
    const { data } = (await checkContract(winner, "POST", "/auth/refresh")) as {
      data: { refreshToken: string };
    };
    await refresh(data.refreshToken);
  }
});

test("an unknown or expired token answers 401", async () => {
  await expectRefused("unknown");
  const { refreshToken } = await newSession();
  later(30 * day);
  await expectRefused(refreshToken);
});

test("a changed Role appears in the next access token", async () => {
  const { id, accessToken, refreshToken } = await newSession();
  await sql`UPDATE users SET role = 'admin' WHERE id = ${id}`;
  const tokens = await refresh(refreshToken);
  expect(await verify(tokens.accessToken)).toEqual({
    ...(await verify(accessToken))!,
    role: "admin",
  });
});

test("a soft-deleted user's token answers 401", async () => {
  const { id, refreshToken } = await newSession();
  await sql`UPDATE users SET deleted_at = now() WHERE id = ${id}`;
  await expectRefused(refreshToken);
});

const end = (path: string, accessToken?: string) =>
  fetch(new URL(path, server.url), {
    method: "POST",
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
  });

async function expectEnded(path: string, accessToken: string) {
  const res = await end(path, accessToken);
  expect(res.status).toBe(200);
  expect(await checkContract(res, "POST", path)).toMatchObject({ data: null });
}

test("logout ends the Session of this device only", async () => {
  const { id, email, accessToken, refreshToken } = await newSession();
  const second = await logIn(email);
  await expectEnded("/auth/logout", accessToken);
  expect(await sessionsOf(id)).toHaveLength(1);
  await expectRefused(refreshToken);
  await refresh(second.refreshToken);
});

test("a repeated logout answers 200 and ends no other Session", async () => {
  const { id, email, accessToken } = await newSession();
  await logIn(email);
  await expectEnded("/auth/logout", accessToken);
  await expectEnded("/auth/logout", accessToken);
  expect(await sessionsOf(id)).toHaveLength(1);
});

test("terminate ends every Session of this user, and of no other", async () => {
  const { id, email, accessToken, refreshToken } = await newSession();
  const second = await logIn(email);
  const other = await newSession();
  await expectEnded("/auth/terminate", accessToken);
  expect(await sessionsOf(id)).toHaveLength(0);
  await expectRefused(refreshToken);
  await expectRefused(second.refreshToken);
  await refresh(other.refreshToken);
});

test.each(["/auth/logout", "/auth/terminate"])(
  "%s without a valid access token answers 401 and ends nothing",
  async (path) => {
    const { id } = await newSession();
    for (const token of [undefined, "not a token"]) {
      const res = await end(path, token);
      expect(res.status).toBe(401);
      expect(await checkContract(res, "POST", path)).toMatchObject({
        error: { code: "UNAUTHENTICATED" },
      });
    }
    expect(await sessionsOf(id)).toHaveLength(1);
  },
);

test("both token durations follow their environment variables", async () => {
  const { email } = await register();
  const child = Bun.spawn(
    [process.execPath, resolve(import.meta.dir, "../../index.ts")],
    {
      cwd: tmpdir(),
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
        JWT_PRIVATE_KEY: privatePem,
        JWT_PUBLIC_KEY: publicPem,
        ACCESS_TOKEN_TTL_SECONDS: "60",
        REFRESH_TOKEN_TTL_SECONDS: "120",
        PORT: "0",
      },
      stdout: "pipe",
      stderr: "inherit",
    },
  );
  try {
    const { value } = await child.stdout.getReader().read();
    const url = /http\S+/.exec(new TextDecoder().decode(value))![0];
    let tokens = { refreshToken: "" };
    for (const [path, body] of [
      ["/auth/login", () => ({ email, password })],
      ["/auth/refresh", () => ({ refreshToken: tokens.refreshToken })],
    ] as const) {
      const res = await fetch(new URL(path, url), {
        method: "POST",
        body: JSON.stringify(body()),
      });
      const { data } = (await checkContract(res, "POST", path)) as {
        data: { accessToken: string; refreshToken: string };
      };
      tokens = data;
      const { exp, iat, sid } = decodeJwt(data.accessToken);
      expect(exp! - iat!).toBe(60);
      const [session] =
        await sql`SELECT expires_at FROM sessions WHERE id = ${sid as string}`;
      const seconds = (session.expiresAt.getTime() - Date.now()) / 1000;
      expect(seconds).toBeGreaterThan(110);
      expect(seconds).toBeLessThanOrEqual(120);
    }
  } finally {
    child.kill();
    await child.exited;
  }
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
