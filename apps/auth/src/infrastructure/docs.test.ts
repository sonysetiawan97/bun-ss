import { afterAll, expect, test } from "bun:test";
import { contract, createApi } from "./routes";
import { verify } from "./test-keys";

const server = Bun.serve({ port: 0, ...createApi(verify, []) });
afterAll(() => server.stop(true));

const get = (path: string) => fetch(new URL(path, server.url));

test("openapi.json matches the route definitions", async () => {
  // Run `bun run openapi` after changing a route.
  const committed = await Bun.file(
    new URL("../../openapi.json", import.meta.url),
  ).json();
  expect(committed).toEqual(contract);
});

test("GET /openapi.json and /docs show the API Contract of this service", async () => {
  expect(await (await get("/openapi.json")).json()).toEqual(contract);
  expect(await (await get("/docs")).text()).toContain('url: "/openapi.json"');
});
