export const roles = ["user", "admin"] as const;

export type Role = (typeof roles)[number];

export interface User {
  id: string;
  /** As `normalizeEmail` gives it. */
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
  updatedBy: string;
  deletedAt: Date | null;
  deletedBy: string | null;
}

export const passwordMinLength = 12;
/** The longest address mail can carry, which the unique index can hold. */
export const emailMaxLength = 254;
export const emailPattern =
  /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

/** The stored form of an email, so that one address is one user. */
export const normalizeEmail = (email: string) => email.toLowerCase();

export class InvalidUserError extends Error {}

/** Throws `InvalidUserError` when a new user breaks a rule. */
export function checkNewUser(email: string, password: string): void {
  if (email.length > emailMaxLength || !emailPattern.test(email))
    throw new InvalidUserError(
      `The email must be an address of at most ${emailMaxLength} characters`,
    );
  if (password.length < passwordMinLength)
    throw new InvalidUserError(
      `The password must have at least ${passwordMinLength} characters`,
    );
}

export class EmailTakenError extends Error {
  constructor() {
    super("The email is already taken");
  }
}

export class InvalidRefreshTokenError extends Error {
  constructor() {
    super("Refresh token is invalid");
  }
}

/** One error for both causes, so that an answer does not tell which emails exist. */
export class InvalidCredentialsError extends Error {
  constructor() {
    super("Email or password is wrong");
  }
}
