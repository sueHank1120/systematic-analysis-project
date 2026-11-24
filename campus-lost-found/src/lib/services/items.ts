import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { MAX_PHOTOS, PAGE_SIZE, type Role } from "../constants";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import { removeImages, saveImage } from "../uploads";
import { parseDateOnly, type itemInputSchema, type searchSchema } from "../validation";
import type { z } from "zod";

export interface Actor {
  id: number;
  role: Role;
}

export const PUBLIC_STATUSES = ["OPEN", "READY_FOR_PICKUP"];
export const isStaffOrAdmin = (role: Role) => role === "STAFF" || role === "ADMIN";

export type ItemInput = z.infer<typeof itemInputSchema>;
export type SearchParams = z.infer<typeof searchSchema>;

const listInclude = {
  category: true,
  location: true,
  photos: { select: { id: true }, orderBy: { id: "asc" as const }, take: 1 },
} satisfies Prisma.ItemInclude;

export async function listMeta() {
  const [categories, locations] = await Promise.all([
    prisma.category.findMany({ orderBy: { id: "asc" } }),
    prisma.location.findMany({ orderBy: { id: "asc" } }),
  ]);
  return { categories, locations };
}

export async function createItem(actor: Actor, input: ItemInput, files: File[]) {
  if (files.length > MAX_PHOTOS) throw badRequest(`最多只能上傳 ${MAX_PHOTOS} 張照片`, { photos: `最多只能上傳 ${MAX_PHOTOS} 張照片` });

  const [category, location] = await Promise.all([
    prisma.category.findUnique({ where: { id: input.categoryId } }),
    prisma.location.findUnique({ where: { id: input.locationId } }),
  ]);
  if (!category) throw badRequest("物品分類不存在", { categoryId: "物品分類不存在" });
  if (!location) throw badRequest("地點不存在", { locationId: "地點不存在" });

  const date = parseDateOnly(input.date);
  if (!date) throw badRequest("日期格式不正確", { date: "日期格式不正確" });

  // 一般使用者登記的拾獲物要先經管理員審核；服務台與管理員登記的直接公開
  const status =
    input.itemType === "FOUND" && !isStaffOrAdmin(actor.role) ? "PENDING_REVIEW" : "OPEN";

  const saved: string[] = [];
  try {
    for (const f of files) saved.push(await saveImage(f));
    return await prisma.item.create({
      data: {
        name: input.name,
        categoryId: input.categoryId,
        locationId: input.locationId,
        userId: actor.id,
        itemType: input.itemType,
        description: input.description,
        secretFeature: input.secretFeature ?? null,
        foundDate: date,
        status,
        photos: { create: saved.map((path) => ({ path })) },
      },
      select: { id: true, status: true, itemType: true },
    });
  } catch (err) {
    await removeImages(saved);
    throw err;
  }
}

export async function searchItems(params: SearchParams) {
  const where: Prisma.ItemWhereInput = { status: { in: PUBLIC_STATUSES } };
  if (params.q) {
    where.OR = [{ name: { contains: params.q } }, { description: { contains: params.q } }];
  }
  if (params.category) where.categoryId = params.category;
  if (params.location) where.locationId = params.location;
  if (params.type) where.itemType = params.type;

  const range: Prisma.DateTimeFilter = {};
  if (params.from) {
    const d = parseDateOnly(params.from);
    if (!d) throw badRequest("起始日期格式不正確", { from: "起始日期格式不正確" });
    range.gte = d;
  }
  if (params.to) {
    const d = parseDateOnly(params.to);
    if (!d) throw badRequest("結束日期格式不正確", { to: "結束日期格式不正確" });
    range.lte = d;
  }
  if (range.gte && range.lte && range.gte > range.lte) {
    throw badRequest("起始日期不可晚於結束日期", { from: "起始日期不可晚於結束日期" });
  }
  if (range.gte || range.lte) where.foundDate = range;

  const [total, items] = await Promise.all([
    prisma.item.count({ where }),
    prisma.item.findMany({
      where,
      include: listInclude,
      orderBy: [{ foundDate: "desc" }, { id: "desc" }],
      skip: (params.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  return { items, total, page: params.page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function latestFoundItems(limit = 6) {
  return prisma.item.findMany({
    where: { itemType: "FOUND", status: "OPEN" },
    include: listInclude,
    orderBy: [{ foundDate: "desc" }, { id: "desc" }],
    take: limit,
  });
}

export async function listMyItems(actor: Actor) {
  return prisma.item.findMany({
    where: { userId: actor.id },
    include: listInclude,
    orderBy: { id: "desc" },
  });
}

/** 取得物品詳情；沒有權限看的物品一律當作不存在 */
export async function getItemDetail(actor: Actor, id: number) {
  const item = await prisma.item.findUnique({
    where: { id },
    include: {
      category: true,
      location: true,
      photos: { orderBy: { id: "asc" } },
      owner: { select: { id: true, name: true, account: true } },
    },
  });
  if (!item) throw notFound("找不到這件物品");

  const privileged = isStaffOrAdmin(actor.role);
  const isOwner = item.userId === actor.id;
  const isPublic = PUBLIC_STATUSES.includes(item.status);
  if (!isPublic && !privileged && !isOwner) throw notFound("找不到這件物品");

  const [myPendingClaim, myClaim] = await Promise.all([
    prisma.claim.findFirst({ where: { itemId: id, userId: actor.id, status: "PENDING" }, select: { id: true } }),
    prisma.claim.findFirst({ where: { itemId: id, userId: actor.id }, orderBy: { id: "desc" }, select: { id: true, status: true } }),
  ]);

  const canClaim =
    item.itemType === "FOUND" && item.status === "OPEN" && !isOwner && !myPendingClaim;

  return {
    id: item.id,
    name: item.name,
    itemType: item.itemType,
    status: item.status,
    description: item.description,
    foundDate: item.foundDate,
    category: item.category,
    location: item.location,
    photos: item.photos.map((p) => ({ id: p.id })),
    isOwner,
    canClaim,
    myClaim,
    // 以下欄位只有服務台與管理員看得到
    secretFeature: privileged ? item.secretFeature : undefined,
    storageLocation: privileged ? item.storageLocation : undefined,
    reviewNote: privileged || isOwner ? item.reviewNote : undefined,
    owner: privileged ? item.owner : undefined,
  };
}

export async function listPendingItems() {
  return prisma.item.findMany({
    where: { status: "PENDING_REVIEW" },
    include: { category: true, location: true, owner: { select: { name: true, account: true } }, photos: { select: { id: true }, take: 1 } },
    orderBy: { id: "asc" },
  });
}

export async function reviewItem(actor: Actor, id: number, decision: "APPROVE" | "REJECT", note?: string) {
  if (actor.role !== "ADMIN") throw forbidden("只有管理員可以審核拾獲物品");
  const next = decision === "APPROVE" ? "OPEN" : "CLOSED";
  const res = await prisma.item.updateMany({
    where: { id, status: "PENDING_REVIEW", itemType: "FOUND" },
    data: { status: next, reviewNote: note || null, reviewedById: actor.id },
  });
  if (res.count === 0) {
    const exists = await prisma.item.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw notFound("找不到這件物品");
    throw conflict("這件物品已經審核過了");
  }
  return { id, status: next };
}

export interface ManageFilter {
  status?: string;
  type?: string;
  q?: string;
}

export async function listItemsForManagement(filter: ManageFilter) {
  const where: Prisma.ItemWhereInput = {};
  if (filter.status) where.status = filter.status;
  if (filter.type) where.itemType = filter.type;
  if (filter.q) where.OR = [{ name: { contains: filter.q } }, { storageLocation: { contains: filter.q } }];
  return prisma.item.findMany({
    where,
    include: { category: true, location: true, photos: { select: { id: true }, take: 1 } },
    orderBy: { id: "desc" },
    take: 100,
  });
}

export async function updateItem(
  actor: Actor,
  id: number,
  patch: { status?: "OPEN" | "CLOSED"; storageLocation?: string },
) {
  if (!isStaffOrAdmin(actor.role)) throw forbidden();
  const item = await prisma.item.findUnique({ where: { id } });
  if (!item) throw notFound("找不到這件物品");

  const data: Prisma.ItemUpdateInput = {};
  if (patch.storageLocation !== undefined) {
    if (item.itemType !== "FOUND") throw badRequest("只有拾獲物品可以設定存放位置");
    data.storageLocation = patch.storageLocation || null;
  }

  let closing = false;
  if (patch.status && patch.status !== item.status) {
    if (actor.role !== "ADMIN") throw forbidden("只有管理員可以變更物品狀態");
    if (!["OPEN", "CLOSED"].includes(item.status)) {
      throw conflict("這件物品目前的狀態不能直接變更");
    }
    data.status = patch.status;
    closing = patch.status === "CLOSED";
  }

  await prisma.$transaction(async (tx) => {
    await tx.item.update({ where: { id }, data });
    if (closing) {
      await tx.claim.updateMany({
        where: { itemId: id, status: "PENDING" },
        data: {
          status: "REJECTED",
          reviewNote: "物品已結案，申請自動退回",
          reviewedAt: new Date(),
          reviewerId: actor.id,
        },
      });
    }
  });
  return { id };
}
