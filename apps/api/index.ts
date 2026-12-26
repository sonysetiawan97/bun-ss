import { tokenVerifier } from "@ss/auth";
import { createApi } from "./src/infrastructure/routes";

const verify = await tokenVerifier(process.env.JWT_PUBLIC_KEY ?? "").catch(
  (cause) => {
    throw new Error(
      "JWT_PUBLIC_KEY must be set to an ES256 public key in PEM format",
      { cause },
    );
  },
);

const server = Bun.serve(createApi(verify));

console.log(`Listening on ${server.url}`);
