import type { Metadata } from "next";
import Link from "next/link";
import { ReviewActions } from "@/components/ReviewActions";
import { ClaimStatusBadge } from "@/components/StatusBadge";
import { claimCode, formatDate, formatTwDate, itemCode } from "@/lib/format";
import { listClaimsForReview } from "@/lib/services/claims";
import { listPendingItems } from "@/lib/services/items";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "審核" };

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; status?: string }>;
}) {
  await requirePageUser(["ADMIN"]);
  const sp = await searchParams;
  const tab = sp.tab === "items" ? "items" : "claims";
  const claimStatus = ["PENDING", "APPROVED", "REJECTED", "ALL"].includes(sp.status ?? "") ? sp.status! : "PENDING";

  const [pendingItems, claims] = await Promise.all([
    listPendingItems(),
    tab === "claims" ? listClaimsForReview(claimStatus) : Promise.resolve([]),
  ]);

  return (
    <div className="page">
      <h1 className="mb-4 text-3xl font-bold">審核</h1>

      <div role="tablist" aria-label="審核類型" className="mb-6 flex gap-2">
        <Link
          role="tab"
          aria-selected={tab === "claims"}
          href="/admin/reviews?tab=claims"
          className={`btn ${tab === "claims" ? "" : "btn-quiet"}`}
        >
          認領申請
        </Link>
        <Link
          role="tab"
          aria-selected={tab === "items"}
          href="/admin/reviews?tab=items"
          className={`btn ${tab === "items" ? "" : "btn-quiet"}`}
        >
          拾獲物品{pendingItems.length > 0 ? `（${pendingItems.length}）` : ""}
        </Link>
      </div>

      {tab === "items" ? (
        pendingItems.length === 0 ? (
          <div className="panel">目前沒有等待審核的拾獲物品。</div>
        ) : (
          <ul className="flex flex-col gap-4">
            {pendingItems.map((item) => (
              <li key={item.id} className="panel grid gap-4 md:grid-cols-[1fr_16rem]">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-3">
                    <span className="tag">{itemCode(item.itemType, item.id)}</span>
                    <Link href={`/items/${item.id}`} className="text-xl font-bold underline">
                      {item.name}
                    </Link>
                  </div>
                  <p className="text-sm text-ink-soft">
                    {item.category.name}，{item.location.name}，{formatDate(item.foundDate)} 拾獲，登記人：
                    {item.owner.name}（{item.owner.account}）
                  </p>
                  <p className="mt-2 whitespace-pre-wrap">{item.description}</p>
                  {item.photos[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/photos/${item.photos[0].id}`}
                      alt={`${item.name} 的照片`}
                      className="mt-3 max-h-48 rounded border border-rule"
                    />
                  ) : null}
                </div>
                <ReviewActions kind="item" id={item.id} approveLabel="通過並公開" />
              </li>
            ))}
          </ul>
        )
      ) : (
        <>
          <form action="/admin/reviews" method="get" className="mb-4 flex flex-wrap items-end gap-2">
            <input type="hidden" name="tab" value="claims" />
            <div>
              <label htmlFor="status" className="field-label">審核狀態</label>
              <select id="status" name="status" defaultValue={claimStatus} className="input">
                <option value="PENDING">待審核</option>
                <option value="APPROVED">已通過</option>
                <option value="REJECTED">已拒絕</option>
                <option value="ALL">全部</option>
              </select>
            </div>
            <button type="submit" className="btn btn-quiet">篩選</button>
          </form>

          {claims.length === 0 ? (
            <div className="panel">沒有符合條件的認領申請。</div>
          ) : (
            <ul className="flex flex-col gap-4">
              {claims.map((c) => (
                <li key={c.id} className="panel grid gap-4 md:grid-cols-[1fr_16rem]">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-3">
                      <span className="font-mono text-sm text-ink-soft">{claimCode(c.id)}</span>
                      <ClaimStatusBadge status={c.status} />
                    </div>
                    <p className="text-xl font-bold">
                      <Link href={`/items/${c.item.id}`} className="underline">
                        {c.item.name}
                      </Link>
                    </p>
                    <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-ink-soft">申請人</dt>
                        <dd className="font-semibold">
                          {c.applicant.name}（{c.applicant.account}）
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-soft">申請日期</dt>
                        <dd className="font-semibold">{formatTwDate(c.claimDate)}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-soft">聯絡方式</dt>
                        <dd className="font-semibold">{c.contactInfo}</dd>
                      </div>
                    </dl>

                    <h2 className="mb-1 mt-4 font-bold">申請人描述的物品特徵</h2>
                    <p className="whitespace-pre-wrap rounded bg-ink-wash p-3">{c.description}</p>

                    <h2 className="mb-1 mt-4 font-bold">登記時的物品資料</h2>
                    <p className="whitespace-pre-wrap text-sm">{c.item.description}</p>
                    {c.item.secretFeature ? (
                      <p className="mt-2 rounded border border-rule bg-pending-wash p-2 text-sm">
                        <strong>隱藏特徵：</strong>
                        {c.item.secretFeature}
                      </p>
                    ) : null}

                    {c.status !== "PENDING" ? (
                      <p className="mt-3 text-sm text-ink-soft">
                        由 {c.reviewer?.name ?? "—"} 審核
                        {c.reviewNote ? `，說明：${c.reviewNote}` : ""}
                      </p>
                    ) : null}
                  </div>
                  {c.status === "PENDING" ? (
                    <ReviewActions kind="claim" id={c.id} approveLabel="通過，安排領取" />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
