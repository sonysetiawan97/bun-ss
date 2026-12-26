import { tokenVerifier } from "@ss/auth";
import { exportSPKI, generateKeyPair, SignJWT } from "jose";

const { publicKey, privateKey } = await generateKeyPair("ES256");

/** For API tests: the public half of a test key, so that no Auth Service is needed. */
export const publicPem = await exportSPKI(publicKey);

export const verify = await tokenVerifier(publicPem);

/** An access token of the user `user-1`, signed with the test key. */
export function signToken(role = "user", expiresIn = "1m") {
  return new SignJWT({ sub: "user-1", role, sid: "session-1" })
    .setProtectedHeader({ alg: "ES256" })
    .setExpirationTime(expiresIn)
    .sign(privateKey);
}
