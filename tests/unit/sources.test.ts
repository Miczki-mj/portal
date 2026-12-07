import { describe, it, expect } from "vitest";
import { hashContent } from "@/src/modules/sources/hash";
import { parseRssXml } from "@/src/modules/sources/fetchers/rss";
import { extractPageItem } from "@/src/modules/sources/fetchers/page";
import { parseRobotsTxt } from "@/src/modules/sources/robots";
import { isPrivateOrLoopbackIp } from "@/src/providers/http/safeFetch";
import { sourceInputSchema } from "@/src/shared/validation/source";

describe("hashContent", () => {
  it("daje ten sam hash dla identycznych danych", () => {
    const a = hashContent(["Tytul", "Opis", "https://example.com"]);
    const b = hashContent(["Tytul", "Opis", "https://example.com"]);
    expect(a).toBe(b);
  });

  it("daje inny hash gdy zmienia sie tresc", () => {
    const a = hashContent(["Tytul", "Opis", "https://example.com"]);
    const b = hashContent(["Tytul zmieniony", "Opis", "https://example.com"]);
    expect(a).not.toBe(b);
  });
});

describe("parseRssXml", () => {
  const sampleRss = `<?xml version="1.0"?>
<rss version="2.0">
  <channel>
    <title>Testowy kanal</title>
    <item>
      <title>Pierwsza wiadomosc</title>
      <link>https://example.com/1</link>
      <guid>https://example.com/1</guid>
      <description>Opis pierwszej wiadomosci</description>
      <pubDate>Mon, 01 Jan 2024 10:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Druga wiadomosc</title>
      <link>https://example.com/2</link>
      <guid>https://example.com/2</guid>
      <description>Opis drugiej wiadomosci</description>
    </item>
  </channel>
</rss>`;

  it("parsuje elementy kanalu RSS", async () => {
    const items = await parseRssXml(sampleRss);
    expect(items).toHaveLength(2);
    expect(items[0].title).toBe("Pierwsza wiadomosc");
    expect(items[0].externalId).toBe("https://example.com/1");
    expect(items[0].link).toBe("https://example.com/1");
  });
});

describe("extractPageItem", () => {
  it("wyciaga tytul i tekst ze strony HTML", () => {
    const html = `<html><head><title>Tytul strony</title></head><body><script>var x=1;</script><h1>Naglowek</h1><p>Tresc akapitu.</p></body></html>`;
    const item = extractPageItem(html, "https://example.com/strona");
    expect(item.title).toBe("Tytul strony");
    expect(item.summary).toContain("Tresc akapitu.");
    expect(item.summary).not.toContain("var x=1");
    expect(item.externalId).toBe("page");
  });
});

describe("parseRobotsTxt", () => {
  it("rozpoznaje reguly Disallow dla User-agent *", () => {
    const rules = parseRobotsTxt("User-agent: *\nDisallow: /admin\nDisallow: /prywatne\n");
    expect(rules.disallow).toEqual(["/admin", "/prywatne"]);
  });

  it("ignoruje reguly dla innych User-agent", () => {
    const rules = parseRobotsTxt("User-agent: GoogleBot\nDisallow: /tylko-google\n");
    expect(rules.disallow).toEqual([]);
  });
});

describe("isPrivateOrLoopbackIp (ochrona SSRF)", () => {
  it("blokuje loopback", () => {
    expect(isPrivateOrLoopbackIp("127.0.0.1")).toBe(true);
  });

  it("blokuje adresy prywatne", () => {
    expect(isPrivateOrLoopbackIp("192.168.1.1")).toBe(true);
    expect(isPrivateOrLoopbackIp("10.0.0.5")).toBe(true);
    expect(isPrivateOrLoopbackIp("172.16.0.1")).toBe(true);
  });

  it("przepuszcza adresy publiczne", () => {
    expect(isPrivateOrLoopbackIp("8.8.8.8")).toBe(false);
  });
});

describe("sourceInputSchema", () => {
  it("akceptuje poprawne zrodlo RSS", () => {
    const result = sourceInputSchema.safeParse({
      name: "Testowe zrodlo",
      url: "https://example.com/rss.xml",
      type: "rss",
    });
    expect(result.success).toBe(true);
  });

  it("odrzuca nieprawidlowy adres URL", () => {
    const result = sourceInputSchema.safeParse({
      name: "Testowe zrodlo",
      url: "nie-jest-to-url",
      type: "rss",
    });
    expect(result.success).toBe(false);
  });
});
