import { Suspense } from "react";
import { ReportViewClient } from "@/components/ReportViewClient";

export const metadata = {
  title: "Báo cáo Kỹ Thuật Số Cá nhân hóa",
};

export default function ReportPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Đang tải hồ sơ tính cách và bài báo cáo...
        </div>
      }
    >
      <ReportViewClient />
    </Suspense>
  );
}
