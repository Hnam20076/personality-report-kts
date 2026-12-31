import Link from "next/link";
import { StartQuizForm } from "@/components/StartQuizForm";
import { listPublicReports } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const reports = await listPublicReports(30);

  return (
    <div className="space-y-10">
      <section className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-7">
          <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Môn Kỹ Thuật Số (71ELEC30083) · Đại học Văn Lang
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Trắc nghiệm tính cách để tạo bài báo cáo riêng cho từng người
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Hoàn thành 10 câu hỏi ngắn trong khoảng 2 phút. Hệ thống lưu lại thông tin và đáp án,
            phân tích ngay phong cách báo cáo bạn mong muốn, sau đó sinh bản tiểu luận Kỹ Thuật Số
            đầy đủ 6 nội dung đề bài với góc tiếp cận và ngôn từ độc lập không trùng lặp.
          </p>

          <div className="grid gap-3 pt-1 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-blue-700">Bước 1</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">Ghi rõ họ tên</div>
              <p className="mt-1 text-xs text-slate-600">
                Lưu thông tin định danh làm cơ sở triển khai báo cáo cá nhân.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-blue-700">Bước 2</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">Trắc nghiệm 10 câu</div>
              <p className="mt-1 text-xs text-slate-600">
                Đo 4 trục tư duy và phân tích chính xác kiểu báo cáo bạn muốn làm.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-blue-700">Bước 3</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">Báo cáo độc lập</div>
              <p className="mt-1 text-xs text-slate-600">
                Đối chiếu kho bài đã tạo để tránh trùng ý tưởng, xem công khai qua link.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="text-lg font-bold text-slate-900">Bắt đầu khảo sát mới</h2>
          <p className="mt-1 mb-5 text-xs text-slate-500">
            Bắt buộc nhập rõ họ và tên trước khi mở danh sách câu hỏi.
          </p>
          <StartQuizForm />
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Danh sách báo cáo công khai ({reports.length})
            </h2>
            <p className="text-sm text-slate-500">
              Mọi người đều có thể xem kết quả phân tích tính cách và bài báo cáo độc lập của từng cá nhân.
            </p>
          </div>
        </div>

        {reports.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Chưa có bài khảo sát nào được tạo. Hãy nhập họ tên ở khung trên để tạo báo cáo đầu tiên.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reports.map((item) => {
              const uniquenessPct = Math.max(0, Math.round((1 - item.similarityScore) * 100));
              return (
                <Link
                  key={item.id}
                  href={`/report/${item.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-400 hover:shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                        {item.personalityCode} · {item.archetype}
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
        )}
      </section>
    </div>
  );
}
