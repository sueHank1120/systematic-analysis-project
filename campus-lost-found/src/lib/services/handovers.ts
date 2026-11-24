import { prisma } from "../db";
import { conflict, forbidden, notFound } from "../errors";
import { isStaffOrAdmin, type Actor } from "./items";

export async function listHandovers(status?: string) {
  return prisma.itemHandover.findMany({
    where: status ? { status } : {},
    include: {
      item: { select: { id: true, name: true, storageLocation: true } },
      receiver: { select: { id: true, name: true, account: true, phone: true } },
      staff: { select: { id: true, name: true } },
      claim: { select: { id: true, contactInfo: true } },
    },
    orderBy: [{ status: "asc" }, { id: "desc" }],
    take: 100,
  });
}

/** 服務台確認物品已交給領取人 */
export async function completeHandover(actor: Actor, id: number) {
  if (!isStaffOrAdmin(actor.role)) throw forbidden("只有服務台人員或管理員可以確認交接");

  return prisma.$transaction(async (tx) => {
    const handover = await tx.itemHandover.findUnique({
      where: { id },
      include: { item: true },
    });
    if (!handover) throw notFound("找不到這筆交接紀錄");
    if (handover.status !== "PENDING") throw conflict("這筆交接已經完成");
    if (handover.receiverId === actor.id) throw forbidden("不能為自己經手交接，請由其他服務台人員處理");

    const now = new Date();
    const updated = await tx.itemHandover.updateMany({
      where: { id, status: "PENDING" },
      data: {
        status: "COMPLETED",
        staffId: actor.id,
        handoverDate: now,
        storageLocation: handover.item.storageLocation ?? handover.storageLocation,
      },
    });
    if (updated.count === 0) throw conflict("這筆交接已經完成");

    await tx.item.update({ where: { id: handover.itemId }, data: { status: "RETURNED" } });
    return { id, status: "COMPLETED" as const };
  });
}
