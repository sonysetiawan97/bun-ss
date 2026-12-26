import { tokenIssuer, tokenVerifier } from "@ss/auth";
import { openDatabase } from "./src/infrastructure/database/database";
import { sessionStore } from "./src/infrastructure/database/sessions";
import { userRepository } from "./src/infrastructure/database/users";
import { appRoutes, createApi } from "./src/infrastructure/routes";

/** A duration from the environment, or `undefined` for the default. */
function seconds(name: string) {
  const value = process.env[name];
  if (!value) return;
  if (!/^[1-9]\d*$/.test(value))
    throw new Error(`${name} must be a whole number of seconds above 0`);
  return Number(value);
}
const refreshTtl = seconds("REFRESH_TOKEN_TTL_SECONDS");

const issue = await tokenIssuer(
  process.env.JWT_PRIVATE_KEY ?? "",
  seconds("ACCESS_TOKEN_TTL_SECONDS"),
).catch((cause) => {
  throw new Error(
    "JWT_PRIVATE_KEY must be set to an ES256 private key in PEM (PKCS #8) format",
    { cause },
  );
});
const verify = await tokenVerifier(process.env.JWT_PUBLIC_KEY ?? "").catch(
  (cause) => {
    throw new Error(
      "JWT_PUBLIC_KEY must be set to an ES256 public key in PEM format",
      { cause },
    );
  },
);

// Opens no connection yet, and never migrates: that is `bun run db:migrate:auth`.
const sql = openDatabase(process.env.DATABASE_URL);

const server = Bun.serve({
  port: process.env.PORT || 3001,
  ...createApi(
    verify,
    appRoutes(userRepository(sql), sessionStore(sql), issue, refreshTtl),
  ),
});

console.log(`Listening on ${server.url}`);
