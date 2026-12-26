import { errors, importSPKI, jwtVerify } from "jose";

/** The person or system on whose behalf an operation runs. */
export interface Actor {
  id: string;
  role: string;
  sessionId: string;
}

/**
 * Builds the check of access tokens. It rejects when the key is not an ES256 public key in PEM.
 * The check gives `undefined` for a token that must not be trusted.
 */
export async function tokenVerifier(publicKeyPem: string) {
  const key = await importSPKI(publicKeyPem, "ES256");
  return async (token: string): Promise<Actor | undefined> => {
    try {
      const { payload } = await jwtVerify(token, key, {
        // Only ES256: the token must not choose how it is checked.
        algorithms: ["ES256"],
        // Without it, a token that never expires would pass.
        requiredClaims: ["exp"],
      });
      const { sub: id, role, sid: sessionId } = payload;
      if (
        typeof id !== "string" ||
        typeof role !== "string" ||
        typeof sessionId !== "string"
      )
        return;
      return { id, role, sessionId };
    } catch (error) {
      if (!(error instanceof errors.JOSEError)) throw error;
    }
  };
}

export class ForbiddenError extends Error {
  constructor(privilege: string) {
    super(`Missing Privilege: ${privilege}`);
  }
}

/** Throws unless the Role has the Privilege. Each service says which Privileges its Roles have. */
export function checkPrivilege(
  privilegesByRole: Readonly<Record<string, readonly string[]>>,
  role: string,
  privilege: string,
): void {
  // `hasOwn`, so that a Role named `constructor` finds nothing.
  if (
    !Object.hasOwn(privilegesByRole, role) ||
    !privilegesByRole[role]!.includes(privilege)
  )
    throw new ForbiddenError(privilege);
}
