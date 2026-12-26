import { expect, test } from "bun:test";
import { checkPrivilege, ForbiddenError, tokenVerifier } from "@ss/auth";
import { exportSPKI, generateKeyPair, SignJWT, type JWTPayload } from "jose";

const { publicKey, privateKey } = await generateKeyPair("ES256");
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
