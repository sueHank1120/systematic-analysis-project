import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";
import { verifySession } from "@/lib/token";

// 只負責「沒登入就導向登入頁」。角色權限由頁面與 API 各自檢查（並重新查資料庫確認帳號仍啟用）。
const PUBLIC_PATHS = ["/login", "/register"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC_PATHS.includes(pathname)) return NextResponse.next();

  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // API 路由自己回傳 401，不在這裡導向；靜態資源略過
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
