import { describe, expect, it } from "vitest";

import { dictionaries } from "@/lib/i18n";
import { MENU_PATH, applyOverrides, defaultValue, parseMenu } from "@/lib/site-texts";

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
});
