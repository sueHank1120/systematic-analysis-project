/** 防止 Excel 把 =、+、-、@ 開頭的儲存格當成公式執行（CSV injection） */
function escapeCell(value: string): string {
  let v = value;
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  if (/[",\r\n]/.test(v)) v = `"${v.replace(/"/g, '""')}"`;
  return v;
}

/** 加上 BOM，Excel 才能正確辨識 UTF-8 的中文 */
export function toCsv(columns: string[], rows: string[][]): string {
  const lines = [columns, ...rows].map((r) => r.map(escapeCell).join(","));
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}
