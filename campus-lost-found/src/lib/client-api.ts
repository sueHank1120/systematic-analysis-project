export interface ApiResult<T = unknown> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  fields?: Record<string, string>;
}

/** 呼叫後端 API；網路失敗時也回傳統一格式，呼叫端不需要 try/catch */
export async function apiFetch<T = unknown>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, { credentials: "same-origin", ...init });
    const body = await res.json().catch(() => null);
    if (res.ok && body?.ok) return { ok: true, status: res.status, data: body.data as T };
    return {
      ok: false,
      status: res.status,
      error: body?.error ?? "系統發生錯誤，請稍後再試",
      fields: body?.fields,
    };
  } catch {
    return { ok: false, status: 0, error: "無法連線到伺服器，請檢查網路後再試" };
  }
}

export function postJson<T = unknown>(url: string, body: unknown): Promise<ApiResult<T>> {
  return apiFetch<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function patchJson<T = unknown>(url: string, body: unknown): Promise<ApiResult<T>> {
  return apiFetch<T>(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
