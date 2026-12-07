import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-events.sqlite";
let closeDb: () => void;

describe("Wydarzenia (integracyjny)", () => {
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

  it("wydarzenie dodane ręcznie wymaga akceptacji", async () => {
    const { createEvent } = await import("@/src/modules/events/mutations");

    const event = createEvent({
      title: "Festyn miejski",
      description: "Festyn z muzyką i jedzeniem.",
      startsAt: "2027-06-01T10:00:00.000Z",
      location: "Rynek",
      status: "oczekuje",
    });

    expect(event.status).toBe("oczekuje");
  });

  it("wydarzenie z zatwierdzonego źródła jest publikowane automatycznie", async () => {
    const { createSource } = await import("@/src/modules/sources/mutations");
    const { createEventFromSource } = await import("@/src/modules/events/mutations");

    const source = createSource({ name: "Urząd Miasta (eventy)", url: "https://example.com/um-events.xml", type: "rss" });

    const event = createEventFromSource(
      {
        title: "Sesja rady miasta",
        description: "Transmisja na żywo z sesji.",
        startsAt: "2027-06-05T09:00:00.000Z",
        location: "Urząd Miasta",
      },
      source.id,
      true
    );

    expect(event.status).toBe("zatwierdzone");
  });

  it("wydarzenie z nieautoryzowanego źródła mimo wszystko wymaga akceptacji", async () => {
    const { createSource } = await import("@/src/modules/sources/mutations");
    const { createEventFromSource } = await import("@/src/modules/events/mutations");

    const source = createSource({ name: "Niezweryfikowane źródło", url: "https://example.com/nieznane.xml", type: "rss" });

    const event = createEventFromSource(
      {
        title: "Impreza ogłoszona przez niezweryfikowane źródło",
        description: "Opis.",
        startsAt: "2027-06-10T09:00:00.000Z",
        location: "Park",
      },
      source.id,
      false
    );

    expect(event.status).toBe("oczekuje");
  });

  it("widok nadchodzących zatwierdzonych wydarzeń pokazuje tylko status zatwierdzone i w przyszłości", async () => {
    const { listUpcomingApprovedEvents } = await import("@/src/modules/events/queries");
    const { setEventStatus, createEvent } = await import("@/src/modules/events/mutations");

    const past = createEvent({
      title: "Wydarzenie z przeszłości",
      description: "Opis.",
      startsAt: "2020-01-01T10:00:00.000Z",
      location: "Rynek",
      status: "zatwierdzone",
    });
    void past;

    const upcoming = listUpcomingApprovedEvents();
    expect(upcoming.every((e) => e.status === "zatwierdzone")).toBe(true);
    expect(upcoming.some((e) => e.title === "Wydarzenie z przeszłości")).toBe(false);
    expect(upcoming.some((e) => e.title === "Sesja rady miasta")).toBe(true);

    const toReject = listUpcomingApprovedEvents()[0];
    setEventStatus(toReject.id, "odrzucone");
    expect(listUpcomingApprovedEvents().some((e) => e.id === toReject.id)).toBe(false);
  });
});
