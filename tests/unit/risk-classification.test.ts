import { describe, it, expect } from "vitest";
import { classifyArticleRisk } from "@/src/modules/agents/risk/classify";

describe("classifyArticleRisk", () => {
  it("klasyfikuje komunikat miejski jako niskie ryzyko", () => {
    const result = classifyArticleRisk({
      title: "Objazdy w centrum miasta",
      lead: "Urząd miasta informuje o utrudnieniach drogowych.",
      content: "Od poniedziałku trwa remont ulicy, wprowadzono objazdy zgodnie z harmonogramem.",
    });

    expect(result.level).toBe("niskie");
  });

  it("klasyfikuje wypadek z ofiarami jako wysokie ryzyko", () => {
    const result = classifyArticleRisk({
      title: "Wypadek na skrzyżowaniu",
      lead: "Doszło do kolizji dwóch pojazdów.",
      content: "W wyniku wypadku jedna osoba jest ranna, trwa dochodzenie policji.",
    });

    expect(result.level).toBe("wysokie");
  });

  it("wysokie ryzyko ma priorytet nad niskim, gdy tekst zawiera oba sygnały", () => {
    const result = classifyArticleRisk({
      title: "Festyn miejski zakłócony przez wypadek",
      lead: "W trakcie festynu doszło do wypadku z udziałem uczestnika.",
      content: "Organizatorzy festynu podali harmonogram, ale impreza została przerwana po wypadku.",
    });

    expect(result.level).toBe("wysokie");
  });

  it("zwraca nieznane, gdy tekst nie zawiera jednoznacznych sygnałów", () => {
    const result = classifyArticleRisk({
      title: "Nowa kawiarnia w mieście",
      lead: "W centrum otworzono nowy lokal gastronomiczny.",
      content: "Właściciele zapraszają mieszkańców do odwiedzenia nowego miejsca.",
    });

    expect(result.level).toBe("nieznane");
  });

  it("traktuje nieznane ryzyko jako wymagające kontroli człowieka (nigdy domyślnie niskie)", () => {
    const result = classifyArticleRisk({ title: "a", lead: "b", content: "c" });
    expect(result.level).not.toBe("niskie");
  });
});
