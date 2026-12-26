import { register } from "../src/application/register";
import { openDatabase } from "../src/infrastructure/database/database";
import { userRepository } from "../src/infrastructure/database/users";
import { newUser } from "../src/infrastructure/http/users";

// The password is asked for, so that it stays out of the shell history.
const input = newUser.safeParse({
  email: process.argv[2],
  password: prompt("Password (at least 12 characters):"),
});
if (!input.success) {
  console.error("Usage: bun run add-admin <email>");
  for (const { path, message } of input.error.issues)
    console.error(`${path.join(".")}: ${message}`);
  process.exit(1);
}

const sql = openDatabase(process.env.DATABASE_URL);
try {
  const { id } = await register(userRepository(sql), input.data, "admin");
  console.log(`Added admin ${id}`);
} finally {
  await sql.close();
}
