"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/client-api";
import { Field } from "./Field";

interface Props {
  itemId: number;
  itemLabel: string;
  applicantLabel: string;
  defaultContact: string;
}

export function ClaimForm({ itemId, itemLabel, applicantLabel, defaultContact }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [fields, setFields] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    setFields({});
    const fd = new FormData(e.currentTarget);
    const res = await postJson("/api/claims", {
      itemId,
      description: fd.get("description"),
      contactInfo: fd.get("contactInfo"),
    });
    if (res.ok) {
      router.push("/claims/mine?submitted=1");
      router.refresh();
      return;
    }
    setBusy(false);
    setFields(res.fields ?? {});
    setError(res.fields && Object.keys(res.fields).length ? "請修正標示的欄位後再送出" : res.error);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5" aria-label="認領申請表單">
      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div>
        <p className="field-label">申請人</p>
        <p className="input flex items-center bg-ink-wash">{applicantLabel}</p>
      </div>
      <div>
        <p className="field-label">申請物品</p>
        <p className="input flex items-center bg-ink-wash">{itemLabel}</p>
      </div>

      <Field
        id="description"
        label="物品特徵描述"
        required
        error={fields.description}
        hint="10 到 500 個字。請寫出只有失主才知道的細節，例如內附的物品、刮痕位置、鎖定畫面。管理員會用它核對，描述太籠統會被退回。"
      >
        {(p) => <textarea {...p} name="description" className="input" maxLength={500} required />}
      </Field>

      <Field
        id="contactInfo"
        label="聯絡方式"
        required
        error={fields.contactInfo}
        hint="電子郵件或電話號碼，審核結果與領取通知會用這個聯絡你。"
      >
        {(p) => <input {...p} name="contactInfo" className="input" maxLength={100} defaultValue={defaultContact} required />}
      </Field>

      <button type="submit" className="btn btn-go" disabled={busy}>
        {busy ? "送出中…" : "送出認領申請"}
      </button>
    </form>
  );
}
