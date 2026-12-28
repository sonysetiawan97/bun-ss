import { afterEach, expect, setSystemTime, test } from "bun:test";
import {
  checkPrivilege,
  ForbiddenError,
  refreshSession,
  startSession,
  tokenIssuer,
  tokenVerifier,
  type Session,
} from "@ss/auth";
import {
  decodeJwt,
  decodeProtectedHeader,
  exportPKCS8,
  exportSPKI,
  generateKeyPair,
  SignJWT,
  type JWTPayload,
} from "jose";

afterEach(() => {
  setSystemTime();
});

const { publicKey, privateKey } = await generateKeyPair("ES256", {
  extractable: true,
});
const publicPem = await exportSPKI(publicKey);
const verify = await tokenVerifier(publicPem);

const claims = { sub: "user-1", role: "admin", sid: "session-1" };
const sign = (
  payload: JWTPayload = claims,
  {
    key = privateKey as CryptoKey | Uint8Array,
    alg = "ES256",
    exp = "1m",
  } = {},
) => {
  const jwt = new SignJWT(payload).setProtectedHeader({ alg });
  return (exp ? jwt.setExpirationTime(exp) : jwt).sign(key);
};

test("a valid access token gives its Actor", async () => {
  expect(await verify(await sign())).toEqual({
    id: "user-1",
    role: "admin",
    sessionId: "session-1",
  });
});

const otherKey = (await generateKeyPair("ES256")).privateKey;
const otherAlgorithm = (await generateKeyPair("ES384")).privateKey;
const unsigned = [{ alg: "none" }, { ...claims, exp: 4102444800 }]
  .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url"))
  .join(".");

test.each([
  ["empty", ""],
  ["malformed", "not.a.token"],
  ["unsigned", `${unsigned}.`],
  ["expired", await sign(claims, { exp: "-1s" })],
  ["without an expiry", await sign(claims, { exp: "" })],
  ["signed with another key", await sign(claims, { key: otherKey })],
  [
    "signed with another algorithm",
    await sign(claims, { key: otherAlgorithm, alg: "ES384" }),
  ],
  [
    "forged with the public key as an HS256 secret",
    await sign(claims, {
      key: new TextEncoder().encode(publicPem),
      alg: "HS256",
    }),
  ],
  ["without a user", await sign({ role: "admin", sid: "s" })],
  ["without a Role", await sign({ sub: "u", sid: "s" })],
  ["without a Session", await sign({ sub: "u", role: "admin" })],
])("a token that is %s gives no Actor", async (_, token) => {
  expect(await verify(token)).toBeUndefined();
});

test.each(["", "not a key"])(
  "the public key %p is refused",
  async (publicKey) => {
    await expect(tokenVerifier(publicKey)).rejects.toThrow();
  },
);

const privileges = {
  user: ["things:add"],
  admin: ["things:add", "things:hard-delete"],
} as const;

test("a Role with the Privilege passes the check", () => {
  expect(() =>
    checkPrivilege(privileges, "admin", "things:hard-delete"),
  ).not.toThrow();
});

test.each(["user", "unknown", "constructor"])(
  "the Role %s without the Privilege is refused",
  (role) => {
    expect(() =>
      checkPrivilege(privileges, role, "things:hard-delete"),
    ).toThrow(ForbiddenError);
  },
);

const privatePem = await exportPKCS8(privateKey);
const actor = { id: "user-1", role: "user", sessionId: "session-1" };

test.each([
  [undefined, 900],
  [60, 60],
])(
  "an issued access token with duration %p passes verification for %p seconds",
  async (ttl, seconds) => {
    const issue = await tokenIssuer(privatePem, ttl);
    const token = await issue(actor);
    expect(await verify(token)).toEqual(actor);
    expect(decodeProtectedHeader(token).alg).toBe("ES256");
    const { exp, iat } = decodeJwt(token);
    expect(exp! - iat!).toBe(seconds);
  },
);

test.each(["", "not a key", publicPem])(
  "the private key %p is refused",
  async (key) => {
    await expect(tokenIssuer(key)).rejects.toThrow();
  },
);

test("a new Session stores only the hash of its refresh token, for 30 days", async () => {
  const added: Session[] = [];
  const cleared: [string, Date][] = [];
  const store = {
    add: async (session: Session) => void added.push(session),
    removeExpired: async (userId: string, now: Date) =>
      void cleared.push([userId, now]),
    findByTokenHash: async () => undefined,
    replace: async () => false,
    remove: async () => {},
  };
  setSystemTime(new Date("2027-01-01T00:00:00Z"));
  const first = await startSession(store, { id: "s1", userId: "user-1" });
  const second = await startSession(store, { id: "s2", userId: "user-1" });

  expect(first).toMatch(/^[\w-]{43}$/);
  expect(second).not.toBe(first);
  expect(added[0]).toEqual({
    id: "s1",
    userId: "user-1",
    refreshTokenHash: new Bun.CryptoHasher("sha256")
      .update(first)
      .digest("hex"),
    previousTokenHash: null,
    refreshedAt: null,
    expiresAt: new Date("2027-01-31T00:00:00Z"),
  });
  expect(cleared[0]).toEqual(["user-1", new Date("2027-01-01T00:00:00Z")]);
});

/** A store holding one Session, and the refresh token that started it. */
async function startedSession(ttlSeconds?: number) {
  const stored = new Map<string, Session>();
  const store = {
    add: async (session: Session) => void stored.set(session.id, session),
    removeExpired: async () => {},
    findByTokenHash: async (hash: string) =>
      [...stored.values()].find(
        (s) => s.refreshTokenHash === hash || s.previousTokenHash === hash,
      ),
    replace: async (session: Session, expectedHash: string) => {
      if (stored.get(session.id)?.refreshTokenHash !== expectedHash)
        return false;
      stored.set(session.id, session);
      return true;
    },
    remove: async (id: string) => void stored.delete(id),
  };
  const token = await startSession(
    store,
    { id: "s1", userId: "user-1" },
    ttlSeconds,
  );
  return { store, stored, token };
}

const later = (ms: number) => setSystemTime(new Date(Date.now() + ms));

test.each([
  [undefined, 2_592_000],
  [60, 60],
])(
  "a refresh with duration %p gives a new token and a new period of %p seconds",
  async (ttl, seconds) => {
    const { store, stored, token } = await startedSession(ttl);
    later(30_000);
    const refreshed = await refreshSession(store, token, ttl);
    const expiresAt = new Date(Date.now() + seconds * 1000);

    expect(refreshed).toMatchObject({ id: "s1", userId: "user-1" });
    expect(refreshed!.refreshToken).not.toBe(token);
    expect(stored.get("s1")!.expiresAt).toEqual(expiresAt);
    expect(JSON.stringify([...stored])).not.toContain(refreshed!.refreshToken);
  },
);

test.each([
  [10_000, true],
  [10_001, false],
])(
  "the previous token used %p ms after the refresh is refused; Session continues: %p",
  async (ms, continues) => {
    setSystemTime(new Date("2027-01-01T00:00:00Z"));
    const { store, token } = await startedSession();
    const { refreshToken } = (await refreshSession(store, token))!;
    later(ms);

    expect(await refreshSession(store, token)).toBeUndefined();
    expect(!!(await refreshSession(store, refreshToken))).toBe(continues);
  },
);

test("a failure before the exchange leaves the refresh token usable", async () => {
  const { store, stored, token } = await startedSession();
  const before = stored.get("s1");
  const failing = refreshSession(store, token, undefined, async (session) => {
    expect(session).toEqual({ id: "s1", userId: "user-1" });
    throw new Error("no database");
  });
  await expect(failing).rejects.toThrow("no database");
  expect(stored.get("s1")).toEqual(before);
  expect(await refreshSession(store, token)).toBeDefined();
});

test("of two refreshes at once with the same token, exactly one succeeds", async () => {
  const { store, stored, token } = await startedSession();
  const results = await Promise.all([
    refreshSession(store, token),
    refreshSession(store, token),
  ]);
  expect(results.filter(Boolean)).toHaveLength(1);
  expect(stored.size).toBe(1);
});

test("an unknown or expired refresh token is refused", async () => {
  const { store, token } = await startedSession(60);
  expect(await refreshSession(store, "unknown")).toBeUndefined();
  later(60_000);
  expect(await refreshSession(store, token)).toBeUndefined();
});
