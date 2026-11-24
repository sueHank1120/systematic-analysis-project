import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import { claimCode, formatDate, itemCode } from "@/lib/format";
import { sniffImage } from "@/lib/uploads";

describe("sniffImage：用檔案內容判斷格式，不信任副檔名", () => {
  it("辨識 JPG、PNG、WebP", () => {
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.ext).toBe("png");
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    expect(sniffImage(webp)?.ext).toBe("webp");
  });

  it("拒絕偽裝成圖片的其他檔案", () => {
    expect(sniffImage(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("GIF89a"))).toBeNull();
    expect(sniffImage(new Uint8Array([]))).toBeNull();
  });
});

describe("toCsv", () => {
  it("加上 BOM，並正確處理逗號、引號與換行", () => {
    const csv = toCsv(["名稱", "備註"], [["皮夾, 黑色", '他說"好"'], ["傘", "第一行\n第二行"]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"皮夾, 黑色","他說""好"""');
    expect(csv).toContain('"第一行\n第二行"');
  });

  it("以 = + - @ 開頭的儲存格會被加上單引號，避免 Excel 執行公式", () => {
    const csv = toCsv(["a"], [["=HYPERLINK(\"http://x\")"], ["+1"], ["-1"], ["@SUM(A1)"], ["正常"]]);
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain("'+1");
    expect(csv).toContain("'-1");
    expect(csv).toContain("'@SUM");
    expect(csv).toContain("正常");
  });
});

describe("format", () => {
  it("編號格式", () => {
    expect(itemCode("FOUND", 12)).toBe("F-000012");
    expect(itemCode("LOST", 3)).toBe("L-000003");
    expect(claimCode(7)).toBe("C-000007");
  });
  it("純日期不受時區影響", () => {
    expect(formatDate(new Date("2026-03-05T00:00:00.000Z"))).toBe("2026-03-05");
    expect(formatDate(null)).toBe("—");
  });
});
