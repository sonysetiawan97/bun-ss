import { tokenVerifier } from "@ss/auth";
import { exportSPKI, generateKeyPair, SignJWT } from "jose";

const { publicKey, privateKey } = await generateKeyPair("ES256");

/** For API tests: the public half of a test key, so that no Auth Service is needed. */
export const publicPem = await exportSPKI(publicKey);

export const verify = await tokenVerifier(publicPem);

/** The `id` of the user every test token belongs to. */
export const userId = "01a2b17c-12a8-7486-89e8-abe6bc9b60b8";

/** An access token, of the test user by default, signed with the test key. */
export function signToken(role = "user", expiresIn = "1m", sub = userId) {
  return new SignJWT({ sub, role, sid: "session-1" })
    .setProtectedHeader({ alg: "ES256" })
    .setExpirationTime(expiresIn)
    .sign(privateKey);
}
