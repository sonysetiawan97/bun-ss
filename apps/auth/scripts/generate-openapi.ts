import { contract } from "../src/infrastructure/routes";

await Bun.write(
  new URL("../openapi.json", import.meta.url),
  `${JSON.stringify(contract, null, 2)}\n`,
);
