"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/client-api";

export function HandoverButton({ id, receiverName }: { id: number; receiverName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function complete() {
    const ok = window.confirm(`確認已經把物品交給 ${receiverName}，並核對過證件嗎？`);
    if (!ok) return;
    setBusy(true);
    setError(undefined);
    const res = await postJson(`/api/handovers/${id}/complete`, {});
    if (res.ok) {
      router.refresh();
      return;
    }
    setBusy(false);
    setError(res.error);
  }

  return (
    <div className="flex flex-col gap-1">
      <button type="button" className="btn btn-go btn-small self-start" onClick={complete} disabled={busy}>
        {busy ? "處理中…" : "確認已交給領取人"}
      </button>
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
