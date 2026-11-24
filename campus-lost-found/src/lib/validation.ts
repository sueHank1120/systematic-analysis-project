import { z } from "zod";
import { ITEM_TYPES, ROLES } from "./constants";

const ACCOUNT_RE = /^[A-Za-z0-9._-]+$/;
const PHONE_RE = /^[0-9+\-\s]{8,15}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 把 YYYY-MM-DD 解析成當天 00:00 (UTC)，格式或日期不合法時回傳 null */
export function parseDateOnly(value: string): Date | null {
  if (!DATE_RE.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return null;
  // 擋掉 2026-02-31 這類被自動進位的日期
  if (d.toISOString().slice(0, 10) !== value) return null;
  return d;
}

export function todayDateOnly(now = new Date()): Date {
  // 以台灣時間 (UTC+8) 的日期為準
  const tw = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return new Date(`${tw.toISOString().slice(0, 10)}T00:00:00.000Z`);
}

const trimmed = (min: number, max: number, field: string) =>
  z
    .string({ required_error: `請輸入${field}` })
    .trim()
    .min(min, min <= 1 ? `請輸入${field}` : `${field}至少需要 ${min} 個字`)
    .max(max, `${field}不可超過 ${max} 個字`);

export const accountSchema = z
  .string({ required_error: "請輸入學校帳號" })
  .trim()
  .min(4, "學校帳號至少需要 4 個字元")
  .max(20, "學校帳號不可超過 20 個字元")
  .regex(ACCOUNT_RE, "學校帳號只能使用英文字母、數字、底線、句點與連字號");

export const passwordSchema = z
  .string({ required_error: "請輸入密碼" })
  .min(8, "密碼至少需要 8 個字元")
  .max(64, "密碼不可超過 64 個字元")
  .regex(/[A-Za-z]/, "密碼必須包含至少一個英文字母")
  .regex(/[0-9]/, "密碼必須包含至少一個數字");

export const registerSchema = z
  .object({
    account: accountSchema,
    password: passwordSchema,
    confirmPassword: z.string({ required_error: "請再次輸入密碼" }),
    name: trimmed(1, 30, "姓名"),
    email: z
      .string({ required_error: "請輸入電子郵件" })
      .trim()
      .max(100, "電子郵件不可超過 100 個字元")
      .regex(EMAIL_RE, "電子郵件格式不正確，例如 name@school.edu.tw"),
    phone: z
      .string()
      .trim()
      .regex(PHONE_RE, "電話只能包含數字、+、- 與空白，長度 8 到 15 個字元")
      .optional()
      .or(z.literal("").transform(() => undefined)),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "兩次輸入的密碼不一致",
  });

export const loginSchema = z.object({
  account: z.string({ required_error: "請輸入學校帳號" }).trim().min(1, "請輸入學校帳號").max(20),
  password: z.string({ required_error: "請輸入密碼" }).min(1, "請輸入密碼").max(64),
});

export const itemInputSchema = z.object({
  itemType: z.enum(ITEM_TYPES, { errorMap: () => ({ message: "請選擇登記類型" }) }),
  name: trimmed(2, 50, "物品名稱"),
  categoryId: z.coerce
    .number({ invalid_type_error: "請選擇物品分類" })
    .int("請選擇物品分類")
    .positive("請選擇物品分類"),
  locationId: z.coerce
    .number({ invalid_type_error: "請選擇地點" })
    .int("請選擇地點")
    .positive("請選擇地點"),
  date: z
    .string({ required_error: "請選擇日期" })
    .refine((v) => parseDateOnly(v) !== null, "日期格式不正確")
    .refine((v) => {
      const d = parseDateOnly(v);
      return d !== null && d.getTime() <= todayDateOnly().getTime();
    }, "日期不可晚於今天")
    .refine((v) => {
      const d = parseDateOnly(v);
      if (!d) return false;
      const limit = todayDateOnly().getTime() - 365 * 24 * 60 * 60 * 1000;
      return d.getTime() >= limit;
    }, "日期不可早於一年前"),
  description: trimmed(10, 500, "物品描述"),
  secretFeature: z
    .string()
    .trim()
    .max(200, "隱藏特徵不可超過 200 個字")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export const contactSchema = z
  .string({ required_error: "請輸入聯絡方式" })
  .trim()
  .min(1, "請輸入聯絡方式")
  .max(100, "聯絡方式不可超過 100 個字元")
  .refine(
    (v) => EMAIL_RE.test(v) || PHONE_RE.test(v),
    "聯絡方式必須是電子郵件或電話號碼",
  );

export const claimInputSchema = z.object({
  itemId: z.coerce.number().int().positive("找不到要認領的物品"),
  description: trimmed(10, 500, "物品特徵描述"),
  contactInfo: contactSchema,
});

export const reviewDecisionSchema = z
  .object({
    decision: z.enum(["APPROVE", "REJECT"], {
      errorMap: () => ({ message: "請選擇通過或拒絕" }),
    }),
    note: z.string().trim().max(200, "審核說明不可超過 200 個字").optional(),
  })
  .refine((v) => v.decision === "APPROVE" || (v.note && v.note.length >= 2), {
    path: ["note"],
    message: "拒絕時必須填寫理由（至少 2 個字）",
  });

export const itemUpdateSchema = z.object({
  status: z.enum(["OPEN", "CLOSED"]).optional(),
  storageLocation: z
    .string()
    .trim()
    .max(50, "存放位置不可超過 50 個字")
    .optional(),
});

export const userUpdateSchema = z.object({
  role: z.enum(ROLES, { errorMap: () => ({ message: "角色不正確" }) }).optional(),
  isActive: z.boolean().optional(),
});

export const searchSchema = z.object({
  q: z.string().trim().max(50).optional(),
  category: z.coerce.number().int().positive().optional(),
  location: z.coerce.number().int().positive().optional(),
  type: z.enum(ITEM_TYPES).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

/** 把 zod 錯誤轉成 { 欄位: 第一個錯誤訊息 } */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
