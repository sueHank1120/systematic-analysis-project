import { prisma } from "../db";
import { conflict } from "../errors";
import { DUMMY_HASH, hashPassword, verifyPassword } from "../password";
import type { z } from "zod";
import type { registerSchema } from "../validation";

export type RegisterInput = z.infer<typeof registerSchema>;

export async function registerUser(input: RegisterInput) {
  const account = input.account.trim();
  const email = input.email.trim().toLowerCase();

  const [byAccount, byEmail] = await Promise.all([
    prisma.user.findUnique({ where: { account } }),
    prisma.user.findUnique({ where: { email } }),
  ]);
  if (byAccount) throw conflict("這個學校帳號已經註冊過");
  if (byEmail) throw conflict("這個電子郵件已經註冊過");

  const passwordHash = await hashPassword(input.password);
  try {
    return await prisma.user.create({
      data: {
        account,
        email,
        passwordHash,
        name: input.name.trim(),
        phone: input.phone || null,
        role: "USER",
      },
      select: { id: true, account: true, name: true, role: true },
    });
  } catch (err) {
    // 兩個請求同時註冊同一帳號時，由資料庫唯一索引擋下
    if ((err as { code?: string }).code === "P2002") throw conflict("這個學校帳號或電子郵件已經註冊過");
    throw err;
  }
}

/** 帳號或密碼不正確、帳號停用時一律回傳 null，呼叫端用同一則訊息回應 */
export async function authenticate(account: string, password: string) {
  const user = await prisma.user.findUnique({ where: { account: account.trim() } });
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.isActive) return null;
  return { id: user.id, account: user.account, name: user.name, role: user.role };
}
