import Link from "next/link";
import { notFound } from "next/navigation";
import { MarkdownView } from "@/components/MarkdownView";
import { ReportActions } from "@/components/ReportActions";
import { getReportDetail } from "@/lib/db";
import { QUIZ_QUESTIONS } from "@/lib/quiz";

export const dynamic = "force-dynamic";

const AXIS_LABELS = [
  { key: "analytical" as const, left: "Trực giác tổng quan", right: "Thực chứng dữ liệu" },
  { key: "structured" as const, left: "Linh hoạt ứng biến", right: "Hệ thống tuần tự" },
  { key: "concise" as const, left: "Diễn giải theo mạch", right: "Ngắn gọn chốt kết luận" },
  { key: "practical" as const, left: "Nền tảng lý thuyết", right: "Ứng dụng thực hành" },
];

export default async function ReportPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const report = await getReportDetail(id);
  if (!report) notFound();

  const uniquenessPct = Math.max(0, Math.round((1 - report.similarityScore) * 100));
  const answerLookup = new Map(report.answers.map((a) => [a.questionId, a.optionId]));

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-sm font-medium text-blue-700 hover:underline">
          &larr; Quay lại danh sách công khai
        </Link>
        <ReportActions
          title={report.title}
          fullName={report.fullName}
          contentMd={report.contentMd}
        />
      </div>

      {/* Khối 1: Hồ sơ người thực hiện & Phân tích tính cách */}
      <section className="no-print rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                {report.profile.code} · {report.profile.archetype}
              </span>
              <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                Độ khác biệt ngôn từ: {uniquenessPct}%
              </span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                {report.generationMode === "gemini" ? "Sinh bằng Gemini AI" : "Động cơ cá thể hóa"}
              </span>
            </div>
            <h1 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">{report.fullName}</h1>
            <p className="mt-1 text-xs text-slate-500">
              {report.identifier ? `MSSV / Lớp: ${report.identifier} · ` : ""}
              Hoàn thành lúc {new Date(report.createdAt).toLocaleString("vi-VN")}
            </p>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-700">
              {report.profile.summary}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {AXIS_LABELS.map((axis) => {
            const val = report.profile.scores[axis.key];
            return (
              <div key={axis.key} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <div className="flex justify-between text-xs font-medium text-slate-600">
                  <span>{axis.left}</span>
                  <span className="font-bold text-blue-700">{val}%</span>
                  <span>{axis.right}</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-blue-700" style={{ width: `${val}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Khối 2: Phân tích từ bài trắc nghiệm — Người dùng muốn làm báo cáo như thế nào? */}
      <section className="no-print rounded-2xl border border-blue-200 bg-blue-50/40 p-6">
        <h2 className="text-lg font-bold text-slate-900">
          Phân tích từ bài trắc nghiệm: {report.fullName} muốn làm báo cáo như thế nào?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          {report.profile.reportPreference.summary}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-blue-100 bg-white p-4">
            <div className="text-xs font-semibold text-blue-700">Bố cục mong muốn</div>
            <p className="mt-1 text-sm text-slate-700">
              {report.profile.reportPreference.structureStyle}
            </p>
          </div>
          <div className="rounded-xl border border-blue-100 bg-white p-4">
            <div className="text-xs font-semibold text-blue-700">Giọng văn phù hợp</div>
            <p className="mt-1 text-sm text-slate-700">
              {report.profile.reportPreference.toneStyle}
            </p>
          </div>
          <div className="rounded-xl border border-blue-100 bg-white p-4">
            <div className="text-xs font-semibold text-blue-700">Cách dẫn chứng kỹ thuật</div>
            <p className="mt-1 text-sm text-slate-700">
              {report.profile.reportPreference.evidenceStyle}
            </p>
          </div>
          <div className="rounded-xl border border-blue-100 bg-white p-4">
            <div className="text-xs font-semibold text-blue-700">Trọng tâm ăn điểm Rubric</div>
            <p className="mt-1 text-sm text-slate-700">
              {report.profile.reportPreference.focusPriority}
            </p>
          </div>
        </div>

        <details className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-800">
            Xem lại toàn bộ 10 câu trả lời đã lưu trong cơ sở dữ liệu
          </summary>
          <ol className="mt-3 space-y-2.5 border-t border-slate-100 pt-3 text-xs text-slate-700 sm:text-sm">
            {QUIZ_QUESTIONS.map((q, idx) => {
              const chosenId = answerLookup.get(q.id);
              const chosenOpt = q.options.find((o) => o.id === chosenId);
              return (
                <li key={q.id} className="leading-relaxed">
                  <div className="font-medium text-slate-900">
                    {idx + 1}. {q.prompt}
                  </div>
                  <div className="mt-0.5 text-blue-800">
                    Đáp án đã chọn ({chosenId}): {chosenOpt?.label ?? "Không có"}
                  </div>
                </li>
              );
            })}
          </ol>
        </details>
      </section>

      {/* Khối 3: Nội dung báo cáo cá thể hóa độc lập */}
      <section className="print-clean rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <MarkdownView content={report.contentMd} />
      </section>
    </div>
  );
}
