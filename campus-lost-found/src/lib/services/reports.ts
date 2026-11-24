import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { CLAIM_STATUS_LABEL, ITEM_STATUS_LABEL, label } from "../constants";
import { badRequest } from "../errors";
import { claimCode, formatDate, formatTwDate, itemCode } from "../format";
import { parseDateOnly } from "../validation";

export const REPORT_TYPES = ["found-items", "claims", "unclaimed"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export interface Report {
  type: ReportType;
  title: string;
  columns: string[];
  rows: string[][];
}

export interface ReportFilter {
  from?: string;
  to?: string;
}

function dateRange(filter: ReportFilter): Prisma.DateTimeFilter | undefined {
  const range: Prisma.DateTimeFilter = {};
  if (filter.from) {
    const d = parseDateOnly(filter.from);
    if (!d) throw badRequest("起始日期格式不正確");
    range.gte = d;
  }
  if (filter.to) {
    const d = parseDateOnly(filter.to);
    if (!d) throw badRequest("結束日期格式不正確");
    // 結束日期包含當天
    range.lt = new Date(d.getTime() + 24 * 60 * 60 * 1000);
  }
  if (range.gte && range.lt && range.gte >= range.lt) throw badRequest("起始日期不可晚於結束日期");
  return range.gte || range.lt ? range : undefined;
}

export function isReportType(v: string): v is ReportType {
  return (REPORT_TYPES as readonly string[]).includes(v);
}

export async function buildReport(type: ReportType, filter: ReportFilter = {}): Promise<Report> {
  const range = dateRange(filter);

  if (type === "found-items") {
    const items = await prisma.item.findMany({
      where: { itemType: "FOUND", ...(range ? { foundDate: range } : {}) },
      include: { category: true, location: true },
      orderBy: [{ foundDate: "desc" }, { id: "desc" }],
    });
    return {
      type,
      title: "拾獲物品統計表",
      columns: ["物品編號", "物品名稱", "物品分類", "拾獲日期", "拾獲地點", "物品狀態"],
      rows: items.map((i) => [
        itemCode(i.itemType, i.id),
        i.name,
        i.category.name,
        formatDate(i.foundDate),
        i.location.name,
        label(ITEM_STATUS_LABEL, i.status),
      ]),
    };
  }

  if (type === "claims") {
    const claims = await prisma.claim.findMany({
      where: range ? { claimDate: range } : {},
      include: { applicant: { select: { name: true, account: true } }, item: { select: { name: true } } },
      orderBy: { id: "desc" },
    });
    return {
      type,
      title: "認領紀錄報表",
      columns: ["申請編號", "申請人", "物品名稱", "申請日期", "審核結果"],
      rows: claims.map((c) => [
        claimCode(c.id),
        `${c.applicant.name}（${c.applicant.account}）`,
        c.item.name,
        formatTwDate(c.claimDate),
        label(CLAIM_STATUS_LABEL, c.status),
      ]),
    };
  }

  const items = await prisma.item.findMany({
    where: {
      itemType: "FOUND",
      status: { in: ["OPEN", "READY_FOR_PICKUP"] },
      ...(range ? { foundDate: range } : {}),
    },
    orderBy: [{ foundDate: "asc" }, { id: "asc" }],
  });
  return {
    type: "unclaimed",
    title: "未領取物品報表",
    columns: ["物品編號", "物品名稱", "拾獲日期", "存放位置", "目前狀態"],
    rows: items.map((i) => [
      itemCode(i.itemType, i.id),
      i.name,
      formatDate(i.foundDate),
      i.storageLocation || "尚未登記",
      label(ITEM_STATUS_LABEL, i.status),
    ]),
  };
}

export async function overviewStats() {
  const [byStatus, byCategory, claimGroups, lostCount, categories, pendingClaims, pendingHandovers] =
    await Promise.all([
      prisma.item.groupBy({ by: ["status"], where: { itemType: "FOUND" }, _count: { _all: true } }),
      prisma.item.groupBy({ by: ["categoryId"], where: { itemType: "FOUND" }, _count: { _all: true } }),
      prisma.claim.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.item.count({ where: { itemType: "LOST", status: "OPEN" } }),
      prisma.category.findMany({ orderBy: { id: "asc" } }),
      prisma.claim.count({ where: { status: "PENDING" } }),
      prisma.itemHandover.count({ where: { status: "PENDING" } }),
    ]);

  const statusCount = (s: string) => byStatus.find((x) => x.status === s)?._count._all ?? 0;
  const claimCount = (s: string) => claimGroups.find((x) => x.status === s)?._count._all ?? 0;
  const approved = claimCount("APPROVED");
  const rejected = claimCount("REJECTED");
  const decided = approved + rejected;

  return {
    foundTotal: byStatus.reduce((n, x) => n + x._count._all, 0),
    lostOpen: lostCount,
    pendingItemReviews: statusCount("PENDING_REVIEW"),
    open: statusCount("OPEN"),
    readyForPickup: statusCount("READY_FOR_PICKUP"),
    returned: statusCount("RETURNED"),
    pendingClaims,
    pendingHandovers,
    approvalRate: decided === 0 ? null : Math.round((approved / decided) * 100),
    byCategory: categories.map((c) => ({
      name: c.name,
      count: byCategory.find((x) => x.categoryId === c.id)?._count._all ?? 0,
    })),
  };
}
