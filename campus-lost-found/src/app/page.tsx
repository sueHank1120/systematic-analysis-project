import Link from "next/link";
import { ClaimStatusBadge } from "@/components/StatusBadge";
import { ItemCard } from "@/components/ItemCard";
import { prisma } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/constants";
import { claimCode, formatTwDate } from "@/lib/format";
import { listMyClaims } from "@/lib/services/claims";
import { latestFoundItems, listMeta } from "@/lib/services/items";
import { requirePageUser } from "@/lib/session";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const user = await requirePageUser();
  const { denied } = await searchParams;

  const [latest, meta, myClaims, pendingItems, pendingClaims, pendingHandovers] = await Promise.all([
    latestFoundItems(6),
    listMeta(),
    listMyClaims(user),
    user.role === "ADMIN" ? prisma.item.count({ where: { status: "PENDING_REVIEW" } }) : Promise.resolve(0),
    user.role === "ADMIN" ? prisma.claim.count({ where: { status: "PENDING" } }) : Promise.resolve(0),
    user.role !== "USER" ? prisma.itemHandover.count({ where: { status: "PENDING" } }) : Promise.resolve(0),
  ]);

  return (
    <div className="page">
      {denied ? (
        <div className="alert alert-error mb-6" role="alert">
          你的身分沒有權限開啟那個頁面。
        </div>
      ) : null}

      <section aria-labelledby="hello" className="mb-8">
        <h1 id="hello" className="text-3xl font-bold">
          {user.name}，今天要找東西還是交東西？
        </h1>
        <p className="mt-1 text-ink-soft">目前身分：{ROLE_LABEL[user.role]}</p>

        <form action="/search" method="get" role="search" className="mt-5 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="home-q" className="sr-only">
            搜尋物品名稱或描述
          </label>
          <input
            id="home-q"
            name="q"
            className="input flex-1"
            placeholder="輸入物品名稱，例如：皮夾、耳機、雨傘"
            maxLength={50}
          />
          <button type="submit" className="btn">
            搜尋
          </button>
        </form>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link href="/items/new/found" className="panel block no-underline hover:border-ink">
            <span className="text-xl font-bold">我撿到東西</span>
            <span className="mt-1 block text-ink-soft">登記拾獲物品，幫失主找回來</span>
          </Link>
          <Link href="/items/new/lost" className="panel block no-underline hover:border-ink">
            <span className="text-xl font-bold">我的東西不見了</span>
            <span className="mt-1 block text-ink-soft">登記遺失物品，讓撿到的人聯絡你</span>
          </Link>
        </div>
      </section>

      {user.role !== "USER" && (pendingItems > 0 || pendingClaims > 0 || pendingHandovers > 0) ? (
        <section aria-labelledby="todo" className="panel mb-8">
          <h2 id="todo" className="mb-3 text-xl font-bold">待處理事項</h2>
          <ul className="flex flex-col gap-2">
            {user.role === "ADMIN" && pendingItems > 0 ? (
              <li>
                <Link href="/admin/reviews?tab=items" className="font-bold underline">
                  {pendingItems} 件拾獲物品等待審核
                </Link>
              </li>
            ) : null}
            {user.role === "ADMIN" && pendingClaims > 0 ? (
              <li>
                <Link href="/admin/reviews?tab=claims" className="font-bold underline">
                  {pendingClaims} 筆認領申請等待審核
                </Link>
              </li>
            ) : null}
            {pendingHandovers > 0 ? (
              <li>
                <Link href="/handovers" className="font-bold underline">
                  {pendingHandovers} 筆物品等待交接
                </Link>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="latest" className="mb-10">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="latest" className="text-2xl font-bold">最新拾獲物品</h2>
          <Link href="/search?type=FOUND" className="underline">
            看全部
          </Link>
        </div>
        {latest.length === 0 ? (
          <p className="panel text-ink-soft">目前沒有招領中的拾獲物品。</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((item) => (
              <li key={item.id}>
                <ItemCard item={item} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="cats">
          <h2 id="cats" className="mb-3 text-2xl font-bold">物品分類</h2>
          <ul className="flex flex-wrap gap-2">
            {meta.categories.map((c) => (
              <li key={c.id}>
                <Link href={`/search?category=${c.id}`} className="btn btn-quiet">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="mine">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="mine" className="text-2xl font-bold">我的認領紀錄</h2>
            <Link href="/claims/mine" className="underline">
              全部紀錄
            </Link>
          </div>
          {myClaims.length === 0 ? (
            <p className="panel text-ink-soft">
              你還沒有提出過認領申請。在物品頁面按「這是我的，我要認領」就能開始。
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {myClaims.slice(0, 3).map((c) => (
                <li key={c.id} className="panel flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <Link href={`/items/${c.item.id}`} className="font-bold underline">
                      {c.item.name}
                    </Link>
                    <p className="text-sm text-ink-soft">
                      {claimCode(c.id)}，{formatTwDate(c.claimDate)} 申請
                    </p>
                  </div>
                  <ClaimStatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
