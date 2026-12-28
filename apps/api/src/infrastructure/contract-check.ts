import { expect } from "bun:test";
import type { OpenApiDocument } from "@ss/http/openapi";
import { z } from "zod";
import { contract } from "./routes";

/** For API tests: checks a response against its schema in the API Contract and returns the body. */
export async function checkContract(
  response: Response,
  method: string,
  path: string,
  document: OpenApiDocument = contract,
): Promise<unknown> {
  const declared =
    document.paths[path]?.[method.toLowerCase()]?.responses[response.status];
  expect(
    declared,
    `${method} ${path} does not declare ${response.status}`,
  ).toBeDefined();
  const body = await response.json();
  z.fromJSONSchema(declared!.content["application/json"].schema).parse(body);
  return body;
}
