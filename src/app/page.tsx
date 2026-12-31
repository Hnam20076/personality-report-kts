import { PublicReportList } from "@/components/PublicReportList";
import { StartQuizForm } from "@/components/StartQuizForm";

export default function HomePage() {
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
                Đối chiếu kho bài đã tạo để tránh trùng ý tưởng, chia sẻ công khai qua link.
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

      <PublicReportList />
    </div>
  );
}
