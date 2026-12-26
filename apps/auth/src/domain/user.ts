export const roles = ["user", "admin"] as const;

export type Role = (typeof roles)[number];

export interface User {
  id: string;
  /** In lower case, so that one address is one user. */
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
