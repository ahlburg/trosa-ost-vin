import { describe, expect, it } from "vitest";

import { dictionaries } from "@/lib/i18n";
import { COMBOS_PATH, MENU_PATH, applyOverrides, defaultValue, emptyCombo, parseCombos, parseMenu } from "@/lib/site-texts";

describe("site-texts", () => {
  const sv = dictionaries.sv;

  it("lägger ändrade texter ovanpå standardtexten, även i listor", () => {
    const t = applyOverrides(sv, "sv", [
      { locale: "sv", path: "about.p1", value: "Ny text." },
      { locale: "sv", path: "visit.hours.1.1", value: "10–18" },
      { locale: "en", path: "about.p1", value: "English only" },
    ]);
    expect(t.about.p1).toBe("Ny text.");
    expect(t.visit.hours[1]).toEqual(["Ons", "10–18"]);
    expect(t.visit.hours[0]).toEqual(["Mån–tis", "Stängt"]);
    expect(sv.about.p1).not.toBe("Ny text.");
  });

  it("ignorerar okända sökvägar och trasig meny", () => {
    const t = applyOverrides(sv, "sv", [
      { locale: "sv", path: "serverErrors.GENERIC", value: "hack" },
      { locale: "sv", path: MENU_PATH, value: "inte json" },
    ]);
    expect(t.serverErrors["GENERIC"]).toBe(sv.serverErrors["GENERIC"]);
    expect(t.menuPage.sections).toEqual(sv.menuPage.sections);
  });

  it("tar emot en giltig meny och avvisar fel format", () => {
    const menu = [{ title: "Dryck", subtitle: "", items: [["Kaffe", "", "35"]] }];
    expect(parseMenu(JSON.stringify(menu))).toEqual(menu);
    expect(parseMenu(JSON.stringify([{ title: "x", subtitle: "", items: [["a", "b"]] }]))).toBeNull();
    expect(applyOverrides(sv, "sv", [{ locale: "sv", path: MENU_PATH, value: JSON.stringify(menu) }]).menuPage.sections).toEqual(menu);
  });

  it("defaultValue ger standardtexten", () => {
    expect(defaultValue(sv, "home.columns.0.0")).toBe("Ostdisken");
    expect(JSON.parse(defaultValue(sv, MENU_PATH))).toEqual(sv.menuPage.sections);
  });

  it("kräver tre ostar och tre viner i en kombination", () => {
    const pair = { cheese: "Ost", wine: "Vin", note: "" };
    const combo = { title: "Klassikern", description: "", price: "295", pairs: [pair, pair, pair] };
    expect(parseCombos(JSON.stringify([combo]))).toEqual([combo]);
    expect(parseCombos(JSON.stringify([{ ...combo, pairs: [pair, pair] }]))).toBeNull();
    expect(parseCombos(JSON.stringify([{ ...combo, pairs: [pair, pair, { ...pair, wine: " " }] }]))).toBeNull();
    expect(parseCombos(JSON.stringify([emptyCombo()]))).toBeNull();
    expect(parseCombos("[null]")).toBeNull();
    const t = applyOverrides(sv, "sv", [{ locale: "sv", path: COMBOS_PATH, value: JSON.stringify([combo]) }]);
    expect(t.menuPage.combos).toEqual([combo]);
    expect(sv.menuPage.combos).toEqual([]);
  });
});
