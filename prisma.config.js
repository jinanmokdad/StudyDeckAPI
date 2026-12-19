import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
    schema: "prisma/schema.prisma",
    datasource: {
        // Must be the Supabase session-mode pooler (port 5432):
        // db push doesn't work through the transaction pooler (port 6543).
        url: env("DATABASE_URL")
    }
});
