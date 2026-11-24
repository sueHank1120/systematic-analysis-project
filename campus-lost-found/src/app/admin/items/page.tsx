import type { Metadata } from "next";
import Link from "next/link";
import { ItemManageControls } from "@/components/ItemManageRow";
import { ItemStatusBadge } from "@/components/StatusBadge";
import { ITEM_STATUSES, ITEM_STATUS_LABEL } from "@/lib/constants";
import { formatDate, itemCode } from "@/lib/format";
import { listItemsForManagement } from "@/lib/services/items";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "物品管理" };

export default async function ManageItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; type?: string; q?: string }>;
}) {
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const sp = await searchParams;
  const status = (ITEM_STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status : undefined;
  const type = sp.type === "FOUND" || sp.type === "LOST" ? sp.type : undefined;
  const q = sp.q?.trim().slice(0, 50) || undefined;

  const items = await listItemsForManagement({ status, type, q });

  return (
    <div className="page">
      <h1 className="mb-2 text-3xl font-bold">物品管理</h1>
      <p className="mb-4 text-ink-soft">
        服務台可以登記存放位置；{user.role === "ADMIN" ? "管理員也可以結案或重新公開物品。" : "變更物品狀態需要管理員處理。"}
      </p>

      <form action="/admin/items" method="get" className="panel mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="q" className="field-label">名稱或存放位置</label>
          <input id="q" name="q" defaultValue={q} maxLength={50} className="input" />
        </div>
        <div>
          <label htmlFor="type" className="field-label">類型</label>
          <select id="type" name="type" defaultValue={type ?? ""} className="input">
            <option value="">全部</option>
            <option value="FOUND">拾獲物</option>
            <option value="LOST">遺失物</option>
          </select>
        </div>
        <div>
          <label htmlFor="status" className="field-label">狀態</label>
          <select id="status" name="status" defaultValue={status ?? ""} className="input">
            <option value="">全部</option>
            {ITEM_STATUSES.map((s) => (
              <option key={s} value={s}>{ITEM_STATUS_LABEL[s]}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn w-full">篩選</button>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="panel">沒有符合條件的物品。</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <caption className="sr-only">物品清單（最多顯示 100 筆）</caption>
            <thead>
              <tr>
                <th scope="col">物品編號</th>
                <th scope="col">物品名稱</th>
                <th scope="col">分類</th>
                <th scope="col">日期與地點</th>
                <th scope="col">狀態</th>
                <th scope="col">管理</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td><span className="font-mono">{itemCode(item.itemType, item.id)}</span></td>
                  <td>
                    <Link href={`/items/${item.id}`} className="font-bold underline">{item.name}</Link>
                  </td>
                  <td>{item.category.name}</td>
                  <td>
                    {formatDate(item.foundDate)}
                    <br />
                    <span className="text-ink-soft">{item.location.name}</span>
                  </td>
                  <td><ItemStatusBadge status={item.status} /></td>
                  <td>
                    <ItemManageControls
                      id={item.id}
                      itemName={item.name}
                      status={item.status}
                      isFound={item.itemType === "FOUND"}
                      storageLocation={item.storageLocation}
                      canChangeStatus={user.role === "ADMIN"}
                    />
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
