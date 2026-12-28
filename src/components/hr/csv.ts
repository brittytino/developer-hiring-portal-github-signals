/**
 * One CSV cell. Quotes are doubled, and text a spreadsheet would run as a formula gets a
 * leading apostrophe: names and emails come from candidates, so they can't be trusted.
 */
function cell(value: string | number | null | undefined) {
  let text = value === null || value === undefined ? "" : String(value);
  if (typeof value === "string" && /^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** RFC 4180 rows with a byte order mark, so Excel reads names in any script. */
export function toCsv(rows: (string | number | null | undefined)[][]) {
  return `\uFEFF${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}
