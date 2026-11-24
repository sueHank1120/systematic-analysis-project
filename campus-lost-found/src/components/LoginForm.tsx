"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/client-api";
import { Field } from "./Field";

export function LoginForm() {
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
    const res = await postJson("/api/auth/login", {
      account: fd.get("account"),
      password: fd.get("password"),
    });
    if (res.ok) {
      router.replace("/");
      router.refresh();
      return;
    }
    setBusy(false);
    setFields(res.fields ?? {});
    setError(res.fields && Object.keys(res.fields).length ? undefined : res.error);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5" aria-label="登入表單">
      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <Field id="account" label="學校帳號" required error={fields.account} hint="學號或教職員帳號，例如 stu001">
        {(p) => (
          <input
            {...p}
            name="account"
            className="input"
            autoComplete="username"
            autoCapitalize="none"
            maxLength={20}
            required
          />
        )}
      </Field>

      <Field id="password" label="密碼" required error={fields.password}>
        {(p) => (
          <input
            {...p}
            name="password"
            type="password"
            className="input"
            autoComplete="current-password"
            maxLength={64}
            required
          />
        )}
      </Field>

      <button type="submit" className="btn" disabled={busy}>
        {busy ? "登入中…" : "登入"}
      </button>

      <p className="text-center text-sm">
        還沒有帳號？{" "}
        <Link href="/register" className="font-bold underline">
          註冊新帳號
        </Link>
      </p>
    </form>
  );
}
