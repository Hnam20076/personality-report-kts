"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  buildUniqueClientReport,
  getDefaultSampleReports,
  STORAGE_KEY,
  type ClientReportRecord,
} from "@/lib/local-report";
import type { QuizAnswer, QuizQuestion } from "@/lib/quiz";

interface QuizClientProps {
  questions: QuizQuestion[];
}

export function QuizClient({ questions }: QuizClientProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [infoLocked, setInfoLocked] = useState(false);
  const [nameError, setNameError] = useState("");

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, "A" | "B" | "C" | "D">>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("kts_respondent_info");
      if (!saved) return;
      const parsed = JSON.parse(saved) as { fullName?: string; identifier?: string };
      if (parsed.fullName && parsed.fullName.trim().split(/\s+/).length >= 2) {
        setFullName(parsed.fullName.trim());
        setIdentifier(parsed.identifier?.trim() || "");
        setInfoLocked(true);
      }
    } catch {
      // Bỏ qua lỗi đọc sessionStorage
    }
  }, []);

  function handleConfirmIdentity(e: FormEvent) {
    e.preventDefault();
    const cleaned = fullName.trim().replace(/\s+/g, " ");
    if (cleaned.split(" ").length < 2 || cleaned.length < 3) {
      setNameError("Vui lòng ghi rõ họ và tên (tối thiểu 2 từ) trước khi làm khảo sát.");
      return;
    }
    setNameError("");
    setFullName(cleaned);
    setInfoLocked(true);
    sessionStorage.setItem(
      "kts_respondent_info",
      JSON.stringify({ fullName: cleaned, identifier: identifier.trim() }),
    );
  }

  const currentQuestion = questions[step];
  const answeredCount = Object.keys(answers).length;
  const progressPct = Math.round(((step + 1) / questions.length) * 100);
  const allAnswered = answeredCount === questions.length;

  function chooseOption(questionId: string, optionId: "A" | "B" | "C" | "D") {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    setSubmitError("");
    if (step < questions.length - 1) {
      setTimeout(() => setStep((s) => Math.min(s + 1, questions.length - 1)), 140);
    }
  }

  function handleSubmitQuiz() {
    if (!allAnswered || submitting) return;
    setSubmitting(true);
    setSubmitError("");

    try {
      const payloadAnswers: QuizAnswer[] = questions.map((q) => ({
        questionId: q.id,
        optionId: answers[q.id],
      }));

      let existing: ClientReportRecord[] = [];
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) existing = JSON.parse(raw) as ClientReportRecord[];
      } catch {
        existing = [];
      }

      const exclusionPool = [...existing, ...getDefaultSampleReports()].map((item) => ({
        title: item.title,
        angleSummary: item.angleSummary,
        contentMd: item.contentMd,
      }));

      const newReport = buildUniqueClientReport({
        fullName,
        identifier,
        answers: payloadAnswers,
        exclusions: exclusionPool,
      });

      const updated = [newReport, ...existing].slice(0, 50);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      sessionStorage.removeItem("kts_respondent_info");

      router.push(`/report/?r=${encodeURIComponent(newReport.shareToken)}`);
    } catch {
      setSubmitError("Không thể tạo báo cáo lúc này. Vui lòng thử lại.");
      setSubmitting(false);
    }
  }

  if (!infoLocked) {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          Bước 1 / 2 · Thông tin định danh bắt buộc
        </span>
        <h1 className="mt-3 text-xl font-bold text-slate-900">
          Ghi rõ họ và tên trước khi làm trắc nghiệm
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Hệ thống cần lưu thông tin người khảo sát để gắn với bộ câu trả lời và tạo bản báo cáo Kỹ
          Thuật Số riêng không trùng lặp.
        </p>

        <form onSubmit={handleConfirmIdentity} className="mt-6 space-y-4">
          <div>
            <label htmlFor="quiz-fullname" className="block text-sm font-medium text-slate-800">
              Họ và tên <span className="text-red-600">*</span>
            </label>
            <input
              id="quiz-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (nameError) setNameError("");
              }}
              placeholder="Ví dụ: Trần Quốc Bảo"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label htmlFor="quiz-id" className="block text-sm font-medium text-slate-800">
              MSSV / Lớp <span className="font-normal text-slate-400">(tùy chọn)</span>
            </label>
            <input
              id="quiz-id"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Ví dụ: 71K30KTCD01"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {nameError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {nameError}
            </p>
          )}

          <button
            type="submit"
            className="w-full cursor-pointer rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            Xác nhận họ tên &amp; Mở câu hỏi
          </button>
        </form>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
        <div>
          <span className="text-slate-500">Người thực hiện: </span>
          <strong className="text-slate-900">{fullName}</strong>
          {identifier ? <span className="text-slate-500"> ({identifier})</span> : null}
        </div>
        <button
          type="button"
          onClick={() => setInfoLocked(false)}
          className="cursor-pointer text-xs font-medium text-blue-700 hover:underline"
        >
          Sửa họ tên
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>
            Câu {step + 1} / {questions.length} · {currentQuestion.context}
          </span>
          <span>
            Đã chọn {answeredCount}/{questions.length}
          </span>
        </div>

        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-700 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <h1 className="mt-6 text-lg font-bold leading-snug text-slate-900 sm:text-xl">
          {currentQuestion.prompt}
        </h1>

        <div className="mt-5 space-y-3">
          {currentQuestion.options.map((opt) => {
            const isSelected = answers[currentQuestion.id] === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => chooseOption(currentQuestion.id, opt.id)}
                className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 text-left text-sm transition ${
                  isSelected
                    ? "border-blue-700 bg-blue-50/70 text-slate-900 ring-1 ring-blue-700"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isSelected ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {opt.id}
                </span>
                <span className="leading-relaxed">{opt.label}</span>
              </button>
            );
          })}
        </div>

        {submitError && (
          <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {submitError}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={step === 0 || submitting}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Câu trước
          </button>

          <div className="flex items-center gap-2">
            {step < questions.length - 1 ? (
              <button
                type="button"
                disabled={!answers[currentQuestion.id] || submitting}
                onClick={() => setStep((s) => Math.min(questions.length - 1, s + 1))}
                className="cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Câu tiếp theo
              </button>
            ) : (
              <button
                type="button"
                disabled={!allAnswered || submitting}
                onClick={handleSubmitQuiz}
                className="cursor-pointer rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? "Đang phân tích tính cách & tạo báo cáo riêng..."
                  : "Hoàn thành & Tạo báo cáo cá nhân"}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {questions.map((q, index) => {
          const done = Boolean(answers[q.id]);
          const active = index === step;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setStep(index)}
              aria-label={`Đi tới câu ${index + 1}`}
              className={`h-8 w-8 cursor-pointer rounded-md text-xs font-semibold transition ${
                active
                  ? "bg-blue-700 text-white"
                  : done
                    ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                    : "bg-slate-200 text-slate-600 hover:bg-slate-300"
              }`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </section>
  );
}
