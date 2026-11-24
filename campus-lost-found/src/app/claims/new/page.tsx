import type { Metadata } from "next";
import Link from "next/link";
import { ClaimForm } from "@/components/ClaimForm";
import { itemCode } from "@/lib/format";
import { getItemDetail } from "@/lib/services/items";
import { requirePageUser } from "@/lib/session";
import { HttpError } from "@/lib/errors";

export const metadata: Metadata = { title: "申請認領" };

export default async function NewClaimPage({
  searchParams,
}: {
  searchParams: Promise<{ itemId?: string }>;
}) {
  const user = await requirePageUser();
  const { itemId } = await searchParams;
  const id = Number(itemId);

  let item: Awaited<ReturnType<typeof getItemDetail>> | null = null;
  if (Number.isInteger(id) && id > 0) {
    try {
      item = await getItemDetail(user, id);
    } catch (err) {
      if (!(err instanceof HttpError && err.status === 404)) throw err;
    }
  }

  if (!item || !item.canClaim) {
    return (
      <div className="page-narrow">
        <h1 className="mb-3 text-3xl font-bold">申請認領</h1>
        <div className="alert alert-error" role="alert">
          {item
            ? "這件物品目前無法申請認領，可能已經有人認領、你已經提出申請，或這是你登記的物品。"
            : "找不到要認領的物品。請從物品頁面進入申請。"}
        </div>
        <p className="mt-4">
          <Link href="/search" className="underline">回到搜尋</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      <h1 className="mb-2 text-3xl font-bold">申請認領</h1>
      <p className="mb-6 text-ink-soft">請說明為什麼這件物品是你的。送出後由管理員審核。</p>
      <div className="panel">
        <ClaimForm
          itemId={item.id}
          itemLabel={`${itemCode(item.itemType, item.id)}　${item.name}`}
          applicantLabel={`${user.name}（${user.account}）`}
          defaultContact={user.phone || user.email}
        />
      </div>
    </div>
  );
}
