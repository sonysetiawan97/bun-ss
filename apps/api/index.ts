import { tokenVerifier } from "@ss/auth";
import { openDatabase } from "./src/infrastructure/database/database";
import { productRepository } from "./src/infrastructure/database/products";
import { appRoutes, createApi } from "./src/infrastructure/routes";

const verify = await tokenVerifier(process.env.JWT_PUBLIC_KEY ?? "").catch(
  (cause) => {
    throw new Error(
      "JWT_PUBLIC_KEY must be set to an ES256 public key in PEM format",
      { cause },
    );
  },
);

// Opens no connection yet, and never migrates: that is `bun run db:migrate`.
const products = productRepository(openDatabase(process.env.DATABASE_URL));

const server = Bun.serve(createApi(verify, appRoutes(products)));

console.log(`Listening on ${server.url}`);
