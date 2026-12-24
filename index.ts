import { routes } from "./src/infrastructure/routes";

const server = Bun.serve({ routes });

console.log(`Listening on ${server.url}`);
