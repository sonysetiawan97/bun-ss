import { api } from "./src/infrastructure/routes";

const server = Bun.serve(api);

console.log(`Listening on ${server.url}`);
