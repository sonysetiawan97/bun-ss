import {
  base64url,
  errors,
  importPKCS8,
  importSPKI,
  jwtVerify,
  SignJWT,
} from "jose";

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

/**
 * Builds the signing of access tokens, 15 minutes long by default.
 * It rejects when the key is not an ES256 private key in PEM (PKCS #8).
 */
export async function tokenIssuer(privateKeyPem: string, ttlSeconds = 900) {
  const key = await importPKCS8(privateKeyPem, "ES256");
  return ({ id, role, sessionId }: Actor): Promise<string> => {
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT({ sub: id, role, sid: sessionId })
      .setProtectedHeader({ alg: "ES256" })
      .setIssuedAt(now)
      .setExpirationTime(now + ttlSeconds)
      .sign(key);
  };
}

export type IssueToken = Awaited<ReturnType<typeof tokenIssuer>>;

/** One user's login on one device. */
export interface Session {
  id: string;
  userId: string;
  refreshTokenHash: string;
  previousTokenHash: string | null;
  refreshedAt: Date | null;
  expiresAt: Date;
}

/** Where Sessions are kept. Each service implements it. */
export interface SessionStore {
  add(session: Session): Promise<void>;
  /** Removes the Sessions of the user that have expired at `now`. */
  removeExpired(userId: string, now: Date): Promise<void>;
  /** The Session whose current or previous refresh token has this hash. */
  findByTokenHash(hash: string): Promise<Session | undefined>;
  /**
   * Stores the Session only while its current hash is still `expectedHash`, in one atomic step,
   * and tells whether it did.
   */
  replace(session: Session, expectedHash: string): Promise<boolean>;
  remove(id: string): Promise<void>;
}

// A refresh token is random, so a plain hash is enough: there is nothing to guess.
async function hashToken(token: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

const newToken = () =>
  base64url.encode(crypto.getRandomValues(new Uint8Array(32)));

/** 30 days. */
const defaultSessionTtlSeconds = 2_592_000;

/**
 * Stores a new Session, 30 days long by default, and gives its refresh token.
 * It also clears the user's expired Sessions.
 */
export async function startSession(
  sessions: SessionStore,
  { id, userId }: { id: string; userId: string },
  ttlSeconds = defaultSessionTtlSeconds,
): Promise<string> {
  const token = newToken();
  const now = new Date();
  await sessions.removeExpired(userId, now);
  await sessions.add({
    id,
    userId,
    refreshTokenHash: await hashToken(token),
    previousTokenHash: null,
    refreshedAt: null,
    expiresAt: new Date(now.getTime() + ttlSeconds * 1000),
  });
  return token;
}

/** How long the replaced token is only rejected, so that two tabs can refresh together. */
const reuseWindowMs = 10_000;

/**
 * Exchanges a refresh token: its Session gets a new token and a new period, 30 days long by default.
 * Gives `undefined` for a token that is refused. Reuse of the previous token after 10 seconds
 * also removes the Session.
 * `beforeExchange` runs for an accepted token before anything is stored. Work that can fail goes
 * there: when it throws, the client's token stays usable.
 */
export async function refreshSession(
  sessions: SessionStore,
  token: string,
  ttlSeconds = defaultSessionTtlSeconds,
  beforeExchange?: (session: { id: string; userId: string }) => Promise<void>,
): Promise<{ id: string; userId: string; refreshToken: string } | undefined> {
  const hash = await hashToken(token);
  const session = await sessions.findByTokenHash(hash);
  const now = new Date();
  if (!session || session.expiresAt <= now) return;
  if (session.refreshTokenHash !== hash) {
    // The previous token, so the Session has been refreshed.
    if (now.getTime() - session.refreshedAt!.getTime() > reuseWindowMs)
      await sessions.remove(session.id);
    return;
  }
  await beforeExchange?.({ id: session.id, userId: session.userId });
  const refreshToken = newToken();
  const replaced = await sessions.replace(
    {
      ...session,
      refreshTokenHash: await hashToken(refreshToken),
      previousTokenHash: hash,
      refreshedAt: now,
      expiresAt: new Date(now.getTime() + ttlSeconds * 1000),
    },
    hash,
  );
  if (!replaced) return;
  return { id: session.id, userId: session.userId, refreshToken };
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
