import { afterAll, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const project = await mkdtemp(join(tmpdir(), "ss-pack-"));
afterAll(() => rm(project, { recursive: true }));

async function run(cwd: string, ...command: string[]) {
  const { exitCode, stdout, stderr } = await Bun.$`${command}`
    .cwd(cwd)
    .quiet()
    .nothrow();
  expect(exitCode, `${command.join(" ")}\n${stdout}${stderr}`).toBe(0);
  return stdout.toString();
}

/** Packs a Library and unpacks it the way an install does. */
async function install(name: string) {
  const source = resolve(import.meta.dir, name);
  const target = join(project, "node_modules/@ss", name);
  await Bun.$`mkdir -p ${target}`;
  const archives = join(project, name);
  await run(source, process.execPath, "pm", "pack", "--destination", archives);
  const [archive] = await Array.fromAsync(new Bun.Glob("*.tgz").scan(archives));
  await run(
    archives,
    "tar",
    "-xzf",
    archive!,
    "-C",
    target,
    "--strip-components=1",
  );
}

test.each([
  ["auth", ["@ss/auth"], "tokenVerifier"],
  ["http", ["@ss/http", "@ss/http/openapi"], "toOpenApi"],
  ["logger", ["@ss/logger", "@ss/logger/file"], "fileDestination"],
  ["query", ["@ss/query", "@ss/query/sql"], "toSql"],
])("Node imports the packed Library %s", async (name, entries, exported) => {
  await install(name);
  if (name === "auth")
    await Bun.$`ln -s ${resolve(import.meta.dir, "auth/node_modules/jose")} ${join(project, "node_modules/jose")}`;
  const script = `
    const entries = ${JSON.stringify(entries)};
    const all = await Promise.all(entries.map((entry) => import(entry)));
    console.log(Object.keys(Object.assign({}, ...all)).join());`;
  const names = await run(project, "node", "--input-type=module", "-e", script);
  expect(names.trim().split(",")).toContain(exported);
});
