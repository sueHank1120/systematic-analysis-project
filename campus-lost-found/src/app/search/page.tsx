import type { Metadata } from "next";
import Link from "next/link";
import { ItemCard } from "@/components/ItemCard";
import { Pagination } from "@/components/Pagination";
import { HttpError } from "@/lib/errors";
import { listMeta, searchItems } from "@/lib/services/items";
import { requirePageUser } from "@/lib/session";
import { searchSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "搜尋物品" };

type SP = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requirePageUser();
  const sp = await searchParams;
  const raw = Object.fromEntries(
    Object.entries(sp)
      .map(([k, v]) => [k, first(v)] as const)
      .filter(([, v]) => v !== undefined && v !== ""),
  );

  const parsed = searchSchema.safeParse(raw);
  const params = parsed.success ? parsed.data : searchSchema.parse({});
  let errorMessage = parsed.success ? undefined : "篩選條件不正確，已改為顯示全部結果";

  const meta = await listMeta();
  let result: Awaited<ReturnType<typeof searchItems>> | null = null;
  try {
    result = await searchItems(params);
  } catch (err) {
    if (err instanceof HttpError && err.status === 400) {
      errorMessage = err.message;
      result = await searchItems(searchSchema.parse({}));
    } else {
      throw err;
    }
  }

  const query = {
    q: params.q,
    category: params.category ? String(params.category) : undefined,
    location: params.location ? String(params.location) : undefined,
    type: params.type,
    from: params.from,
    to: params.to,
  };
  const hasFilter = Object.values(query).some(Boolean);

  return (
    <div className="page">
      <h1 className="mb-4 text-3xl font-bold">搜尋物品</h1>

      <form action="/search" method="get" role="search" className="panel mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="搜尋條件">
        <div className="sm:col-span-2 lg:col-span-3">
          <label htmlFor="q" className="field-label">關鍵字</label>
          <input id="q" name="q" defaultValue={params.q} maxLength={50} className="input" placeholder="物品名稱或描述，例如：黑色 皮夾" />
        </div>
        <div>
          <label htmlFor="type" className="field-label">類型</label>
          <select id="type" name="type" defaultValue={params.type ?? ""} className="input">
            <option value="">全部</option>
            <option value="FOUND">拾獲物（有人撿到）</option>
            <option value="LOST">遺失物（有人在找）</option>
          </select>
        </div>
        <div>
          <label htmlFor="category" className="field-label">物品分類</label>
          <select id="category" name="category" defaultValue={params.category ?? ""} className="input">
            <option value="">全部分類</option>
            {meta.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="location" className="field-label">地點</label>
          <select id="location" name="location" defaultValue={params.location ?? ""} className="input">
            <option value="">全部地點</option>
            {meta.locations.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="from" className="field-label">日期從</label>
          <input id="from" name="from" type="date" defaultValue={params.from} className="input" />
        </div>
        <div>
          <label htmlFor="to" className="field-label">日期到</label>
          <input id="to" name="to" type="date" defaultValue={params.to} className="input" />
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn flex-1">搜尋</button>
          {hasFilter ? (
            <Link href="/search" className="btn btn-quiet">清除條件</Link>
          ) : null}
        </div>
      </form>

      {errorMessage ? (
        <div className="alert alert-error mb-4" role="alert">{errorMessage}</div>
      ) : null}

      <p className="mb-4" aria-live="polite">
        共找到 <strong>{result.total}</strong> 件物品
      </p>

      {result.items.length === 0 ? (
        <div className="panel">
          <p className="font-bold">沒有符合條件的物品</p>
          <p className="mt-1 text-ink-soft">
            試著減少篩選條件，或換一個關鍵字。如果你在找東西，也可以{" "}
            <Link href="/items/new/lost" className="font-bold underline">登記遺失物</Link>，有人撿到時會比較容易聯絡你。
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((item) => (
            <li key={item.id}>
              <ItemCard item={item} />
            </li>
          ))}
        </ul>
      )}

      <Pagination page={result.page} pageCount={result.pageCount} basePath="/search" query={query} />
    </div>
  );
}
