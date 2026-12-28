import {
  afterAll,
  afterEach,
  expect,
  setSystemTime,
  spyOn,
  test,
} from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileDestination } from "@ss/logger/file";

const dir = mkdtempSync(`${tmpdir()}/logger-`);
afterAll(() => rmSync(dir, { recursive: true, force: true }));
afterEach(() => {
  setSystemTime();
});

test("appends to the file of the UTC date, a new one after midnight", async () => {
  const write = fileDestination(dir);
  setSystemTime(new Date("2026-12-31T23:59:59.999Z"));
  write("first");
  write("second");
  setSystemTime(new Date("2027-01-01T00:00:00.000Z"));
  write("third");
  expect(await Bun.file(`${dir}/26/12/31/log`).text()).toBe("first\nsecond\n");
  expect(await Bun.file(`${dir}/27/01/01/log`).text()).toBe("third\n");
});

test("reports a failed write to stderr instead of throwing", async () => {
  const stderr = spyOn(console, "error").mockImplementation(() => {});
  try {
    await Bun.write(`${dir}/taken`, "");
    fileDestination(`${dir}/taken`)("lost");
    expect(stderr).toHaveBeenCalledWith(
      "Cannot write the log file:",
      expect.any(Error),
    );
  } finally {
    stderr.mockRestore();
  }
});
