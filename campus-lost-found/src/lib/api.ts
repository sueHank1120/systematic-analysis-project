import { NextResponse } from "next/server";
import { ZodError } from "zod";
import type { Role } from "./constants";
import { HttpError, badRequest, conflict, forbidden, notFound } from "./errors";
import { getCurrentUser, type CurrentUser } from "./session";
import { fieldErrors } from "./validation";

export { HttpError, badRequest, notFound, conflict, forbidden };

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

function errorResponse(status: number, message: string, fields?: Record<string, string>) {
  return NextResponse.json({ ok: false, error: message, fields }, { status });
}

/** 非 GET 請求若帶有 Origin，必須與目前網站同源，降低 CSRF 風險 */
function assertSameOrigin(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("host");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw forbidden("請求來源不正確");
  }
  if (host && originHost !== host) throw forbidden("請求來源不正確");
}

interface ApiOptions {
  roles?: Role[];
  /** 允許未登入呼叫（登入、註冊） */
  public?: boolean;
}

export interface ApiContext<P> {
  user: CurrentUser;
  params: P;
}

type Handler<P> = (req: Request, ctx: ApiContext<P>) => Promise<Response>;

export function withApi<P = Record<string, never>>(handler: Handler<P>, options: ApiOptions = {}) {
  return async (req: Request, routeCtx: { params: Promise<P> }): Promise<Response> => {
    try {
      assertSameOrigin(req);
      const params = routeCtx?.params ? await routeCtx.params : ({} as P);
      let user = null as CurrentUser | null;
      if (options.public) {
        user = await getCurrentUser();
      } else {
        user = await getCurrentUser();
        if (!user) throw new HttpError(401, "請先登入");
        if (options.roles && !options.roles.includes(user.role)) throw forbidden();
      }
      return await handler(req, { user: user as CurrentUser, params });
    } catch (err) {
      if (err instanceof HttpError) return errorResponse(err.status, err.message, err.fields);
      if (err instanceof ZodError) {
        const fields = fieldErrors(err);
        const first = Object.values(fields)[0] ?? "輸入資料不正確";
        return errorResponse(400, first, fields);
      }
      console.error("[api]", err);
      return errorResponse(500, "系統發生錯誤，請稍後再試");
    }
  };
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw badRequest("請求內容不是有效的 JSON");
  }
}

export function parseId(value: string, label = "編號"): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw badRequest(`${label}不正確`);
  return n;
}

// ── 登入失敗次數限制（單機記憶體版，足夠課程展示；正式環境應改用 Redis 等共用儲存）──
const attempts = new Map<string, { count: number; until: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

export function assertLoginAllowed(key: string, now = Date.now()) {
  const rec = attempts.get(key);
  if (rec && rec.count >= MAX_ATTEMPTS && rec.until > now) {
    const minutes = Math.ceil((rec.until - now) / 60000);
    throw new HttpError(429, `登入失敗次數過多，請 ${minutes} 分鐘後再試`);
  }
}

export function recordLoginFailure(key: string, now = Date.now()) {
  const rec = attempts.get(key);
  if (!rec || rec.until <= now) {
    attempts.set(key, { count: 1, until: now + LOCK_MS });
  } else {
    rec.count += 1;
    rec.until = now + LOCK_MS;
  }
}

export function clearLoginFailures(key: string) {
  attempts.delete(key);
}
