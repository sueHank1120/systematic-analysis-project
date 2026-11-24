import { prisma } from "../db";
import { badRequest, forbidden, notFound } from "../errors";
import type { Role } from "../constants";
import type { Actor } from "./items";

export async function listUsers() {
  return prisma.user.findMany({
    select: { id: true, account: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
    orderBy: { id: "asc" },
  });
}

export async function updateUser(actor: Actor, id: number, patch: { role?: Role; isActive?: boolean }) {
  if (actor.role !== "ADMIN") throw forbidden("只有管理員可以管理使用者");
  if (id === actor.id) throw badRequest("不能變更自己的角色或停用自己的帳號");
  if (patch.role === undefined && patch.isActive === undefined) throw badRequest("沒有要更新的欄位");

  const exists = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw notFound("找不到這位使用者");

  return prisma.user.update({
    where: { id },
    data: { role: patch.role, isActive: patch.isActive },
    select: { id: true, role: true, isActive: true },
  });
}
