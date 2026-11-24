import { prisma } from "../db";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import type { Actor } from "./items";
import type { z } from "zod";
import type { claimInputSchema } from "../validation";

export type ClaimInput = z.infer<typeof claimInputSchema>;

export async function createClaim(actor: Actor, input: ClaimInput) {
  const item = await prisma.item.findUnique({ where: { id: input.itemId } });
  if (!item) throw notFound("找不到要認領的物品");
  if (item.itemType !== "FOUND") throw badRequest("只能對拾獲物品提出認領申請");
  if (item.status !== "OPEN") throw conflict("這件物品目前無法認領");
  if (item.userId === actor.id) throw forbidden("不能認領自己登記的物品");

  const duplicate = await prisma.claim.findFirst({
    where: { itemId: item.id, userId: actor.id, status: "PENDING" },
  });
  if (duplicate) throw conflict("你已經對這件物品提出申請，請等待審核結果");

  return prisma.claim.create({
    data: {
      itemId: item.id,
      userId: actor.id,
      description: input.description,
      contactInfo: input.contactInfo,
    },
    select: { id: true, status: true },
  });
}

export async function listMyClaims(actor: Actor) {
  return prisma.claim.findMany({
    where: { userId: actor.id },
    include: {
      item: { select: { id: true, name: true, status: true, itemType: true } },
      handover: { select: { id: true, status: true } },
    },
    orderBy: { id: "desc" },
  });
}

export async function listClaimsForReview(status: string = "PENDING") {
  return prisma.claim.findMany({
    where: status === "ALL" ? {} : { status },
    include: {
      item: {
        include: { category: true, location: true, photos: { select: { id: true }, take: 1 } },
      },
      applicant: { select: { id: true, name: true, account: true, email: true, phone: true } },
      reviewer: { select: { name: true } },
    },
    orderBy: { id: status === "PENDING" ? "asc" : "desc" },
    take: 100,
  });
}

export async function reviewClaim(
  actor: Actor,
  claimId: number,
  decision: "APPROVE" | "REJECT",
  note?: string,
) {
  if (actor.role !== "ADMIN") throw forbidden("只有管理員可以審核認領申請");

  return prisma.$transaction(async (tx) => {
    const claim = await tx.claim.findUnique({ where: { id: claimId }, include: { item: true } });
    if (!claim) throw notFound("找不到這筆認領申請");
    if (claim.userId === actor.id) throw forbidden("不能審核自己提出的申請");
    if (claim.status !== "PENDING") throw conflict("這筆申請已經審核過了");

    const now = new Date();

    if (decision === "REJECT") {
      await tx.claim.update({
        where: { id: claimId },
        data: { status: "REJECTED", reviewerId: actor.id, reviewNote: note || null, reviewedAt: now },
      });
      return { id: claimId, status: "REJECTED" as const };
    }

    // 通過：物品必須仍然是「招領中」，並用條件更新避免兩位管理員同時通過不同申請
    const locked = await tx.item.updateMany({
      where: { id: claim.itemId, status: "OPEN" },
      data: { status: "READY_FOR_PICKUP" },
    });
    if (locked.count === 0) throw conflict("這件物品目前無法通過認領，請確認物品狀態");

    await tx.claim.update({
      where: { id: claimId },
      data: { status: "APPROVED", reviewerId: actor.id, reviewNote: note || null, reviewedAt: now },
    });
    await tx.claim.updateMany({
      where: { itemId: claim.itemId, status: "PENDING", id: { not: claimId } },
      data: {
        status: "REJECTED",
        reviewerId: actor.id,
        reviewNote: "已有其他申請通過審核",
        reviewedAt: now,
      },
    });
    await tx.itemHandover.create({
      data: {
        itemId: claim.itemId,
        claimId,
        receiverId: claim.userId,
        status: "PENDING",
        storageLocation: claim.item.storageLocation,
      },
    });
    return { id: claimId, status: "APPROVED" as const };
  });
}
