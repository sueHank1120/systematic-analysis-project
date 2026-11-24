import type { Metadata } from "next";
import { ItemForm } from "@/components/ItemForm";
import { listMeta } from "@/lib/services/items";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "登記拾獲物品" };

export default async function NewFoundPage() {
  const user = await requirePageUser();
  const { categories, locations } = await listMeta();
  return (
    <div className="page-narrow">
      <h1 className="mb-2 text-3xl font-bold">登記拾獲物品</h1>
      <p className="mb-6 text-ink-soft">撿到東西，請填寫以下資料，讓失主能找到。</p>
      <div className="panel">
        <ItemForm
          type="FOUND"
          categories={categories}
          locations={locations}
          autoApproved={user.role !== "USER"}
        />
      </div>
    </div>
  );
}
