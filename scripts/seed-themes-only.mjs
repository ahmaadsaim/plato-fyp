// Loads storefront/themes into the `themes` table and touches nothing else.
// Local:       npm run db:seed-themes
// Production:  DATABASE_URL="postgres://..." npm run db:seed-themes
import dotenv from "dotenv";
import { Client } from "pg";
import { seedThemes } from "./seed-themes.mjs";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = new Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  await client.query("BEGIN");
  const count = await seedThemes(client);
  await client.query("COMMIT");
  console.log(`${count} themes written to database "${client.database}" on ${client.host}.`);
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("Seeding themes failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
