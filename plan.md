# Kế hoạch triển khai Web App Trắc nghiệm Tính cách & Tạo Báo cáo Cá nhân hóa

## 1. Mục tiêu và phạm vi sản phẩm

Xây dựng một ứng dụng web công khai (public) cho phép bất kỳ ai truy cập, làm bài trắc nghiệm ngắn về tính cách và nhận một bản báo cáo riêng biệt.

Các yêu cầu bắt buộc:
1. **Bắt buộc định danh trước khi làm bài**: Người dùng phải nhập rõ Họ và tên (kèm tùy chọn mã số/email nếu cần phân biệt người trùng tên) trước khi mở câu hỏi khảo sát. Hệ thống lưu thông tin này ngay từ đầu để làm căn cứ triển khai báo cáo.
2. **Bài trắc nghiệm tính cách gọn nhẹ**: 10 câu hỏi tình huống ngắn (hoàn thành trong khoảng 2 phút) đo 4 trục hành vi:
   - Cách tiếp nhận vấn đề: Thực chứng dữ liệu hay Trực giác tổng quan.
   - Cách tổ chức công việc: Hệ thống tuần tự hay Linh hoạt ứng biến.
   - Phong cách trình bày: Ngắn gọn đi thẳng kết luận hay Dẫn dắt theo mạch phân tích.
   - Góc nhìn ưu tiên: Ứng dụng thực tế hay Nền tảng lý thuyết.
3. **Lưu trữ câu trả lời và phân tích nhu cầu báo cáo**: Ngay khi nộp bài, hệ thống lưu toàn bộ đáp án thô vào cơ sở dữ liệu và trả về ngay phần phân tích: từ hồ sơ tính cách này, người dùng muốn một bản báo cáo theo cấu trúc, giọng văn, độ sâu và cách minh họa như thế nào.
4. **Báo cáo cá thể độc lập, không trùng ý tưởng và ngôn từ**: Mỗi người nhận một bản báo cáo riêng có URL công khai (`/report/[id]`). Hệ thống đối chiếu với các báo cáo đã tạo trước đó để chặn trùng lặp góc tiếp cận, cấu trúc mục và cụm từ đặc trưng.
5. **Tương thích bối cảnh thực tế**: Cho phép cấu hình chủ đề báo cáo đầu vào (mặc định có thể dùng cho đề tiểu luận trong thư mục `Bài Tập/` hoặc nhập chủ đề tự do).

### Những thứ chủ động bỏ qua (theo nguyên tắc YAGNI của `/ponytail`)
- Không xây dựng hệ thống đăng ký tài khoản, mật khẩu, phân quyền phức tạp.
- Không tách riêng backend/frontend thành nhiều repo hay dùng microservices, message queue.
- Không làm trang quản trị CMS phức tạp; chỉ có một trang xem danh sách khảo sát đã lưu bảo vệ bằng biến môi trường `ADMIN_KEY`.

---

## 2. Phân công chức trách cho 6 skill

Mỗi skill đảm nhiệm đúng một vai trò rõ ràng trong suốt quá trình thiết kế, lập trình và nghiệm thu:

| Skill | Chức trách chính | Đầu ra cụ thể trong dự án |
| :--- | :--- | :--- |
| `/ponytail` | Giữ kiến trúc tối giản, cắt bỏ mọi thành phần thừa, đảm bảo mỗi logic quan trọng đều có kiểm tra gọn. | Chọn stack 1 repo (Next.js App Router + SQLite/Postgres), giới hạn số thư viện cài thêm, viết self-check cho bộ chấm điểm và bộ kiểm tra trùng lặp. |
| `/antigravity-skills` | Thiết kế kiến trúc hệ thống, mô hình dữ liệu, API contract và bảo mật đầu vào (`nextjs-app-router-patterns`, `database-architect`, `api-design-principles`, `backend-security-coder`). | Schema 3 bảng, các endpoint REST có validate bằng Zod, rate limit cơ bản chống spam public, xử lý lỗi chuẩn. |
| `/claude-skills` | Thiết kế trải nghiệm khảo sát ít ma sát, khả năng truy cập và tiêu chí nghiệm thu (`form-cro`, `design-qa`, `a11y-audit`, `agile-product-owner`). | Luồng nhập tên -> làm 10 câu hỏi -> xem phân tích & báo cáo mượt trên mobile (375px) và desktop (1440px), danh sách tiêu chí hoàn thành từng giai đoạn. |
| `/prompt-master` | Thiết kế prompt sản xuất cho 2 tác vụ AI: phân tích nhu cầu báo cáo từ trắc nghiệm và sinh báo cáo cá thể có ràng buộc chống trùng. | File `src/lib/prompts.ts` chứa 2 prompt đã tối ưu (ràng buộc đặt ở 30% đầu, khóa định dạng JSON/Markdown, không yêu cầu hidden CoT, không nhúng API key). |
| `/humanizer` | Khử dấu hiệu văn phong AI và đảm bảo giọng văn mỗi báo cáo tự nhiên, mang sắc thái riêng của từng kiểu tính cách. | Lớp quy tắc hậu kiểm trong `src/lib/humanizer.ts` (loại bỏ câu "không chỉ X mà còn Y", mở bài dàn dựng, từ AI sáo rỗng, in đậm tràn lan) kết hợp bộ đo độ tương đồng ngôn từ. |
| `/open-code-review` | Kiểm tra chất lượng mã nguồn độc lập trước khi chạy thực tế và trước khi deploy public. | Cấu hình `.opencodereview/rule.json`, chạy `ocr review --audience agent` (hoặc chế độ delegate) sau mỗi mốc lớn để bắt lỗi bảo mật, bug logic và hiệu năng. |

---

## 3. Kiến trúc kỹ thuật và mô hình dữ liệu

### Stack đề xuất (gọn nhất để chạy public)
- **Framework**: Next.js (App Router) + TypeScript + Tailwind CSS.
- **Validation**: `zod` (kiểm tra dữ liệu ở cả form lẫn API).
- **Cơ sở dữ liệu**:
  - Chạy local / VPS: SQLite (dùng `better-sqlite3` hoặc Prisma + SQLite) để không cần cài thêm dịch vụ ngoài.
  - Deploy public trên Vercel: chuyển connection sang **Turso (LibSQL)** hoặc **Supabase PostgreSQL** (chỉ đổi driver/URL, giữ nguyên schema).
- **AI sinh phân tích & báo cáo**: Gemini API (`@google/genai`) chạy hoàn toàn ở phía server (Route Handler), dùng biến môi trường `GEMINI_API_KEY`.

### Thiết kế cơ sở dữ liệu (3 bảng)

1. `respondents` (Thông tin người tham gia)
   - `id` (UUID, khóa chính)
   - `full_name` (TEXT, bắt buộc, tối thiểu 2 từ)
   - `identifier` (TEXT, tùy chọn, ví dụ MSSV hoặc email để phân biệt người trùng tên)
   - `created_at` (TIMESTAMP)

2. `quiz_submissions` (Câu trả lời trắc nghiệm & kết quả phân tích)
   - `id` (UUID, khóa chính)
   - `respondent_id` (UUID, khóa ngoại -> `respondents.id`)
   - `answers_json` (JSONB/TEXT: lưu đủ 10 cặp `{ questionId, optionId, value }`)
   - `trait_scores_json` (JSONB/TEXT: điểm số trên 4 trục tính cách)
   - `personality_code` (TEXT: mã nhóm tính cách tổng hợp, ví dụ `DSCA`)
   - `report_preference_json` (JSONB/TEXT: phân tích chi tiết người dùng muốn làm báo cáo như thế nào gồm cấu trúc, giọng văn, độ dài, cách dẫn chứng, trọng tâm nội dung)
   - `created_at` (TIMESTAMP)

3. `reports` (Báo cáo cá thể độc lập & dữ liệu chống trùng)
   - `id` (UUID, khóa chính, dùng làm đường dẫn public `/report/[id]`)
   - `submission_id` (UUID, khóa ngoại -> `quiz_submissions.id`)
   - `topic` (TEXT: chủ đề báo cáo)
   - `title` (TEXT: tiêu đề riêng của báo cáo)
   - `angle_summary` (TEXT: tóm tắt 1-2 câu góc tiếp cận & luận điểm chính để đưa vào danh sách loại trừ cho người sau)
   - `headings_json` (JSONB/TEXT: danh sách tiêu đề các mục đã dùng)
   - `content_md` (TEXT: nội dung báo cáo hoàn chỉnh sau khi qua lớp Humanizer)
   - `similarity_score` (REAL: điểm tương đồng cao nhất so với các báo cáo trước đó, lưu để kiểm chứng)
   - `created_at` (TIMESTAMP)

### Cơ chế đảm bảo không trùng ý tưởng và ngôn từ

Hệ thống áp dụng 3 lớp kiểm soát nối tiếp nhau:

1. **Lớp 1 — Khác biệt từ đầu vào (Trait-to-Style Mapping)**: 4 trục tính cách + câu trả lời cụ thể tạo ra bộ thông số riêng về góc tiếp cận, bố cục mục lục, kiểu ví dụ minh họa và nhịp điệu câu chữ.
2. **Lớp 2 — Bộ nhớ loại trừ (Exclusion Registry trong Prompt 2)**: Trước khi sinh báo cáo mới, server truy vấn tối đa 30 bản ghi `title`, `angle_summary`, `headings_json` gần nhất từ bảng `reports` và nạp vào vùng `<forbidden_overlap>` ở 30% đầu prompt. Model bắt buộc chọn góc tiếp cận, ví dụ và cấu trúc mục khác hẳn danh sách này.
3. **Lớp 3 — Hậu kiểm Humanizer + Cổng đo tương đồng (Similarity Gate)**:
   - Chạy bộ kiểm tra mẫu câu AI (`humanizer.ts`): phát hiện cụm từ sáo rỗng, cấu trúc "không chỉ... mà còn...", in đậm thừa, dấu `—` dày đặc.
   - Tính hệ số tương đồng shingle (5-gram Jaccard) giữa báo cáo mới và toàn bộ báo cáo đã lưu. Nếu độ trùng câu chữ vượt ngưỡng `0.20` hoặc trùng quá 30% tiêu đề mục, hệ thống tự động gọi biên tập lại tối đa 1 vòng với danh sách cụm từ cần thay thế.

---

## 4. Luồng hoạt động của người dùng (User Flow)

1. **Trang chủ (`/`)**:
   - Giới thiệu ngắn mục đích bài khảo sát và xem được danh sách công khai các báo cáo mẫu/đã hoàn thành (hiển thị Họ tên, nhóm tính cách, tiêu đề báo cáo, nút xem chi tiết).
   - Form bắt buộc nhập **Họ và tên** (và tùy chọn MSSV/Email/Chủ đề muốn làm báo cáo). Nút "Bắt đầu khảo sát" chỉ mở khi họ tên hợp lệ.
2. **Trang trắc nghiệm (`/quiz`)**:
   - Tạo bản ghi `respondents` ngay khi bắt đầu (hoặc gửi kèm khi submit để tránh rác DB).
   - Hiển thị 10 câu hỏi rõ ràng kèm thanh tiến độ, hỗ trợ quay lại sửa đáp án trước khi nộp.
3. **Xử lý sau khi nộp (`POST /api/submissions`)**:
   - Validate dữ liệu đầu vào -> Lưu `respondents` và `quiz_submissions` (đáp án thô + điểm 4 trục).
   - Gọi Prompt 1 để sinh phần **Phân tích mong muốn làm báo cáo** -> Cập nhật vào `quiz_submissions.report_preference_json`.
   - Gọi Prompt 2 (kèm Exclusion Registry) + lớp Humanizer + Similarity Gate -> Lưu vào bảng `reports`.
4. **Trang kết quả công khai (`/report/[id]`)**:
   - Phần 1: Thông tin người thực hiện & Hồ sơ tính cách (biểu đồ 4 trục rõ ràng).
   - Phần 2: **Phân tích người dùng muốn làm báo cáo như thế nào** (hiển thị minh bạch ngay từ câu trả lời trắc nghiệm: cấu trúc ưa thích, giọng văn, kiểu dẫn chứng, cách trình bày).
   - Phần 3: **Báo cáo cá thể độc lập** (đọc trực tiếp, có nút sao chép liên kết chia sẻ public, nút tải file `.md` hoặc in PDF trực tiếp từ trình duyệt).

---

## 5. Lộ trình triển khai theo từng giai đoạn

### Giai đoạn 1: Khởi tạo dự án & Cấu trúc lõi (`/ponytail`, `/antigravity-skills`)
- Khởi tạo Next.js (App Router, TypeScript, Tailwind CSS) tại thư mục dự án.
- Thiết lập kết nối DB và migration tạo 3 bảng `respondents`, `quiz_submissions`, `reports`.
- Định nghĩa bộ 10 câu hỏi trắc nghiệm và thuật toán chấm điểm 4 trục trong `src/lib/quiz.ts`.
- Viết unit test kiểm chứng hàm chấm điểm 4 trục với các trường hợp biên.

### Giai đoạn 2: Động cơ Prompt, Khử văn phong AI & Chống trùng lặp (`/prompt-master`, `/humanizer`)
- Xây dựng `src/lib/prompts.ts` với Prompt 1 (phân tích nhu cầu báo cáo) và Prompt 2 (sinh báo cáo độc lập có Exclusion Registry).
- Xây dựng `src/lib/humanizer.ts`:
  - Bộ dò dấu hiệu văn phong AI (tiếng Việt) theo đúng danh mục của skill `/humanizer`.
  - Hàm tính độ tương đồng 5-gram Jaccard so với các báo cáo đã lưu trong DB.
  - Luồng tự động biên tập lại (tối đa 1 lần) nếu không đạt ngưỡng sạch hoặc vượt ngưỡng trùng lặp.
- Viết unit test cho bộ đo tương đồng và bộ dò dấu hiệu AI.

### Giai đoạn 3: Xây dựng API & Giao diện Public (`/antigravity-skills`, `/claude-skills`)
- Xây dựng các API Route:
  - `POST /api/submissions`: nhận họ tên + 10 câu trả lời, lưu DB, phân tích nhu cầu báo cáo, sinh báo cáo độc lập, trả về `reportId`.
  - `GET /api/reports`: trả về danh sách báo cáo công khai (phân trang đơn giản).
  - `GET /api/reports/[id]`: trả về chi tiết hồ sơ tính cách, câu trả lời đã lưu, phân tích nhu cầu và nội dung báo cáo.
- Xây dựng giao diện:
  - `/` (Landing + form nhập Họ tên bắt buộc + danh sách báo cáo công khai).
  - `/quiz` (Bài trắc nghiệm 10 câu có thanh tiến độ, trạng thái đang phân tích/viết báo cáo rõ ràng).
  - `/report/[id]` (Trang kết quả công khai, hiển thị đầy đủ 3 phần + nút chia sẻ link + in/tải).
- Kiểm tra hiển thị responsive trên màn hình 375px và 1440px, kiểm tra điều hướng bàn phím và độ tương phản.

### Giai đoạn 4: Review code & Kiểm thử tổng thể (`/open-code-review`, `/ponytail`)
- Tạo file `.opencodereview/rule.json` với quy tắc kiểm tra bảo mật API, validation Zod, xử lý lỗi LLM và không rò rỉ biến môi trường.
- Chạy `open-code-review` trên toàn bộ thay đổi; xử lý triệt để các phát hiện mức `critical`, `high`, `medium`.
- Chạy thử nghiệm thực tế với ít nhất 3 hồ sơ người dùng khác nhau (họ tên khác nhau, câu trả lời khác nhau) để xác minh:
  - Dữ liệu họ tên và đáp án lưu đầy đủ trong DB.
  - Phần phân tích mong muốn làm báo cáo phản ánh đúng đáp án đã chọn.
  - 3 báo cáo sinh ra có tiêu đề, cấu trúc, ý tưởng và giọng văn khác biệt rõ rệt, điểm tương đồng ngôn từ dưới ngưỡng `0.20`, không dính lỗi văn phong AI.

### Giai đoạn 5: Triển khai Public
- Cấu hình biến môi trường (`GEMINI_API_KEY`, `DATABASE_URL`, `ADMIN_KEY`) trên nền tảng deploy (Vercel + Turso/Supabase).
- Kiểm tra đường dẫn public hoạt động ổn định từ trình duyệt ẩn danh.

---

## 6. Cấu trúc thư mục dự kiến

```text
app/
  layout.tsx
  page.tsx                  # Trang chủ: nhập Họ tên + danh sách báo cáo public
  quiz/page.tsx             # Bài trắc nghiệm 10 câu
  report/[id]/page.tsx      # Trang báo cáo cá nhân hóa công khai
  api/
    submissions/route.ts    # Lưu khảo sát, phân tích nhu cầu, sinh báo cáo
    reports/route.ts        # Danh sách báo cáo public
    reports/[id]/route.ts   # Chi tiết 1 báo cáo
lib/
  db.ts                     # Kết nối DB & truy vấn 3 bảng
  quiz.ts                   # Bộ 10 câu hỏi & hàm chấm điểm 4 trục
  prompts.ts                # Prompt 1 & Prompt 2 (thiết kế theo prompt-master)
  humanizer.ts              # Kiểm tra dấu hiệu AI & chống trùng lặp ngôn từ
  gemini.ts                 # Client gọi Gemini API ở phía server
.opencodereview/
  rule.json                 # Quy tắc review tự động cho open-code-review
tests/
  quiz.test.ts              # Kiểm tra logic chấm điểm
  humanizer.test.ts         # Kiểm tra bộ lọc AI & độ tương đồng
```

---

## 7. Quyết định kỹ thuật đã chốt

1. **Chủ đề báo cáo**: Bám sát trực tiếp đề tiểu luận môn Kỹ Thuật Số (`71ELEC30083`, Trường Đại học Văn Lang) gồm 6 nội dung trong `Bài Tập/Kỹ thuật Số_71ELEC30083_01_TIEUL_đề 1.pdf` và thể thức trình bày từ `Bài Tập/MẪU BÁO CÁO BÀI TẬP.docx` (Font Times New Roman 13pt, Bìa, Lời mở đầu, Mục lục, 6 phần nội dung, Kết luận, Tài liệu tham khảo).
2. **Cơ sở dữ liệu tối ưu & dễ triển khai nhất**: Dùng `@libsql/client` với SQLite cục bộ (`file:data/app.db`) để chạy ngay không cần cài thêm dịch vụ, và chuyển thẳng lên Turso (`libsql://...`) khi deploy public trên Vercel chỉ bằng cách đổi biến môi trường `DATABASE_URL`.
3. **Chế độ AI kép (Dual Mode)**:
   - Nếu cấu hình `GEMINI_API_KEY` trong `.env.local` (hoặc biến môi trường server), hệ thống dùng Gemini API kết hợp 2 prompt chuẩn `/prompt-master` + Exclusion Registry + lớp `/humanizer`.
   - Nếu chưa có API key, hệ thống tự động chạy động cơ sinh báo cáo cá thể hóa nội bộ (Zero-Key Engine) vẫn bám đủ 6 câu đề bài Kỹ Thuật Số, biến thiên cấu trúc/góc nhìn/ví dụ/ngôn từ theo 4 trục tính cách và đối chiếu Exclusion Registry để không trùng lặp giữa các sinh viên.
