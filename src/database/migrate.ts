import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db, sqlite } from "./client";

migrate(db, { migrationsFolder: "./src/database/migrations" });
console.log("Migracje bazy danych zakonczone pomyslnie.");
sqlite.close();
