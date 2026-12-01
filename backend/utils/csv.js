// Minimal RFC-4180 CSV writer. Also neutralises spreadsheet formula injection (=, +, -, @).
const escapeCell = (v) => {
  if (v === null || v === undefined) return '';
  let s = v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCSV(columns, rows, { excel = false } = {}) {
  const head = columns.map((c) => escapeCell(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => escapeCell(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(','));
  const csv = [head, ...body].join('\r\n');
  // A BOM makes Excel open UTF-8 correctly.
  return excel ? `\uFEFF${csv}\r\n` : `${csv}\r\n`;
}
