"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page-narrow">
      <h1 className="mb-3 text-3xl font-bold">發生錯誤</h1>
      <p className="mb-4 text-ink-soft">系統暫時無法處理這個頁面，請再試一次。如果持續發生，請聯絡服務台。</p>
      <button type="button" className="btn" onClick={reset}>
        重新載入
      </button>
    </div>
  );
}
