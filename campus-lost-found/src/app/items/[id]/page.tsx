import type { Metadata } from "next";
import Link from "next/link";
import { notFound as nextNotFound } from "next/navigation";
import { ItemStatusBadge, ClaimStatusBadge } from "@/components/StatusBadge";
import { HttpError } from "@/lib/errors";
import { formatDate, itemCode } from "@/lib/format";
import { getItemDetail } from "@/lib/services/items";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "物品詳情" };

export default async function ItemDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const user = await requirePageUser();
  const { id } = await params;
  const { created } = await searchParams;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) nextNotFound();

  let item: Awaited<ReturnType<typeof getItemDetail>>;
  try {
    item = await getItemDetail(user, numericId);
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) nextNotFound();
    throw err;
  }

  const isLost = item.itemType === "LOST";
  const privileged = user.role !== "USER";

  return (
    <div className="page">
      <p className="mb-4">
        <Link href="/search" className="underline">← 回到搜尋</Link>
      </p>

      {created ? (
        <div className="alert alert-ok mb-5" role="status">
          {item.status === "PENDING_REVIEW"
            ? "已送出登記，管理員審核通過後就會公開。"
            : "已登記完成，其他人現在可以搜尋到這件物品。"}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <article className="panel">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className={`tag ${isLost ? "tag-lost" : ""}`}>{itemCode(item.itemType, item.id)}</span>
            <ItemStatusBadge status={item.status} />
            <span className="text-sm text-ink-soft">{isLost ? "遺失物" : "拾獲物"}</span>
          </div>
          <h1 className="text-3xl font-bold">{item.name}</h1>

          <dl className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-ink-soft">物品分類</dt>
              <dd className="font-semibold">{item.category.name}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">{isLost ? "遺失地點" : "拾獲地點"}</dt>
              <dd className="font-semibold">{item.location.name}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">{isLost ? "遺失日期" : "拾獲日期"}</dt>
              <dd className="font-semibold">{formatDate(item.foundDate)}</dd>
            </div>
            {!isLost ? (
              <div>
                <dt className="text-sm text-ink-soft">存放位置</dt>
                <dd className="font-semibold">
                  {privileged ? item.storageLocation || "尚未登記" : "請洽失物招領服務台"}
                </dd>
              </div>
            ) : null}
          </dl>

          <h2 className="mb-1 mt-6 text-lg font-bold">物品描述</h2>
          <p className="whitespace-pre-wrap">{item.description}</p>

          {privileged && item.secretFeature ? (
            <div className="mt-6 rounded border border-rule bg-pending-wash p-3">
              <h2 className="text-lg font-bold">隱藏特徵（僅服務台與管理員可見）</h2>
              <p className="whitespace-pre-wrap">{item.secretFeature}</p>
            </div>
          ) : null}

          {item.reviewNote ? (
            <p className="mt-4 text-sm text-ink-soft">審核說明：{item.reviewNote}</p>
          ) : null}
          {privileged && item.owner ? (
            <p className="mt-4 text-sm text-ink-soft">
              登記人：{item.owner.name}（{item.owner.account}）
            </p>
          ) : null}
        </article>

        <aside className="flex flex-col gap-4">
          {item.photos.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {item.photos.map((p, i) => (
                <li key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/photos/${p.id}`}
                    alt={`${item.name} 的照片 ${i + 1}`}
                    className="w-full rounded border border-rule"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="item-thumb-empty rounded border border-rule">沒有照片</div>
          )}

          {item.canClaim ? (
            <Link href={`/claims/new?itemId=${item.id}`} className="btn btn-go">
              這是我的，我要認領
            </Link>
          ) : null}

          {item.myClaim ? (
            <div className="panel py-3">
              <p className="mb-1 text-sm text-ink-soft">你對這件物品的申請</p>
              <ClaimStatusBadge status={item.myClaim.status} />{" "}
              <Link href="/claims/mine" className="ml-1 underline">查看紀錄</Link>
            </div>
          ) : null}

          {!isLost && item.status !== "OPEN" && !item.myClaim && item.status !== "PENDING_REVIEW" ? (
            <p className="alert alert-info">這件物品目前無法申請認領。</p>
          ) : null}
          {item.isOwner && !isLost ? (
            <p className="alert alert-info">這是你登記的物品，不能對自己登記的物品提出認領。</p>
          ) : null}
          {isLost && !item.isOwner ? (
            <p className="alert alert-info">
              如果你撿到這件物品，請到
              <Link href="/items/new/found" className="mx-1 font-bold underline">登記拾獲物</Link>
              並交到服務台。
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
