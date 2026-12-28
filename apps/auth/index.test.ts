import { expect, test } from "bun:test";
import { exportSPKI, generateKeyPair } from "jose";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { privatePem, publicPem } from "./src/infrastructure/test-keys";

// `cwd` outside the application, so that no `.env` file supplies a setting.
const start = (env: Record<string, string>) =>
  Bun.spawn([process.execPath, resolve(import.meta.dir, "index.ts")], {
    cwd: tmpdir(),
    env: {
      ...process.env,
      JWT_PRIVATE_KEY: privatePem,
      JWT_PUBLIC_KEY: publicPem,
      // Never connected to: starting the server opens no connection.
      DATABASE_URL: "postgres://localhost:1/none",
      PORT: "0",
      ...env,
    },
    stdout: "pipe",
    stderr: "pipe",
  });

const otherKeys = await generateKeyPair("ES256", { extractable: true });

test.each([
  ["JWT_PRIVATE_KEY", ""],
  ["JWT_PRIVATE_KEY", "not a key"],
  ["JWT_PUBLIC_KEY", ""],
  ["JWT_PUBLIC_KEY", "not a key"],
  // A valid key, but of another pair.
  ["JWT_PUBLIC_KEY", await exportSPKI(otherKeys.publicKey)],
  ["DATABASE_URL", ""],
  ["ACCESS_TOKEN_TTL_SECONDS", "15m"],
  ["REFRESH_TOKEN_TTL_SECONDS", "0"],
])("the server does not start with %s %p", async (name, value) => {
  const server = start({ [name]: value });
  expect(await server.exited).not.toBe(0);
  expect(await server.stderr.text()).toContain(name);
});

test("the server starts with valid settings", async () => {
  const server = start({});
  try {
    const { value } = await server.stdout.getReader().read();
    expect(new TextDecoder().decode(value)).toStartWith("Listening on ");
  } finally {
    server.kill();
    await server.exited;
  }
});
