/**
 * Inserts a snippet at the caret while keeping natural spacing: a missing
 * leading/trailing space is added only when the surrounding text needs it.
 */
export function insertAtCaret(
  text: string,
  start: number,
  end: number,
  rawSnippet: string,
): { text: string; caret: number } {
  const snippet = rawSnippet.trim();
  if (!snippet) return { text, caret: end };
  const safeStart = Math.max(0, Math.min(start, text.length));
  const safeEnd = Math.max(safeStart, Math.min(end, text.length));
  const before = text.slice(0, safeStart);
  const after = text.slice(safeEnd);
  const lastBefore = before.slice(-1);
  const firstAfter = after.slice(0, 1);
  let value = snippet;
  if (
    before &&
    !/\s/.test(lastBefore) &&
    !/[([{«"'’]/.test(lastBefore) &&
    !/^[\s.,;:!?،؛؟)\]}»"']/.test(value)
  ) {
    value = ` ${value}`;
  }
  if (
    after &&
    !/\s/.test(firstAfter) &&
    !/[.,;:!?،؛؟)\]}>»"']/.test(firstAfter) &&
    !/[([{«"'’]$/.test(value)
  ) {
    value = `${value} `;
  }
  return { text: `${before}${value}${after}`, caret: before.length + value.length };
}
