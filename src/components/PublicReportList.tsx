"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getDefaultSampleReports,
  STORAGE_KEY,
  type ClientReportRecord,
} from "@/lib/local-report";

export function PublicReportList() {
  const [reports, setReports] = useState<ClientReportRecord[]>(() => getDefaultSampleReports());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as ClientReportRecord[];
      if (Array.isArray(saved) && saved.length > 0) {
        const defaults = getDefaultSampleReports();
        const savedIds = new Set(saved.map((item) => item.id));
        setReports([...saved, ...defaults.filter((d) => !savedIds.has(d.id))]);
      }
    } catch {
      // Giữ danh sách mẫu mặc định
    }
  }, []);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Danh sách báo cáo công khai ({reports.length})
          </h2>
          <p className="text-sm text-slate-500">
            Mỗi báo cáo có đường dẫn công khai riêng; ai mở link đều xem được đầy đủ hồ sơ tính cách,
            10 câu trả lời và bài báo cáo độc lập.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((item) => {
          const uniquenessPct = Math.max(0, Math.round((1 - item.similarityScore) * 100));
          return (
            <Link
              key={item.id}
              href={`/report/?r=${encodeURIComponent(item.shareToken)}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-400 hover:shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {item.profile.code} · {item.profile.archetype}
                  </span>
                  <span className="text-xs font-medium text-emerald-700">
                    Khác biệt {uniquenessPct}%
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-blue-700">
                  {item.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {item.angleSummary}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>
                  <strong className="text-slate-700">{item.fullName}</strong>
                  {item.identifier ? ` · ${item.identifier}` : ""}
                </span>
                <span>{new Date(item.createdAt).toLocaleDateString("vi-VN")}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
