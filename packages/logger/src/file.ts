import { appendFileSync, mkdirSync } from "node:fs";
import type { Destination } from "./index.ts";

/** Appends each line to `{dir}/{yy}/{mm}/{dd}/log`, by UTC date. */
export function fileDestination(dir: string): Destination {
  return (line) => {
    const date = new Date().toISOString();
    const folder = `${dir}/${date.slice(2, 4)}/${date.slice(5, 7)}/${date.slice(8, 10)}`;
    try {
      // shortcut: synchronous writes block the event loop, buffer them when log volume hurts latency.
      mkdirSync(folder, { recursive: true });
      appendFileSync(`${folder}/log`, `${line}\n`);
    } catch (error) {
      console.error("Cannot write the log file:", error);
    }
  };
}
