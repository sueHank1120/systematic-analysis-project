import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page-narrow">
      <h1 className="mb-3 text-3xl font-bold">找不到這個頁面</h1>
      <p className="mb-4 text-ink-soft">網址可能打錯了，或這件物品已經不公開。</p>
      <Link href="/" className="btn">回首頁</Link>
    </div>
  );
}
