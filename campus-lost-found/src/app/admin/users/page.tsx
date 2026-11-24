import type { Metadata } from "next";
import { UserControls } from "@/components/UserControls";
import { ROLE_LABEL, type Role } from "@/lib/constants";
import { formatTwDate } from "@/lib/format";
import { listUsers } from "@/lib/services/users";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "使用者管理" };

export default async function UsersPage() {
  const admin = await requirePageUser(["ADMIN"]);
  const users = await listUsers();

  return (
    <div className="page">
      <h1 className="mb-2 text-3xl font-bold">使用者管理</h1>
      <p className="mb-4 text-ink-soft">調整角色或停用帳號。你不能變更自己的帳號。</p>

      <div className="table-wrap">
        <table className="data-table">
          <caption className="sr-only">使用者清單</caption>
          <thead>
            <tr>
              <th scope="col">帳號</th>
              <th scope="col">姓名</th>
              <th scope="col">電子郵件</th>
              <th scope="col">電話</th>
              <th scope="col">註冊日期</th>
              <th scope="col">角色</th>
              <th scope="col">狀態</th>
              <th scope="col">操作</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="font-mono">{u.account}</td>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.phone ?? "—"}</td>
                <td>{formatTwDate(u.createdAt)}</td>
                <td>{ROLE_LABEL[u.role as Role] ?? u.role}</td>
                <td>
                  <span className={`badge ${u.isActive ? "badge-ok" : "badge-no"}`}>{u.isActive ? "啟用中" : "已停用"}</span>
                </td>
                <td>
                  <UserControls
                    id={u.id}
                    name={u.name}
                    role={u.role as Role}
                    isActive={u.isActive}
                    isSelf={u.id === admin.id}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
