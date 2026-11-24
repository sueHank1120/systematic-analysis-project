const TW_OFFSET_MS = 8 * 60 * 60 * 1000;

export function itemCode(type: string, id: number): string {
  return `${type === "LOST" ? "L" : "F"}-${String(id).padStart(6, "0")}`;
}

export function claimCode(id: number): string {
  return `C-${String(id).padStart(6, "0")}`;
}

export function handoverCode(id: number): string {
  return `H-${String(id).padStart(6, "0")}`;
}

/** 純日期（拾獲日期等，以 UTC 00:00 儲存）直接取 ISO 的日期部分 */
export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toISOString().slice(0, 10);
}

/** 有時間的欄位轉成台灣時間顯示 */
export function formatDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const tw = new Date(new Date(d).getTime() + TW_OFFSET_MS);
  return tw.toISOString().slice(0, 16).replace("T", " ");
}

export function formatTwDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const tw = new Date(new Date(d).getTime() + TW_OFFSET_MS);
  return tw.toISOString().slice(0, 10);
}
