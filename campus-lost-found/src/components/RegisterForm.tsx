"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/client-api";
import { Field } from "./Field";

export function RegisterForm() {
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
    const res = await postJson("/api/auth/register", Object.fromEntries(fd.entries()));
    if (res.ok) {
      router.replace("/");
      router.refresh();
      return;
    }
    setBusy(false);
    setFields(res.fields ?? {});
    setError(res.fields && Object.keys(res.fields).length ? "請修正標示的欄位後再送出" : res.error);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5" aria-label="註冊表單">
      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <Field
        id="account"
        label="學校帳號"
        required
        error={fields.account}
        hint="4 到 20 個字元，可使用英文字母、數字、底線、句點與連字號"
      >
        {(p) => <input {...p} name="account" className="input" autoComplete="username" autoCapitalize="none" maxLength={20} required />}
      </Field>

      <Field id="name" label="姓名" required error={fields.name} hint="最多 30 個字">
        {(p) => <input {...p} name="name" className="input" autoComplete="name" maxLength={30} required />}
      </Field>

      <Field id="email" label="電子郵件" required error={fields.email}>
        {(p) => <input {...p} name="email" type="email" className="input" autoComplete="email" maxLength={100} required />}
      </Field>

      <Field id="phone" label="聯絡電話" error={fields.phone} hint="選填。只能包含數字、+、-，長度 8 到 15 個字元">
        {(p) => <input {...p} name="phone" type="tel" className="input" autoComplete="tel" maxLength={15} />}
      </Field>

      <Field id="password" label="密碼" required error={fields.password} hint="8 到 64 個字元，至少包含一個英文字母與一個數字">
        {(p) => <input {...p} name="password" type="password" className="input" autoComplete="new-password" maxLength={64} required />}
      </Field>

      <Field id="confirmPassword" label="確認密碼" required error={fields.confirmPassword}>
        {(p) => <input {...p} name="confirmPassword" type="password" className="input" autoComplete="new-password" maxLength={64} required />}
      </Field>

      <button type="submit" className="btn" disabled={busy}>
        {busy ? "註冊中…" : "建立帳號"}
      </button>

      <p className="text-center text-sm">
        已經有帳號？{" "}
        <Link href="/login" className="font-bold underline">
          回到登入
        </Link>
      </p>
    </form>
  );
}
