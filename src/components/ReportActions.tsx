"use client";

import { useState } from "react";
import { generateReportDocxBlob } from "@/lib/export-docx";
import type { ClientReportRecord } from "@/lib/local-report";

interface ReportActionsProps {
  report: ClientReportRecord;
}

function buildSafeFilename(fullName: string): string {
  return (
    fullName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .toLowerCase() || "ca_nhan"
  );
}

export function ReportActions({ report }: ReportActionsProps) {
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleDownloadDocx() {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await generateReportDocxBlob(report);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tieu_luan_ky_thuat_so_${buildSafeFilename(report.fullName)}.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  function handleDownloadMd() {
    const blob = new Blob([report.contentMd], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bao_cao_ky_thuat_so_${buildSafeFilename(report.fullName)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={exporting}
        onClick={handleDownloadDocx}
        className="cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-800 disabled:opacity-60 sm:text-sm"
      >
        {exporting ? "Đang tạo file Word..." : "Tải báo cáo Word (.docx)"}
      </button>
      <button
        type="button"
        onClick={handleCopyLink}
        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
      >
        {copied ? "Đã sao chép link public" : "Sao chép link công khai"}
      </button>
      <button
        type="button"
        onClick={handleDownloadMd}
        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
      >
        Tải .md
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
      >
        In / PDF
      </button>
    </div>
  );
}
