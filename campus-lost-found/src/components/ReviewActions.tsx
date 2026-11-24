"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { postJson } from "@/lib/client-api";

interface Props {
  kind: "item" | "claim";
  id: number;
  approveLabel?: string;
}

export function ReviewActions({ kind, id, approveLabel = "通過" }: Props) {
  const router = useRouter();
  const noteId = useId();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const url = kind === "item" ? `/api/items/${id}/review` : `/api/claims/${id}/review`;

  async function submit(decision: "APPROVE" | "REJECT") {
    setBusy(true);
    setError(undefined);
    const res = await postJson(url, { decision, note: note.trim() || undefined });
    if (res.ok) {
      router.refresh();
      return;
    }
    setBusy(false);
    setError(res.fields?.note ?? res.error);
  }

  return (
    <div className="flex flex-col gap-2">
      {rejecting ? (
        <div>
          <label htmlFor={noteId} className="field-label">
            拒絕理由
          </label>
          <textarea
            id={noteId}
            className="input"
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-invalid={Boolean(error)}
            placeholder="例如：描述與拾獲物不符，請補充更多特徵"
          />
        </div>
      ) : null}

      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {rejecting ? (
          <>
            <button type="button" className="btn btn-stop btn-small" disabled={busy} onClick={() => submit("REJECT")}>
              確認拒絕
            </button>
            <button
              type="button"
              className="btn btn-quiet btn-small"
              disabled={busy}
              onClick={() => {
                setRejecting(false);
                setError(undefined);
              }}
            >
              取消
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-go btn-small" disabled={busy} onClick={() => submit("APPROVE")}>
              {approveLabel}
            </button>
            <button type="button" className="btn btn-stop btn-small" disabled={busy} onClick={() => setRejecting(true)}>
              拒絕
            </button>
          </>
        )}
      </div>
    </div>
  );
}
