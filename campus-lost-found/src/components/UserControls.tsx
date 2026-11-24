"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { patchJson } from "@/lib/client-api";
import { ROLES, ROLE_LABEL, type Role } from "@/lib/constants";

interface Props {
  id: number;
  name: string;
  role: Role;
  isActive: boolean;
  isSelf: boolean;
}

export function UserControls({ id, name, role, isActive, isSelf }: Props) {
  const router = useRouter();
  const selectId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function update(body: Record<string, unknown>) {
    setBusy(true);
    setError(undefined);
    const res = await patchJson(`/api/users/${id}`, body);
    setBusy(false);
    if (res.ok) router.refresh();
    else setError(res.error);
  }

  if (isSelf) return <span className="text-sm text-ink-soft">目前登入的帳號</span>;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={selectId} className="sr-only">
          {name} 的角色
        </label>
        <select
          id={selectId}
          className="input w-auto"
          value={role}
          disabled={busy}
          onChange={(e) => update({ role: e.target.value })}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`btn btn-small ${isActive ? "btn-stop" : "btn-quiet"}`}
          disabled={busy}
          onClick={() => {
            if (isActive && !window.confirm(`確定要停用 ${name} 的帳號嗎？停用後對方無法登入。`)) return;
            update({ isActive: !isActive });
          }}
        >
          {isActive ? "停用" : "重新啟用"}
        </button>
      </div>
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
