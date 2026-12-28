import { expect, test } from "bun:test";
import { InvalidUserError, type User } from "../domain/user";
import { inMemoryUserRepository } from "./in-memory-repositories";
import { register } from "./register";

const input = { email: "ada@example.com", password: "a".repeat(12) };

test.each([
  [{ password: "a".repeat(11) }, "password"],
  [{ email: "nobody" }, "email"],
  [{ email: `${"a".repeat(250)}@example.com` }, "email"],
])(
  "refuses %j, for an admin too, and stores nothing",
  async (fields, field) => {
    const users: User[] = [];
    for (const role of ["user", "admin"] as const) {
      const attempt = register(
        inMemoryUserRepository(users),
        { ...input, ...fields },
        role,
      );
      await expect(attempt).rejects.toThrow(InvalidUserError);
      await expect(attempt).rejects.toThrow(field);
    }
    expect(users).toEqual([]);
  },
);

test("takes a password of 12 characters", async () => {
  const users: User[] = [];
  await register(inMemoryUserRepository(users), input);
  expect(users).toHaveLength(1);
});

test("stores the email in lower case and the password as a hash", async () => {
  const user = await register(inMemoryUserRepository(), {
    ...input,
    email: "Ada@Example.com",
  });
  expect(user.email).toBe("ada@example.com");
  expect(
    await Bun.password.verify(input.password, user.passwordHash),
  ).toBeTrue();
});

test("gives the Role user, as its own creator", async () => {
  const user = await register(inMemoryUserRepository(), input);
  expect(user).toMatchObject({
    role: "user",
    createdBy: user.id,
    updatedBy: user.id,
  });
});
