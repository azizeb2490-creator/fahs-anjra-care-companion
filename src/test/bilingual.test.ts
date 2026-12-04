import { describe, expect, it } from "vitest";
import { biSearchText, cleanBi, hasBiValue, joinBi, pickBi, readBi, splitBi } from "@/lib/bi";
import { translateValue } from "@/lib/i18n";

describe("bilingual helpers", () => {
  it("reads legacy plain string records as French-only", () => {
    expect(readBi("Fatima")).toEqual({ fr: "Fatima", ar: "" });
    expect(splitBi("Fatima", "fr")).toEqual({
      main: "Fatima",
      sub: "",
      mainLang: "fr",
      subLang: "ar",
    });
    expect(splitBi("Fatima", "ar")).toEqual({
      main: "Fatima",
      sub: "",
      mainLang: "fr",
      subLang: "ar",
    });
  });

  it("resolves active language with secondary subtitle and falls back when only one language is filled", () => {
    const both = { fr: "Fatima", ar: "فاطمة" };
    expect(splitBi(both, "fr")).toEqual({
      main: "Fatima",
      sub: "فاطمة",
      mainLang: "fr",
      subLang: "ar",
    });
    expect(splitBi(both, "ar")).toEqual({
      main: "فاطمة",
      sub: "Fatima",
      mainLang: "ar",
      subLang: "fr",
    });

    const arOnly = { fr: "", ar: "فاطمة" };
    expect(splitBi(arOnly, "fr")).toEqual({
      main: "فاطمة",
      sub: "",
      mainLang: "ar",
      subLang: "fr",
    });
    expect(pickBi(arOnly, "fr")).toBe("فاطمة");
  });

  it("validates single-language required fields and trims values", () => {
    expect(hasBiValue({ fr: "", ar: "" })).toBe(false);
    expect(hasBiValue({ fr: "   ", ar: "أحمد" })).toBe(true);
    expect(hasBiValue({ fr: "Ahmed", ar: "" })).toBe(true);
    expect(cleanBi({ fr: "  Ahmed ", ar: " أحمد  " })).toEqual({ fr: "Ahmed", ar: "أحمد" });
  });

  it("joins bilingual names and exposes both languages to search", () => {
    const full = joinBi({ fr: "Fatima", ar: "فاطمة" }, { fr: "El Amrani", ar: "العمراني" });
    expect(full).toEqual({ fr: "Fatima El Amrani", ar: "فاطمة العمراني" });
    expect(biSearchText(full)).toBe("Fatima El Amrani فاطمة العمراني");
  });

  it("translates canonical status and category codes while keeping stored codes stable", () => {
    expect(translateValue("Présent", "ar")).toBe("حاضر");
    expect(translateValue("Présent", "fr")).toBe("Présent");
    expect(translateValue("conge", "fr")).toBe("Congé");
    expect(translateValue("conge", "ar")).toBe("عطلة");
  });
});
