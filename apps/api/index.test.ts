import { expect, test } from "bun:test";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { publicPem } from "./src/infrastructure/test-token";

// `cwd` outside the application, so that no `.env` file supplies a key.
// Never connected to: starting the server opens no connection.
const databaseUrl = "postgres://localhost:1/none";

const start = (key: string, url = databaseUrl) =>
  Bun.spawn([process.execPath, resolve(import.meta.dir, "index.ts")], {
    cwd: tmpdir(),
    env: {
      ...process.env,
      JWT_PUBLIC_KEY: key,
      DATABASE_URL: url,
      PORT: "0",
    },
    stdout: "pipe",
    stderr: "pipe",
  });

test.each(["", "not a key"])(
  "the server does not start with JWT_PUBLIC_KEY %p",
  async (key) => {
    const server = start(key);
    expect(await server.exited).not.toBe(0);
    expect(await server.stderr.text()).toContain("JWT_PUBLIC_KEY");
  },
);

test("the server does not start without DATABASE_URL", async () => {
  const server = start(publicPem, "");
  expect(await server.exited).not.toBe(0);
  expect(await server.stderr.text()).toContain("DATABASE_URL");
});

test("the server starts with a valid JWT_PUBLIC_KEY", async () => {
  const server = start(publicPem);
  try {
    const { value } = await server.stdout.getReader().read();
    expect(new TextDecoder().decode(value)).toStartWith("Listening on ");
  } finally {
    server.kill();
    await server.exited;
  }
});
