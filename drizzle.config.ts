import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL ?? "";
const isRemote = !/localhost|127\.0\.0\.1/.test(url);

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  dbCredentials: {
    url,
    ...(isRemote ? { ssl: { rejectUnauthorized: false } } : {}),
  },
});