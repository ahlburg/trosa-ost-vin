import { describe, expect, it } from "vitest";
import {
  imageType,
  parseSystembolagetProduct,
  systembolagetPageUrl,
  systembolagetSearchUrl,
} from "@/lib/systembolaget";

const page = "https://www.systembolaget.se/produkt/vin/barolo-230501/";

describe("bilder från systembolaget.se", () => {
  it("godtar artikelnummer och länkar till produktsidor", () => {
    expect(systembolagetPageUrl(" 230501 ")).toBe("https://www.systembolaget.se/230501");
    expect(systembolagetPageUrl("Nr 230501")).toBe("https://www.systembolaget.se/230501");
    expect(systembolagetPageUrl(page)).toBe(page);
    expect(systembolagetPageUrl(`${page}?utm=x#y`)).toBe(page);
    expect(systembolagetPageUrl("systembolaget.se/produkt/vin/barolo-230501/")).toBe(page);
  });
  it("nekar allt annat", () => {
    for (const input of [
      "",
      "barolo",
      "https://www.systembolaget.se/",
      "https://www.systembolaget.se/sortiment/vin/",
      "https://www.systembolaget.se.evil.example/produkt/vin/a-1/",
      "https://x@www.systembolaget.se/produkt/vin/a-1/",
      "https://www.systembolaget.se:8080/produkt/vin/a-1/",
      "https://www.systembolaget.se/produkt/../konto/a/",
      "file:///produkt/vin/a-1/",
    ])
      expect(systembolagetPageUrl(input), input).toBeNull();
  });
  it("läser namn och bild ur produktsidan", () => {
    const image = "https://product-cdn.systembolaget.se/productimages/1630/1630_400.png";
    expect(
      parseSystembolagetProduct(
        `<meta property="og:title" content="Barolo Serralunga d&#x27;Alba, 2020"/><meta content="${image}?q=75&amp;w=2" property="og:image"/>`,
      ),
    ).toEqual({ title: "Barolo Serralunga d'Alba, 2020", imageUrl: image });
  });
  it("tar inte bilder från andra ställen", () => {
    for (const src of [
      "https://www.systembolaget.se/images/logo.png",
      "https://evil.example/productimages/1/1_400.png",
      "",
    ])
      expect(
        parseSystembolagetProduct(`<meta property="og:image" content="${src}">`).imageUrl,
      ).toBeNull();
  });
  it("känner igen bildformatet på innehållet", () => {
    const bytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
    expect(imageType(bytes("\x89PNG\r\n\x1a\n...."))).toBe("image/png");
    expect(imageType(bytes("\xff\xd8\xff\xe0"))).toBe("image/jpeg");
    expect(imageType(bytes("RIFF1234WEBPVP8 "))).toBe("image/webp");
    expect(imageType(bytes("<!DOCTYPE html>"))).toBeNull();
  });
  it("söker på producent och namn", () => {
    expect(systembolagetSearchUrl(" Fontanafredda  Barolo ")).toBe(
      "https://www.systembolaget.se/sortiment/?q=Fontanafredda%20Barolo",
    );
    expect(systembolagetSearchUrl(" ")).toBe("https://www.systembolaget.se/sortiment/");
  });
});
