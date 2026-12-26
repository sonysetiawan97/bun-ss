import { tokenIssuer, tokenVerifier } from "@ss/auth";
import { exportPKCS8, exportSPKI, generateKeyPair } from "jose";

const { publicKey, privateKey } = await generateKeyPair("ES256", {
  extractable: true,
});

export const publicPem = await exportSPKI(publicKey);
export const privatePem = await exportPKCS8(privateKey);

export const verify = await tokenVerifier(publicPem);
export const issue = await tokenIssuer(privatePem);
