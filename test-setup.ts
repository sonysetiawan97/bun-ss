import { afterAll } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Keeps test runs out of the development server's log folder.
// Applies only when `bun test` starts in the repository root: in an application folder Bun does not
// read the root bunfig.toml, so the tests write to that log folder (`apps/api/logs` by default).
const logDir = mkdtempSync(join(tmpdir(), "bun-ss-test-logs-"));
process.env.LOG_DIR = logDir;
afterAll(() => rmSync(logDir, { recursive: true, force: true }));
