import type { Metadata } from "next";
import Link from "next/link";
import { ClaimStatusBadge, HandoverStatusBadge } from "@/components/StatusBadge";
import { claimCode, formatTwDate } from "@/lib/format";
import { listMyClaims } from "@/lib/services/claims";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "我的認領紀錄" };

export default async function MyClaimsPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const user = await requirePageUser();
  const { submitted } = await searchParams;
  const claims = await listMyClaims(user);

  return (
    <div className="page">
      <h1 className="mb-4 text-3xl font-bold">我的認領紀錄</h1>

      {submitted ? (
        <div className="alert alert-ok mb-5" role="status">
          認領申請已送出，管理員審核後會更新這裡的狀態。
        </div>
      ) : null}

      {claims.length === 0 ? (
        <div className="panel">
          <p className="font-bold">還沒有認領紀錄</p>
          <p className="mt-1 text-ink-soft">
            到 <Link href="/search" className="font-bold underline">搜尋物品</Link> 找到你的東西，在物品頁面按「這是我的，我要認領」。
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <caption className="sr-only">我提出的認領申請</caption>
            <thead>
              <tr>
                <th scope="col">申請編號</th>
                <th scope="col">物品</th>
                <th scope="col">申請日期</th>
                <th scope="col">審核結果</th>
                <th scope="col">領取進度</th>
              </tr>
            </thead>
            <tbody>
              {claims.map((c) => (
                <tr key={c.id}>
                  <td className="font-mono">{claimCode(c.id)}</td>
                  <td>
                    <Link href={`/items/${c.item.id}`} className="font-bold underline">
                      {c.item.name}
                    </Link>
                  </td>
                  <td>{formatTwDate(c.claimDate)}</td>
                  <td>
                    <ClaimStatusBadge status={c.status} />
                    {c.reviewNote ? <p className="mt-1 text-sm text-ink-soft">{c.reviewNote}</p> : null}
                  </td>
                  <td>
                    {c.status === "APPROVED" && c.handover ? (
                      <>
                        <HandoverStatusBadge status={c.handover.status} />
                        {c.handover.status === "PENDING" ? (
                          <p className="mt-1 text-sm text-ink-soft">請攜帶證件到失物招領服務台領取。</p>
                        ) : null}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
