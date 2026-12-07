import { describe, expect, it } from "vitest";
import { insertAtCaret } from "@/lib/insert-fields";

describe("insertAtCaret", () => {
  it("adds a leading space when the caret follows a word", () => {
    expect(insertAtCaret("Fait pour", 9, 9, "Fatima El Amrani")).toEqual({
      text: "Fait pour Fatima El Amrani",
      caret: 26,
    });
  });
  it("keeps punctuation tight when inserting before a period", () => {
    expect(insertAtCaret("Madame.", 6, 6, "Durand").text).toBe("Madame Durand.");
  });
  it("does not duplicate surrounding spaces", () => {
    expect(insertAtCaret("Bonjour  monde", 8, 8, "tout").text).toBe("Bonjour tout monde");
  });
  it("replaces the current selection and preserves internal spaces", () => {
    expect(insertAtCaret("Réf : XXX.", 6, 9, "2026 001").text).toBe("Réf : 2026 001.");
  });
  it("leaves the text untouched for an empty snippet", () => {
    expect(insertAtCaret("Texte", 2, 2, "   ")).toEqual({ text: "Texte", caret: 2 });
  });
  it("manages Arabic text and punctuation", () => {
    expect(insertAtCaret("الاسم:", 6, 6, "فاطمة").text).toBe("الاسم: فاطمة");
  });
  it("does not add a space between a brace and a token", () => {
    expect(insertAtCaret("{{date}}", 8, 8, "{{reference}}").text).toBe("{{date}} {{reference}}");
  });
});
