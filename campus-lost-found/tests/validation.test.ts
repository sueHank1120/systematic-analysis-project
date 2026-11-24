import { describe, expect, it } from "vitest";
import {
  claimInputSchema,
  contactSchema,
  fieldErrors,
  itemInputSchema,
  parseDateOnly,
  registerSchema,
  reviewDecisionSchema,
  todayDateOnly,
} from "@/lib/validation";

const validRegister = {
  account: "stu999",
  password: "Passw0rd1",
  confirmPassword: "Passw0rd1",
  name: "測試同學",
  email: "stu999@campus.edu.tw",
};

function isoDaysAgo(n: number) {
  return new Date(todayDateOnly().getTime() - n * 86400000).toISOString().slice(0, 10);
}

describe("registerSchema", () => {
  it("接受合法資料，電話可以空白", () => {
    expect(registerSchema.safeParse(validRegister).success).toBe(true);
    expect(registerSchema.safeParse({ ...validRegister, phone: "" }).success).toBe(true);
  });

  it("帳號太短、含特殊字元時給出具體訊息", () => {
    const short = registerSchema.safeParse({ ...validRegister, account: "ab" });
    expect(!short.success && fieldErrors(short.error).account).toBe("學校帳號至少需要 4 個字元");
    const bad = registerSchema.safeParse({ ...validRegister, account: "stu 99!" });
    expect(!bad.success && fieldErrors(bad.error).account).toContain("只能使用");
  });

  it("密碼必須同時包含英文字母與數字", () => {
    const noDigit = registerSchema.safeParse({ ...validRegister, password: "abcdefgh", confirmPassword: "abcdefgh" });
    expect(!noDigit.success && fieldErrors(noDigit.error).password).toContain("數字");
    const noLetter = registerSchema.safeParse({ ...validRegister, password: "12345678", confirmPassword: "12345678" });
    expect(!noLetter.success && fieldErrors(noLetter.error).password).toContain("英文字母");
  });

  it("兩次密碼不一致時錯誤標在 confirmPassword", () => {
    const r = registerSchema.safeParse({ ...validRegister, confirmPassword: "Different1" });
    expect(!r.success && fieldErrors(r.error).confirmPassword).toBe("兩次輸入的密碼不一致");
  });

  it("電子郵件與電話格式錯誤", () => {
    const r = registerSchema.safeParse({ ...validRegister, email: "not-an-email", phone: "abc" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const f = fieldErrors(r.error);
      expect(f.email).toContain("格式不正確");
      expect(f.phone).toContain("電話");
    }
  });
});

describe("itemInputSchema", () => {
  const base = {
    itemType: "FOUND",
    name: "黑色皮夾",
    categoryId: "1",
    locationId: "2",
    date: isoDaysAgo(1),
    description: "黑色對折皮夾，內有卡片",
  };

  it("接受合法資料並把編號轉成數字", () => {
    const r = itemInputSchema.parse(base);
    expect(r.categoryId).toBe(1);
    expect(r.locationId).toBe(2);
  });

  it("名稱與描述長度限制", () => {
    const a = itemInputSchema.safeParse({ ...base, name: "鑰" });
    expect(!a.success && fieldErrors(a.error).name).toBe("物品名稱至少需要 2 個字");
    const b = itemInputSchema.safeParse({ ...base, description: "太短" });
    expect(!b.success && fieldErrors(b.error).description).toBe("物品描述至少需要 10 個字");
    const c = itemInputSchema.safeParse({ ...base, name: "字".repeat(51) });
    expect(!c.success && fieldErrors(c.error).name).toBe("物品名稱不可超過 50 個字");
  });

  it("日期不可晚於今天、不可早於一年前、不可是不存在的日期", () => {
    const future = itemInputSchema.safeParse({ ...base, date: isoDaysAgo(-1) });
    expect(!future.success && fieldErrors(future.error).date).toBe("日期不可晚於今天");
    const old = itemInputSchema.safeParse({ ...base, date: isoDaysAgo(400) });
    expect(!old.success && fieldErrors(old.error).date).toBe("日期不可早於一年前");
    const fake = itemInputSchema.safeParse({ ...base, date: "2026-02-31" });
    expect(!fake.success && fieldErrors(fake.error).date).toBe("日期格式不正確");
    expect(itemInputSchema.safeParse({ ...base, date: isoDaysAgo(0) }).success).toBe(true);
  });

  it("沒選分類或地點時提示選擇", () => {
    const r = itemInputSchema.safeParse({ ...base, categoryId: "", locationId: "abc" });
    expect(r.success).toBe(false);
  });
});

describe("認領申請與審核", () => {
  it("聯絡方式必須是電子郵件或電話", () => {
    expect(contactSchema.safeParse("a@b.com").success).toBe(true);
    expect(contactSchema.safeParse("0922-111-222").success).toBe(true);
    expect(contactSchema.safeParse("找我就對了").success).toBe(false);
  });

  it("特徵描述至少 10 個字", () => {
    const r = claimInputSchema.safeParse({ itemId: 1, description: "黑色", contactInfo: "a@b.com" });
    expect(!r.success && fieldErrors(r.error).description).toBe("物品特徵描述至少需要 10 個字");
  });

  it("拒絕時必須填理由，通過時不用", () => {
    expect(reviewDecisionSchema.safeParse({ decision: "REJECT" }).success).toBe(false);
    expect(reviewDecisionSchema.safeParse({ decision: "REJECT", note: " " }).success).toBe(false);
    expect(reviewDecisionSchema.safeParse({ decision: "REJECT", note: "特徵不符" }).success).toBe(true);
    expect(reviewDecisionSchema.safeParse({ decision: "APPROVE" }).success).toBe(true);
  });
});

describe("parseDateOnly", () => {
  it("只接受 YYYY-MM-DD 的真實日期", () => {
    expect(parseDateOnly("2026-03-05")).not.toBeNull();
    expect(parseDateOnly("2026-3-5")).toBeNull();
    expect(parseDateOnly("2026-13-01")).toBeNull();
    expect(parseDateOnly("")).toBeNull();
  });
});
