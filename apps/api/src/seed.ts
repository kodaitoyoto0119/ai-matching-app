import { SEED_USERS } from "./seed-data.js";
import { upsertUser } from "./users.js";

export async function seedDatabase(): Promise<number> {
  for (const user of SEED_USERS) {
    await upsertUser(user);
  }
  return SEED_USERS.length;
}

const invokedDirectly = process.argv[1]?.includes("seed.ts");
if (invokedDirectly) {
  seedDatabase()
    .then((n) => {
      console.log(`seeded ${n} users`);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
