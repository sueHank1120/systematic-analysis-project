import type { Metadata } from "next";
import { ItemForm } from "@/components/ItemForm";
import { listMeta } from "@/lib/services/items";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "登記遺失物品" };

export default async function NewLostPage() {
  await requirePageUser();
  const { categories, locations } = await listMeta();
  return (
    <div className="page-narrow">
      <h1 className="mb-2 text-3xl font-bold">登記遺失物品</h1>
      <p className="mb-6 text-ink-soft">登記後，撿到的人和服務台都能看到你在找什麼。</p>
      <div className="panel">
        <ItemForm type="LOST" categories={categories} locations={locations} autoApproved />
      </div>
    </div>
  );
}
