import { describe, it, expect } from "vitest";
import { detectCasualtyContradiction } from "@/src/modules/agents/redaktor/contradiction";

describe("detectCasualtyContradiction", () => {
  it("nie zgłasza sprzeczności gdy liczby się zgadzają", () => {
    const result = detectCasualtyContradiction(
      "W wypadku 2 osoby zostały ranne.",
      "W wypadku na obwodnicy 2 osoby zostały ranne, trwa dochodzenie."
    );
    expect(result.hasContradiction).toBe(false);
  });

  it("zgłasza sprzeczność gdy liczba ofiar się różni", () => {
    const result = detectCasualtyContradiction(
      "W wypadku 2 osoby zostały ranne.",
      "W wypadku 5 osób zostało rannych, informacje nadal się potwierdzają."
    );
    expect(result.hasContradiction).toBe(true);
    expect(result.details).toContain("2");
    expect(result.details).toContain("5");
  });

  it("nie zgłasza sprzeczności gdy żaden tekst nie zawiera liczb ofiar", () => {
    const result = detectCasualtyContradiction("Trwa remont ulicy.", "Remont zakończy się w piątek.");
    expect(result.hasContradiction).toBe(false);
  });
});
