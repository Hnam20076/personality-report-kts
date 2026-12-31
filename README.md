# Khảo sát Tính cách & Tạo Báo cáo Kỹ Thuật Số Cá nhân hóa

Ứng dụng web công khai (Next.js App Router + TypeScript + Tailwind CSS + SQLite/LibSQL) cho phép người dùng nhập rõ họ tên, làm bài trắc nghiệm tính cách 10 câu (~2 phút), lưu trữ câu trả lời, phân tích phong cách làm báo cáo mong muốn và sinh bài tiểu luận Kỹ Thuật Số (`71ELEC30083`) cá thể hóa không trùng ý tưởng và ngôn từ.

## Tính năng chính

- **Định danh bắt buộc**: Yêu cầu ghi rõ Họ và tên (tối thiểu 2 từ) trước khi mở bài khảo sát.
- **Trắc nghiệm 10 câu đo 4 trục tính cách**: Thực chứng/Trực giác, Hệ thống/Linh hoạt, Cô đọng/Diễn giải, Thực hành/Lý thuyết.
- **Phân tích nhu cầu báo cáo**: Lưu đầy đủ 10 đáp án vào cơ sở dữ liệu và phân tích trực tiếp bố cục, giọng văn, cách dẫn chứng và trọng tâm rubric người dùng mong muốn.
- **Báo cáo độc lập không trùng lặp**: Kết hợp Exclusion Registry, bộ lọc dấu hiệu văn phong AI và cổng đo tương đồng 5-gram Jaccard.
- **Chế độ kép (Dual Mode)**:
  - Có `GEMINI_API_KEY`: gọi Gemini API với 2 prompt chuyên biệt ở phía server.
  - Không có API key: tự động chạy động cơ cá thể hóa nội bộ đầy đủ 6 nội dung đề Kỹ Thuật Số.
- **Chia sẻ công khai**: Trang chủ liệt kê danh sách báo cáo public, mỗi báo cáo có link riêng `/report/[id]`, nút tải `.md` và in PDF chuẩn Times New Roman 13pt.

## Chạy cục bộ

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

## Biến môi trường

Sao chép `.env.example` thành `.env.local`:

```env
DATABASE_URL=file:data/app.db
DATABASE_AUTH_TOKEN=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

Khi deploy công khai lên Vercel, cấu hình `DATABASE_URL` sang Turso (`libsql://<your-db>.turso.io`) cùng `DATABASE_AUTH_TOKEN`.

## Kiểm thử

```bash
npm run typecheck
npm test
npm run build
```
