import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "元跨境自动获客增长系统",
  description: "本地运行的跨境电商获客内容、数据和线索管理系统"
};

const navItems = [
  ["首页看板", "/"],
  ["导图导入", "/import"],
  ["知识库", "/knowledge"],
  ["内容生成", "/content"],
  ["内容日历", "/calendar"],
  ["数据录入", "/data"],
  ["爆点分析", "/analysis"],
  ["线索管理", "/leads"],
  ["每日复盘", "/review"]
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen">
        <div className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <Link href="/" className="text-xl font-bold text-brand">
              元跨境自动获客增长系统
            </Link>
            <nav className="flex flex-wrap gap-2">
              {navItems.map(([label, href]) => (
                <Link key={href} href={href} className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-paper hover:text-brand">
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
        <main className="mx-auto max-w-7xl px-5 py-6">{children}</main>
      </body>
    </html>
  );
}
