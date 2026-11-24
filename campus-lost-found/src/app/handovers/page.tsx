import type { Metadata } from "next";
import Link from "next/link";
import { HandoverButton } from "@/components/HandoverButton";
import { HandoverStatusBadge } from "@/components/StatusBadge";
import { formatDateTime, handoverCode, itemCode } from "@/lib/format";
import { listHandovers } from "@/lib/services/handovers";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "物品交接紀錄" };

export default async function HandoversPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requirePageUser(["STAFF", "ADMIN"]);
  const { status } = await searchParams;
  const filter = status === "PENDING" || status === "COMPLETED" ? status : undefined;
  const handovers = await listHandovers(filter);

  return (
    <div className="page">
      <h1 className="mb-2 text-3xl font-bold">物品交接紀錄</h1>
      <p className="mb-4 text-ink-soft">認領申請通過後會出現在這裡。核對領取人證件，把物品交出去後，按「確認已交給領取人」。</p>

      <nav aria-label="交接狀態篩選" className="mb-4 flex gap-2">
        <Link href="/handovers" className={`btn btn-small ${!filter ? "" : "btn-quiet"}`} aria-current={!filter ? "page" : undefined}>全部</Link>
        <Link href="/handovers?status=PENDING" className={`btn btn-small ${filter === "PENDING" ? "" : "btn-quiet"}`} aria-current={filter === "PENDING" ? "page" : undefined}>待交接</Link>
        <Link href="/handovers?status=COMPLETED" className={`btn btn-small ${filter === "COMPLETED" ? "" : "btn-quiet"}`} aria-current={filter === "COMPLETED" ? "page" : undefined}>已完成</Link>
      </nav>

      {handovers.length === 0 ? (
        <div className="panel">目前沒有交接紀錄。</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <caption className="sr-only">物品交接紀錄</caption>
            <thead>
              <tr>
                <th scope="col">交接編號</th>
                <th scope="col">物品名稱</th>
                <th scope="col">領取人</th>
                <th scope="col">交接人員</th>
                <th scope="col">交接日期</th>
                <th scope="col">存放位置</th>
                <th scope="col">交接狀態</th>
                <th scope="col">操作</th>
              </tr>
            </thead>
            <tbody>
              {handovers.map((h) => (
                <tr key={h.id}>
                  <td className="font-mono">{handoverCode(h.id)}</td>
                  <td>
                    <Link href={`/items/${h.item.id}`} className="font-bold underline">{h.item.name}</Link>
                    <br />
                    <span className="font-mono text-sm text-ink-soft">{itemCode("FOUND", h.item.id)}</span>
                  </td>
                  <td>
                    {h.receiver.name}（{h.receiver.account}）
                    <br />
                    <span className="text-sm text-ink-soft">{h.claim.contactInfo}</span>
                  </td>
                  <td>{h.staff?.name ?? "—"}</td>
                  <td>{formatDateTime(h.handoverDate)}</td>
                  <td>{h.storageLocation || h.item.storageLocation || "尚未登記"}</td>
                  <td><HandoverStatusBadge status={h.status} /></td>
                  <td>
                    {h.status === "PENDING" ? <HandoverButton id={h.id} receiverName={h.receiver.name} /> : "—"}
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
