import type { IssueToken, SessionStore } from "@ss/auth";
import { HttpError, route, type Route } from "@ss/http";
import { z } from "zod";
import { login } from "../../application/login";
import { logout } from "../../application/logout";
import { refresh } from "../../application/refresh";
import { register } from "../../application/register";
import { terminate } from "../../application/terminate";
import type { UserRepository } from "../../application/user-repository";
import {
  EmailTakenError,
  InvalidCredentialsError,
  InvalidRefreshTokenError,
  roles,
} from "../../domain/user";
import { getActor } from "../auth";

/** What a new user must give, also to the script that makes an admin. */
export const newUser = z.object({
  // The longest address mail can carry, which the unique index can hold.
  email: z.email().max(254),
  password: z.string().min(12),
});

// Looser than `newUser`: any wrong email or password must answer `401`.
const credentials = z.object({
  // PostgreSQL cannot compare text with a NUL character.
  email: z.string().regex(/^[^\0]+$/),
  password: z.string().min(1),
});

function unauthenticated(error: unknown): never {
  if (
    error instanceof InvalidCredentialsError ||
    error instanceof InvalidRefreshTokenError
  )
    throw new HttpError("UNAUTHENTICATED", error.message);
  throw error;
}

export function userRoutes(
  users: UserRepository,
  sessions: SessionStore,
  issue: IssueToken,
  refreshTtlSeconds?: number,
): Route[] {
  const tokens = z.object({
    accessToken: z.string(),
    refreshToken: z.string(),
  });
  return [
    route({
      method: "POST",
      path: "/auth/register",
      access: "public",
      body: newUser,
      response: z.object({
        id: z.uuid(),
        email: z.string(),
        role: z.enum(roles),
      }),
      status: 201,
      errors: ["CONFLICT"],
      handler: ({ body }) =>
        register(users, body).then(
          // Picked, so that the password hash never leaves.
          ({ id, email, role }) => ({ id, email, role }),
          (error) => {
            if (error instanceof EmailTakenError)
              throw new HttpError("CONFLICT", error.message);
            throw error;
          },
        ),
    }),
    route({
      method: "POST",
      path: "/auth/login",
      access: "public",
      body: credentials,
      response: tokens,
      errors: ["UNAUTHENTICATED"],
      handler: ({ body }) =>
        login(users, sessions, issue, body, refreshTtlSeconds).catch(
          unauthenticated,
        ),
    }),
    route({
      method: "POST",
      path: "/auth/refresh",
      access: "public",
      body: z.object({ refreshToken: z.string().min(1) }),
      response: tokens,
      errors: ["UNAUTHENTICATED"],
      handler: ({ body }) =>
        refresh(
          users,
          sessions,
          issue,
          body.refreshToken,
          refreshTtlSeconds,
        ).catch(unauthenticated),
    }),
    route({
      method: "POST",
      path: "/auth/logout",
      access: "authenticated",
      response: z.null(),
      handler: ({ request }) =>
        logout(sessions, getActor(request)!).then(() => null),
    }),
    route({
      method: "POST",
      path: "/auth/terminate",
      access: "authenticated",
      response: z.null(),
      handler: ({ request }) =>
        terminate(sessions, getActor(request)!).then(() => null),
    }),
  ];
}
