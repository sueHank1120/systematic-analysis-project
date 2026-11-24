import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { parseId, withApi } from "@/lib/api";
import { prisma } from "@/lib/db";
import { notFound } from "@/lib/errors";
import { PUBLIC_STATUSES, isStaffOrAdmin } from "@/lib/services/items";
import { UPLOAD_DIR, isSafeFilename, mimeFromFilename } from "@/lib/uploads";

// 照片存在 uploads/（不在 public/），必須登入且有權限看到該物品才能讀取
export const GET = withApi<{ id: string }>(async (_req, { user, params }) => {
  const photo = await prisma.itemPhoto.findUnique({
    where: { id: parseId(params.id, "照片編號") },
    include: { item: { select: { status: true, userId: true } } },
  });
  if (!photo || !isSafeFilename(photo.path)) throw notFound("找不到照片");

  const canView =
    PUBLIC_STATUSES.includes(photo.item.status) ||
    photo.item.userId === user.id ||
    isStaffOrAdmin(user.role);
  if (!canView) throw notFound("找不到照片");

  let data: Buffer;
  try {
    data = await fs.readFile(path.join(UPLOAD_DIR, photo.path));
  } catch {
    throw notFound("找不到照片");
  }
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": mimeFromFilename(photo.path),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
