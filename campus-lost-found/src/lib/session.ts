import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, type Role } from "./constants";
import { signSession, verifySession } from "./token";

export interface CurrentUser {
  id: number;
  account: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const store = await cookies();
  const session = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.uid },
    select: { id: true, account: true, name: true, email: true, phone: true, role: true, isActive: true },
  });
  if (!user || !user.isActive) return null;
  const { isActive: _isActive, ...rest } = user;
  return { ...rest, role: rest.role as Role };
}

/** 頁面用：未登入導向登入頁，角色不符導向首頁 */
export async function requirePageUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/?denied=1");
  return user;
}

export async function startSession(userId: number): Promise<void> {
  const token = await signSession({ uid: userId });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
