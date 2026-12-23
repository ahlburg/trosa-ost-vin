import { describe, expect, it } from "vitest";
import {
  foldText,
  isVingruppenImage,
  mergeFormFields,
  certainHit,
  hitImages,
  parseVingruppenGrapes,
  parseVingruppenSearch,
  searchTerms,
  toFormFields,
  vingruppenDownloadUrl,
  type VingruppenRow,
} from "@/lib/vingruppen";

const row: VingruppenRow = {
  id: 1,
  art_nr: "7567",
  namn: "Rotari Brut Riserva",
  argang: "2020",
  utan_argang: false,
  producent: "Mezzacorona",
  kategori: "Mousserande viner",
  land: "Italien",
  region: "Trento",
  pris_exkl_moms: 305.9,
  volym_ml: 1500,
  antal_flaskor: 1,
  forpackning: null,
  antal_per_kolli: 3,
  sortiment: "FS",
  ekologiskt: false,
  prislista_datum: "2026-12-23",
};
const card = (slug: string, img: string, title: string, ml: number, art: string) =>
  `<article class=list-img-item data-bottlesperpackage=6><figure><a href="/sv/${slug}/" title="x"><picture><source type=image/webp data-srcset="${img}?preset=ilvmwp"><img class=js-lazy data-src="${img}?preset=ilvm" alt="x"></picture></a></figure><a href="/sv/${slug}/"><h4>${title}</h4></a><ul class="item-data"><li>Mezzacorona <li>Italien <li class=data-item>${ml} ml <li class=data-item>Art.nr ${art} </ul></article>`;
const dir = "/globalassets/commerce/wineagency/mezzacorona";

describe("Vingruppens prislista", () => {
  it("söker utan accenter och tar bort jokertecken", () => {
    expect(foldText("Château d’Yquem Ö")).toBe("chateau d'yquem o");
    expect(searchTerms("  Crémant  100%_ ")).toEqual(["cremant", "100"]);
    expect(searchTerms("%%")).toEqual([]);
  });
  it("översätter en rad till vinformulärets fält", () => {
    expect(toFormFields(row)).toEqual({
      producer: "Mezzacorona",
      name: "Rotari Brut Riserva",
      vintage: "2020",
      category: "Mousserande",
      country: "Italien",
      region: "Trento",
      bottle_size_ml: "1500",
      purchase_price_ex_vat: "305.9",
      supplier: "Vingruppen",
    });
    const odd = toFormFields({
      ...row,
      argang: null,
      utan_argang: true,
      kategori: "Grappa",
      pris_exkl_moms: null,
    });
    expect(odd).toMatchObject({ vintage: "NV", category: "", purchase_price_ex_vat: "" });
  });
  it("skriver inte över ifyllda fält på ett befintligt vin, utom inköpspris och leverantör", () => {
    const current = {
      ...toFormFields(row),
      name: "Eget namn",
      region: "",
      purchase_price_ex_vat: "250",
      supplier: "Annan",
      bottle_price_inc_vat: "900",
    };
    expect(mergeFormFields(current, row, false)).toMatchObject({
      name: "Eget namn",
      region: "Trento",
      purchase_price_ex_vat: "305.9",
      supplier: "Vingruppen",
      bottle_price_inc_vat: "900",
    });
    expect(
      mergeFormFields(current, { ...row, pris_exkl_moms: null }, false).purchase_price_ex_vat,
    ).toBe("250");
    expect(mergeFormFields(current, row, true)).toMatchObject({
      name: "Rotari Brut Riserva",
      bottle_price_inc_vat: "900",
    });
  });
});

describe("bilder från vingruppen.se", () => {
  it("lägger rätt flaskstorlek först och visar bara rätt artikel", () => {
    const html =
      card("rotari-750", `${dir}/liten.jpg`, "Rotari Brut Riserva, 2022", 750, "7567") +
      card("rotari-1500", `${dir}/magnum.jpg`, "Rotari Brut Riserva, 2020", 1500, "7567") +
      card("annat", `${dir}/annat.jpg`, "Ch&#226;teau, 2020", 1500, "999");
    const images = hitImages(parseVingruppenSearch(html, row));
    expect(images.map((i) => i.imageUrl)).toEqual([
      `https://www.vingruppen.se${dir}/magnum.jpg`,
      `https://www.vingruppen.se${dir}/liten.jpg`,
    ]);
    expect(images[0]).toMatchObject({
      sameArticle: true,
      details: "1500 ml, art.nr 7567",
      pageUrl: "https://www.vingruppen.se/sv/rotari-1500/",
    });
    const byName = hitImages(parseVingruppenSearch(html, { ...row, art_nr: null }));
    expect(byName).toHaveLength(3);
    expect(byName.some((i) => i.title === "Château, 2020" && !i.sameArticle)).toBe(true);
  });
  it("godtar bara produktbilder på vingruppen.se", () => {
    expect(isVingruppenImage(`https://www.vingruppen.se${dir}/a.jpg`)).toBe(true);
    for (const url of [
      `http://www.vingruppen.se${dir}/a.jpg`,
      `https://www.vingruppen.se.evil.example${dir}/a.jpg`,
      `https://x@www.vingruppen.se${dir}/a.jpg`,
      "https://www.vingruppen.se/siteassets/logga.jpg",
      `https://www.vingruppen.se${dir}/../../../util/a.jpg`,
      `https://www.vingruppen.se${dir}/a.html`,
    ])
      expect(isVingruppenImage(url), url).toBe(false);
  });
  it("väljer storlek efter bildformat så att bakgrunden inte blir svart", () => {
    const base = `https://www.vingruppen.se${dir}`;
    expect(vingruppenDownloadUrl(`${base}/a.jpg`)).toBe(`${base}/a.jpg?preset=idvz`);
    expect(vingruppenDownloadUrl(`${base}/a.PNG?x=1`)).toBe(`${base}/a.PNG?preset=idvzp`);
  });
  it("tar uppgifter bara från en säker träff, även när bilden saknas", () => {
    const html = card("a", "/siteassets/saknas.jpg", "Rotari Brut Riserva, 2020", 1500, "7567");
    const hits = parseVingruppenSearch(html, row);
    expect(hitImages(hits)).toEqual([]);
    expect(certainHit(hits, "Något annat")?.sameArticle).toBe(true);
    const byName = parseVingruppenSearch(html, { ...row, art_nr: "1" });
    expect(certainHit(byName, "Rotari Brut Riserva")?.pageUrl).toBe(
      "https://www.vingruppen.se/sv/a/",
    );
    expect(certainHit(byName, "Rotari Brut")).toBeNull();
  });
  it("läser druvorna utan procentsatser", () => {
    const page = (g: string) =>
      `<div> <p class=details><span class=details-bold>Vinmakare</span> Lucio </div> <div> <p class=details><span class=details-bold>Druvor</span> ${g} </div> <div> <p class=details><span class=details-bold>Vingård</span> Druvorna är 100% bra. </div>`;
    expect(parseVingruppenGrapes(page("Chardonnay 100%%"))).toBe("Chardonnay");
    expect(
      parseVingruppenGrapes(page("Cabernet Sauvignon 45%, Merlot 40,5%, 14.5% Petit Verdot")),
    ).toBe("Cabernet Sauvignon, Merlot, Petit Verdot");
    expect(parseVingruppenGrapes(page("Riesling 97%, Ospecificerade gröna druvor 3%"))).toBe(
      "Riesling",
    );
    expect(parseVingruppenGrapes(page("List&#225;n Negro"))).toBe("Listán Negro");
    expect(parseVingruppenGrapes("<p>Druvorna skördas för hand</p>")).toBeNull();
  });
});
