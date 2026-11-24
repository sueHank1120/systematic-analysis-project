import type { Metadata } from "next";
import Link from "next/link";
import { ItemCard } from "@/components/ItemCard";
import { listMyItems } from "@/lib/services/items";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "我的登記" };

export default async function MyItemsPage() {
  const user = await requirePageUser();
  const items = await listMyItems(user);
  return (
    <div className="page">
      <h1 className="mb-4 text-3xl font-bold">我的登記</h1>
      {items.length === 0 ? (
        <div className="panel">
          <p className="font-bold">你還沒有登記過物品</p>
          <p className="mt-1">
            <Link href="/items/new/found" className="underline">登記拾獲物</Link>　
            <Link href="/items/new/lost" className="underline">登記遺失物</Link>
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id}>
              <ItemCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
