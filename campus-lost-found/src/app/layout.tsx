import type { Metadata, Viewport } from "next";
import { Nav } from "@/components/Nav";
import { getCurrentUser } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "校園失物招領", template: "%s｜校園失物招領" },
  description: "校園失物招領暨認領管理平台：登記遺失物與拾獲物、搜尋物品、線上申請認領。",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="zh-Hant">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-paper focus:px-3 focus:py-2"
        >
          跳到主要內容
        </a>
        <Nav user={user} />
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
