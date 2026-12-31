"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function StartQuizForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = fullName.trim().replace(/\s+/g, " ");
    if (cleaned.split(" ").length < 2 || cleaned.length < 3) {
      setError("Vui lòng nhập đầy đủ họ và tên (tối thiểu 2 từ) trước khi bắt đầu khảo sát.");
      return;
    }

    setError("");
    sessionStorage.setItem(
      "kts_respondent_info",
      JSON.stringify({
        fullName: cleaned,
        identifier: identifier.trim(),
      }),
    );
    router.push("/quiz");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="fullName" className="block text-sm font-medium text-slate-800">
          Họ và tên <span className="text-red-600">*</span>
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          required
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (error) setError("");
          }}
          placeholder="Ví dụ: Nguyễn Minh Anh"
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
        />
        <p className="mt-1 text-xs text-slate-500">
          Họ tên được lưu kèm câu trả lời và hiển thị trên bìa báo cáo cá nhân của bạn.
        </p>
      </div>

      <div>
        <label htmlFor="identifier" className="block text-sm font-medium text-slate-800">
          MSSV hoặc Lớp <span className="font-normal text-slate-400">(không bắt buộc)</span>
        </label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="Ví dụ: 2374802010123 - 71K30KTCD01"
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="w-full cursor-pointer rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        Lưu thông tin &amp; Bắt đầu trắc nghiệm (10 câu)
      </button>
    </form>
  );
}
