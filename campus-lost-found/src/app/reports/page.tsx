import type { Metadata } from "next";
import Link from "next/link";
import { overviewStats } from "@/lib/services/reports";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "統計報表" };

export default async function ReportsPage() {
  await requirePageUser(["ADMIN"]);
  const s = await overviewStats();
  const maxCat = Math.max(1, ...s.byCategory.map((c) => c.count));

  const cards: { label: string; value: string; note?: string }[] = [
    { label: "拾獲物品總數", value: String(s.foundTotal) },
    { label: "招領中", value: String(s.open) },
    { label: "待領取", value: String(s.readyForPickup) },
    { label: "已領取", value: String(s.returned) },
    { label: "尋找中的遺失物", value: String(s.lostOpen) },
    {
      label: "認領通過率",
      value: s.approvalRate === null ? "—" : `${s.approvalRate}%`,
      note: "已通過 ÷（已通過 + 已拒絕）",
    },
  ];

  return (
    <div className="page">
      <h1 className="mb-6 text-3xl font-bold">統計報表</h1>

      <section aria-labelledby="overview" className="mb-10">
        <h2 id="overview" className="mb-3 text-2xl font-bold">總覽</h2>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <div key={c.label} className="panel py-4">
              <dt className="text-ink-soft">{c.label}</dt>
              <dd className="text-3xl font-bold">{c.value}</dd>
              {c.note ? <p className="mt-1 text-xs text-ink-soft">{c.note}</p> : null}
            </div>
          ))}
        </dl>
        {s.pendingItemReviews + s.pendingClaims + s.pendingHandovers > 0 ? (
          <p className="alert alert-info mt-3">
            待處理：{s.pendingItemReviews} 件拾獲物品待審核、{s.pendingClaims} 筆認領申請待審核、{s.pendingHandovers} 筆待交接。
          </p>
        ) : null}
      </section>

      <section aria-labelledby="by-category" className="mb-10">
        <h2 id="by-category" className="mb-3 text-2xl font-bold">拾獲物品的分類分布</h2>
        <ul className="panel flex flex-col gap-3">
          {s.byCategory.map((c) => (
            <li key={c.name} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3">
              <span>{c.name}</span>
              <span className="h-4 rounded-sm bg-ink-wash" aria-hidden="true">
                <span className="block h-4 rounded-sm bg-tag" style={{ width: `${(c.count / maxCat) * 100}%` }} />
              </span>
              <span className="text-right font-bold">{c.count}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="lists">
        <h2 id="lists" className="mb-3 text-2xl font-bold">報表</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          <li>
            <Link href="/reports/found-items" className="panel block no-underline hover:border-ink">
              <span className="text-lg font-bold">拾獲物品統計表</span>
              <span className="mt-1 block text-sm text-ink-soft">所有拾獲物品的編號、分類、地點與狀態</span>
            </Link>
          </li>
          <li>
            <Link href="/reports/claims" className="panel block no-underline hover:border-ink">
              <span className="text-lg font-bold">認領紀錄報表</span>
              <span className="mt-1 block text-sm text-ink-soft">每筆認領申請的申請人與審核結果</span>
            </Link>
          </li>
          <li>
            <Link href="/reports/unclaimed" className="panel block no-underline hover:border-ink">
              <span className="text-lg font-bold">未領取物品報表</span>
              <span className="mt-1 block text-sm text-ink-soft">仍在招領中或待領取的物品與存放位置</span>
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
