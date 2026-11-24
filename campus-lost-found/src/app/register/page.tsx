import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/RegisterForm";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "註冊" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="page-narrow">
      <h1 className="mb-2 text-3xl font-bold">建立帳號</h1>
      <p className="mb-6 text-ink-soft">註冊後就能登記遺失物、拾獲物，並申請認領。</p>
      <div className="panel">
        <RegisterForm />
      </div>
    </div>
  );
}
