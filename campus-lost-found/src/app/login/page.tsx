import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "登入" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="page-narrow">
      <div className="mb-6">
        <span className="tag" aria-hidden="true">F-000001</span>
        <h1 className="mt-3 text-3xl font-bold">東西不見了，或撿到東西？</h1>
        <p className="mt-2 text-ink-soft">登入後可以登記、搜尋，並線上申請認領。</p>
      </div>
      <div className="panel">
        <h2 className="mb-5 text-xl font-bold">登入</h2>
        <LoginForm />
      </div>
    </div>
  );
}
