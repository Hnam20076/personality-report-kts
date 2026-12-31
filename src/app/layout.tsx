import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Khảo sát Tính cách & Báo cáo Kỹ Thuật Số Cá nhân hóa",
  description:
    "Bài trắc nghiệm tính cách ngắn giúp phân tích phong cách làm báo cáo và sinh tiểu luận Kỹ Thuật Số (71ELEC30083) độc lập cho từng người.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen antialiased">
        <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5 text-slate-900">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-sm font-bold text-white">
                KS
              </span>
              <div>
                <div className="text-sm font-semibold leading-tight">
                  Khảo sát &amp; Báo cáo Kỹ Thuật Số
                </div>
                <div className="text-xs text-slate-500">Học phần 71ELEC30083 · Công khai</div>
              </div>
            </Link>
            <nav className="flex items-center gap-3 text-sm">
              <Link
                href="/"
                className="rounded-md px-3 py-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Trang chủ
              </Link>
              <Link
                href="/quiz"
                className="rounded-md bg-blue-700 px-3.5 py-1.5 font-medium text-white transition hover:bg-blue-800"
              >
                Làm khảo sát
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
