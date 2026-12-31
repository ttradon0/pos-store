import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
  // ให้ drizzle-kit ดูแลเฉพาะ schema public (ไม่ยุ่งกับ auth/storage ของ Supabase)
  schemaFilter: ["public"],
  entities: { roles: { provider: "supabase" } },
});
