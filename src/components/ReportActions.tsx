"use client";

import { useState } from "react";

interface ReportActionsProps {
  title: string;
  fullName: string;
  contentMd: string;
}

export function ReportActions({ title, fullName, contentMd }: ReportActionsProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function handleDownloadMd() {
    const safeName = fullName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .toLowerCase();
    const blob = new Blob([contentMd], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bao_cao_ky_thuat_so_${safeName || "ca_nhan"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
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
        title={title}
        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
      >
        Tải file .md
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="cursor-pointer rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-800 sm:text-sm"
      >
        In / Lưu PDF (Times New Roman 13pt)
      </button>
    </div>
  );
}
