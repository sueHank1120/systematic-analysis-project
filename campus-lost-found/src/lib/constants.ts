export const ROLES = ["USER", "STAFF", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  USER: "一般使用者",
  STAFF: "服務台人員",
  ADMIN: "管理員",
};

export const ITEM_TYPES = ["LOST", "FOUND"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];
export const ITEM_TYPE_LABEL: Record<ItemType, string> = {
  LOST: "遺失物",
  FOUND: "拾獲物",
};

export const ITEM_STATUSES = [
  "PENDING_REVIEW",
  "OPEN",
  "READY_FOR_PICKUP",
  "RETURNED",
  "CLOSED",
] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];
export const ITEM_STATUS_LABEL: Record<ItemStatus, string> = {
  PENDING_REVIEW: "待審核",
  OPEN: "招領中",
  READY_FOR_PICKUP: "待領取",
  RETURNED: "已領取",
  CLOSED: "已結案",
};

export const CLAIM_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];
export const CLAIM_STATUS_LABEL: Record<ClaimStatus, string> = {
  PENDING: "待審核",
  APPROVED: "已通過",
  REJECTED: "已拒絕",
};

export const HANDOVER_STATUSES = ["PENDING", "COMPLETED"] as const;
export type HandoverStatus = (typeof HANDOVER_STATUSES)[number];
export const HANDOVER_STATUS_LABEL: Record<HandoverStatus, string> = {
  PENDING: "待交接",
  COMPLETED: "已完成",
};

export const CATEGORY_NAMES = [
  "錢包與證件",
  "手機與電子產品",
  "書包與文具",
  "雨傘與生活用品",
  "其他物品",
] as const;

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

export const PAGE_SIZE = 10;
export const MAX_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export function label<T extends string>(map: Record<T, string>, key: string): string {
  return (map as Record<string, string>)[key] ?? key;
}
