"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { patchJson } from "@/lib/client-api";

interface Props {
  id: number;
  itemName: string;
  status: string;
  isFound: boolean;
  storageLocation: string | null;
  canChangeStatus: boolean;
}

export function ItemManageControls({ id, itemName, status, isFound, storageLocation, canChangeStatus }: Props) {
  const router = useRouter();
  const inputId = useId();
  const [value, setValue] = useState(storageLocation ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string }>();

  async function save(body: Record<string, unknown>, okText: string) {
    setBusy(true);
    setMessage(undefined);
    const res = await patchJson(`/api/items/${id}`, body);
    setBusy(false);
    if (res.ok) {
      setMessage({ type: "ok", text: okText });
      router.refresh();
    } else {
      setMessage({ type: "error", text: res.fields?.storageLocation ?? res.error ?? "更新失敗" });
    }
  }

  return (
    <div className="flex min-w-60 flex-col gap-2">
      {isFound ? (
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor={inputId} className="sr-only">
              {itemName} 的存放位置
            </label>
            <input
              id={inputId}
              className="input"
              value={value}
              maxLength={50}
              placeholder="存放位置，例如：服務台 A 櫃"
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn btn-quiet btn-small"
            disabled={busy || value.trim() === (storageLocation ?? "")}
            onClick={() => save({ storageLocation: value.trim() }, "已儲存存放位置")}
          >
            儲存
          </button>
        </div>
      ) : null}

      {canChangeStatus && status === "OPEN" ? (
        <button type="button" className="btn btn-stop btn-small self-start" disabled={busy} onClick={() => save({ status: "CLOSED" }, "已結案")}>
          結案（下架）
        </button>
      ) : null}
      {canChangeStatus && status === "CLOSED" ? (
        <button type="button" className="btn btn-quiet btn-small self-start" disabled={busy} onClick={() => save({ status: "OPEN" }, "已重新公開")}>
          重新公開
        </button>
      ) : null}

      {message ? (
        <p className={message.type === "ok" ? "text-sm text-locker" : "field-error"} role={message.type === "ok" ? "status" : "alert"}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
