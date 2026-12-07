import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-classifieds.sqlite";
let closeDb: () => void;

describe("Ogłoszenia (integracyjny)", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();
  });

  afterAll(() => {
    closeDb();
    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
    }
  });

  it("nowe ogłoszenie zawsze wymaga akceptacji — nigdy nie jest widoczne od razu", async () => {
    const { createClassified } = await import("@/src/modules/classifieds/mutations");
    const { listApprovedClassifieds } = await import("@/src/modules/classifieds/queries");

    const item = createClassified({
      title: "Sprzedam rower",
      content: "Rower w dobrym stanie.",
      category: "sprzedam",
      contactInfo: "tel. 600 000 000",
    });

    expect(item.status).toBe("oczekuje");
    expect(listApprovedClassifieds().some((c) => c.id === item.id)).toBe(false);
  });

  it("po zatwierdzeniu ogłoszenie jest widoczne, po odrzuceniu — zapisany jest powód", async () => {
    const { createClassified, approveClassified, rejectClassified } = await import(
      "@/src/modules/classifieds/mutations"
    );
    const { listApprovedClassifieds, getClassifiedById } = await import("@/src/modules/classifieds/queries");

    const toApprove = createClassified({
      title: "Oddam za darmo kanapę",
      content: "Kanapa do odebrania osobiście.",
      category: "oddam_za_darmo",
      contactInfo: "email@example.com",
    });
    approveClassified(toApprove.id);
    expect(listApprovedClassifieds().some((c) => c.id === toApprove.id)).toBe(true);

    const toReject = createClassified({
      title: "Podejrzane ogłoszenie",
      content: "Treść podejrzanej reklamy.",
      category: "sprzedam",
      contactInfo: "nieznany@example.com",
    });
    rejectClassified(toReject.id, "Podejrzana treść reklamowa.");

    const rejected = getClassifiedById(toReject.id);
    expect(rejected?.status).toBe("odrzucone");
    expect(rejected?.rejectionReason).toBe("Podejrzana treść reklamowa.");
  });

  it("filtruje zatwierdzone ogłoszenia po kategorii", async () => {
    const { createClassified, approveClassified } = await import("@/src/modules/classifieds/mutations");
    const { listApprovedClassifieds } = await import("@/src/modules/classifieds/queries");

    const job = createClassified({
      title: "Szukam pracownika",
      content: "Firma poszukuje pracownika na pół etatu.",
      category: "praca",
      contactInfo: "hr@example.com",
    });
    approveClassified(job.id);

    const jobsOnly = listApprovedClassifieds("praca");
    expect(jobsOnly.every((c) => c.category === "praca")).toBe(true);
    expect(jobsOnly.some((c) => c.id === job.id)).toBe(true);
  });
});
