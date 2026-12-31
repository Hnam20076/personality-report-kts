import type { PersonalityProfile, QuizAnswer } from "./quiz";
import { QUIZ_QUESTIONS } from "./quiz";

export interface PromptExclusionItem {
  title: string;
  angleSummary: string;
  headings: string[];
}

export const ASSIGNMENT_TOPIC =
  "Tiểu luận môn Kỹ Thuật Số (71ELEC30083) — Trường Đại học Văn Lang";

/**
 * Prompt 1 (thiết kế theo /prompt-master):
 * - Ràng buộc quan trọng đặt ở 30% đầu prompt.
 * - Khóa định dạng JSON rõ ràng, không yêu cầu hidden CoT.
 */
export function buildPreferenceAnalysisPrompt(
  fullName: string,
  answers: QuizAnswer[],
  profile: PersonalityProfile,
): string {
  const answerLines = answers
    .map((a, index) => {
      const q = QUIZ_QUESTIONS.find((item) => item.id === a.questionId);
      const opt = q?.options.find((o) => o.id === a.optionId);
      return `${index + 1}. ${q?.prompt ?? a.questionId} => Chọn ${a.optionId}: ${opt?.label ?? ""}`;
    })
    .join("\n");

  return `Bạn là chuyên gia tư vấn học thuật môn Kỹ Thuật Số.
MUST trả về DUY NHẤT một JSON hợp lệ theo schema bên dưới, không thêm lời chào, không bọc markdown fence.
NEVER suy đoán thông tin ngoài câu trả lời đã cung cấp. NEVER dùng câu sáo rỗng AI ("không chỉ... mà còn...", "bức tranh toàn cảnh", "hãy cùng khám phá").

<schema>
{
  "structureStyle": "1 câu cụ thể về cách bố trí mục lục và mạch bài mà người này mong muốn",
  "toneStyle": "1 câu cụ thể về giọng văn và độ dài câu phù hợp",
  "evidenceStyle": "1 câu cụ thể về cách trình bày bảng sự thật, mã VHDL và mô phỏng Proteus",
  "depthLevel": "1 câu cụ thể về độ sâu phân tích",
  "focusPriority": "1 câu cụ thể về trọng tâm đạt điểm theo rubric (20% bố cục, 40% đủ nội dung, 20% lập luận, 20% kết luận)",
  "summary": "2 câu trực diện tổng hợp: từ bài trắc nghiệm này, ${fullName} muốn làm bài báo cáo Kỹ Thuật Số theo phong cách nào"
}
</schema>

<student_profile>
Họ tên: ${fullName}
Mã tính cách: ${profile.code} (${profile.archetype})
Điểm 4 trục (0-100): Thực chứng=${profile.scores.analytical}, Hệ thống=${profile.scores.structured}, Cô đọng=${profile.scores.concise}, Thực hành=${profile.scores.practical}
</student_profile>

<quiz_answers>
${answerLines}
</quiz_answers>`;
}

/**
 * Prompt 2 (thiết kế theo /prompt-master + /humanizer):
 * - Nạp Exclusion Registry vào 30% đầu prompt để chặn trùng ý tưởng và ngôn từ.
 * - Bám sát 6 câu hỏi đề 71ELEC30083 và mẫu báo cáo ĐH Văn Lang.
 */
export function buildUniqueReportPrompt(params: {
  fullName: string;
  identifier?: string;
  profile: PersonalityProfile;
  exclusions: PromptExclusionItem[];
  rewriteReason?: string;
}): string {
  const { fullName, identifier, profile, exclusions, rewriteReason } = params;

  const exclusionBlock =
    exclusions.length === 0
      ? "Chưa có báo cáo trước đó. Hãy khởi tạo góc tiếp cận đầu tiên rõ ràng và tự nhiên."
      : exclusions
          .slice(0, 20)
          .map(
            (item, i) =>
              `${i + 1}. Tiêu đề đã dùng: "${item.title}" | Góc tiếp cận đã dùng: ${item.angleSummary} | Mục đã dùng: ${item.headings.slice(0, 6).join("; ")}`,
          )
          .join("\n");

  const rewriteDirective = rewriteReason
    ? `\n<rewrite_required>\nBản nháp trước chưa đạt yêu cầu: ${rewriteReason}. MUST viết lại hoàn toàn bằng câu chữ mới, ví dụ mới và tiêu đề mục mới.\n</rewrite_required>\n`
    : "";

  return `Bạn là người đồng hành biên soạn tiểu luận kỹ thuật bằng tiếng Việt tự nhiên.
MUST viết một bài báo cáo tiểu luận Kỹ Thuật Số hoàn chỉnh, cá thể hóa riêng cho sinh viên ${fullName}${identifier ? ` (${identifier})` : ""}.
MUST giữ đúng toàn bộ 6 yêu cầu kỹ thuật của đề bài bên dưới, đúng bản chất logic và cú pháp VHDL/Proteus.
NEVER sao chép tiêu đề, mở bài, ví dụ ứng dụng, hoặc khung câu từ danh sách <forbidden_overlap>.
NEVER dùng văn phong AI: cấm "không chỉ... mà còn...", cấm "hãy cùng khám phá", cấm "bức tranh toàn cảnh", cấm dấu gạch ngang dài "—", cấm lời chào chatbot.
MUST xuất đúng 2 phần ngăn cách bởi dòng chứa đúng chuỗi ===CONTENT===:
- Phần 1: JSON metadata gồm {"title": "...", "angleSummary": "1-2 câu tóm tắt góc tiếp cận riêng của bài này"}
- Phần 2: Nội dung báo cáo Markdown đầy đủ.
${rewriteDirective}
<forbidden_overlap>
${exclusionBlock}
</forbidden_overlap>

<student_report_preference>
Mã tính cách: ${profile.code} (${profile.archetype})
Tóm tắt nhu cầu báo cáo: ${profile.reportPreference.summary}
Bố cục mong muốn: ${profile.reportPreference.structureStyle}
Giọng văn mong muốn: ${profile.reportPreference.toneStyle}
Cách dẫn chứng mong muốn: ${profile.reportPreference.evidenceStyle}
</student_report_preference>

<assignment_requirements>
Trường: Trường Đại học Văn Lang — Khoa Kỹ thuật Cơ - Điện và Máy tính
Môn học: Kỹ Thuật Số (71ELEC30083) — Giảng viên: ThS. Lê Nguyễn Hoà Bình — Lớp: 71K30KTCD01
Thể thức mẫu báo cáo: Trang bìa thông tin, Lời mở đầu, Mục lục, 6 nội dung chính, Kết luận, Tài liệu tham khảo (quy chuẩn Times New Roman 13pt khi xuất Word).
6 nội dung bắt buộc:
1. Tìm hiểu ngôn ngữ VHDL và viết mã VHDL cho 4 cổng AND, OR, NAND, NOR 3 ngõ vào (chuẩn IEEE 1164).
2. Trình bày mạch tổ hợp: mạch cộng (Half Adder, Full Adder, Ripple Carry Adder), MUX, DEMUX, DECODER, ENCODER.
3. Trình bày cấu trúc máy tính (CPU, bộ nhớ, vào/ra I/O, hệ thống Bus, so sánh Von Neumann và Harvard).
4. Thiết kế mạch đếm lên Mod 15, xung Clock cạnh lên, PRE và CLR tác động mức cao (bảng sự thật/trạng thái và hướng dẫn mô phỏng).
5. Thiết kế mạch đếm lên 1 đến 10 và mạch đếm 0000 đến 9999 (phân tích chọn IC, nối tầng và mô phỏng trên Proteus).
6. Thiết kế mạch tổ hợp 4 ngõ vào (A, B, C, D) và 2 ngõ ra: Y1 = 1 khi có ít nhất 2 ngõ vào lên 1; Y2 = 1 khi số ngõ vào lên 1 lớn hơn số ngõ vào bằng 0 (lập bảng sự thật 16 trạng thái, rút gọn bìa Karnaugh và mô tả sơ đồ mạch).
</assignment_requirements>`;
}
