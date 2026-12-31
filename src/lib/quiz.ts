export type AxisKey = "analytical" | "structured" | "concise" | "practical";

export interface QuizOption {
  id: "A" | "B" | "C" | "D";
  label: string;
  weights: Partial<Record<AxisKey, number>>;
  reportSignal: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  context: string;
  options: QuizOption[];
}

export interface QuizAnswer {
  questionId: string;
  optionId: "A" | "B" | "C" | "D";
}

export interface TraitScores {
  analytical: number; // >= 50: Thực chứng dữ liệu (D), < 50: Trực giác tổng quan (I)
  structured: number; // >= 50: Hệ thống tuần tự (S), < 50: Linh hoạt ứng biến (F)
  concise: number;    // >= 50: Ngắn gọn đi thẳng kết luận (C), < 50: Diễn giải theo mạch (N)
  practical: number;  // >= 50: Ứng dụng thực hành (P), < 50: Nền tảng lý thuyết (T)
}

export interface ReportPreference {
  structureStyle: string;
  toneStyle: string;
  evidenceStyle: string;
  depthLevel: string;
  focusPriority: string;
  summary: string;
  signals: string[];
}

export interface PersonalityProfile {
  scores: TraitScores;
  code: string;
  archetype: string;
  summary: string;
  reportPreference: ReportPreference;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    prompt: "Khi nhận một đề bài kỹ thuật mới có 6 yêu cầu như môn Kỹ thuật Số, phản xạ đầu tiên của bạn là gì?",
    context: "Đo cách tiếp cận bài toán",
    options: [
      {
        id: "A",
        label: "Liệt kê bảng dữ kiện đầu vào, đầu ra và thang điểm rubric trước khi làm.",
        weights: { analytical: 100, structured: 90 },
        reportSignal: "Ưu tiên mở đầu bằng bảng đối chiếu yêu cầu và tiêu chí chấm điểm.",
      },
      {
        id: "B",
        label: "Đọc lướt toàn đề để hình dung bức tranh chung rồi chọn câu thú vị nhất làm trước.",
        weights: { analytical: 20, structured: 15 },
        reportSignal: "Muốn trình bày theo mạch liên kết chủ đề thay vì liệt kê khô khan.",
      },
      {
        id: "C",
        label: "Mở ngay phần mềm mô phỏng Proteus hoặc trình soạn thảo VHDL để thử nghiệm.",
        weights: { practical: 100, structured: 30 },
        reportSignal: "Thích báo cáo đi thẳng vào thiết kế mạch, mã VHDL và kết quả chạy thử.",
      },
      {
        id: "D",
        label: "Tra lại giáo trình định nghĩa cơ bản để chắc chắn không hiểu sai khái niệm.",
        weights: { practical: 10, analytical: 75 },
        reportSignal: "Cần phần cơ sở lý thuyết vững chắc trước khi đi vào mạch cụ thể.",
      },
    ],
  },
  {
    id: "q2",
    prompt: "Bạn thích đọc một báo cáo kỹ thuật được viết theo kiểu nào nhất?",
    context: "Đo mật độ thông tin và giọng văn",
    options: [
      {
        id: "A",
        label: "Chốt kết quả và phương trình rút gọn ngay đầu mỗi mục, giải thích ngắn gọn phía sau.",
        weights: { concise: 100, analytical: 80 },
        reportSignal: "Ưa chuộng cấu trúc kết luận trước, câu ngắn, ít dẫn dắt vòng vo.",
      },
      {
        id: "B",
        label: "Dẫn dắt từ bài toán thực tế, phân tích từng bước rồi mới rút ra mạch cuối cùng.",
        weights: { concise: 15, practical: 80 },
        reportSignal: "Muốn báo cáo có mạch kể rõ ràng từ vấn đề thực tế đến lời giải.",
      },
      {
        id: "C",
        label: "Trình bày theo khung chuẩn mục 1, 1.1, 1.2 có bảng tổng hợp ở cuối từng phần.",
        weights: { structured: 100, concise: 65 },
        reportSignal: "Đề cao bố cục phân cấp chặt chẽ và bảng tổng kết cuối mục.",
      },
      {
        id: "D",
        label: "Phân tích sâu nguyên nhân vì sao chọn IC hay kiến trúc này thay vì phương án khác.",
        weights: { concise: 25, analytical: 90, practical: 20 },
        reportSignal: "Muốn có lập luận so sánh phương án thay vì chỉ nêu đáp án cuối.",
      },
    ],
  },
  {
    id: "q3",
    prompt: "Khi thiết kế một mạch đếm (như Mod 15 hoặc 0000 đến 9999), bạn tin vào bước kiểm chứng nào nhất?",
    context: "Đo xu hướng lý thuyết hay thực hành",
    options: [
      {
        id: "A",
        label: "Lập đủ bảng trạng thái hiện tại, trạng thái kế tiếp và bìa Karnaugh không sót dòng nào.",
        weights: { analytical: 100, practical: 20, structured: 85 },
        reportSignal: "Đòi hỏi bảng sự thật và rút gọn bìa Karnaugh đầy đủ, chặt chẽ.",
      },
      {
        id: "B",
        label: "Lắp mạch trên Proteus, nối xung Clock và nhìn LED 7 đoạn nhảy đúng từ đầu đến cuối.",
        weights: { practical: 100, analytical: 40 },
        reportSignal: "Tập trung mô tả chi tiết linh kiện, chân nối và kịch bản kiểm thử Proteus.",
      },
      {
        id: "C",
        label: "Chia mạch lớn thành các khối con (tạo xung, đếm đơn vị, nhớ sang hàng chục) để kiểm soát.",
        weights: { structured: 95, practical: 75 },
        reportSignal: "Thích phân rã thiết kế thành từng khối chức năng rõ ràng.",
      },
      {
        id: "D",
        label: "So sánh thử hai phương án IC khác nhau xem phương án nào ít dây và dễ sửa lỗi hơn.",
        weights: { structured: 30, practical: 85, analytical: 70 },
        reportSignal: "Đánh giá cao phần biện luận chọn linh kiện tối ưu cho mạch.",
      },
    ],
  },
  {
    id: "q4",
    prompt: "Khi làm bài tập lớn dài 15–20 trang, thói quen làm việc của bạn gần với mô tả nào?",
    context: "Đo cách tổ chức tiến độ",
    options: [
      {
        id: "A",
        label: "Lập dàn ý chi tiết từng mục ngay từ ngày đầu rồi điền nội dung lần lượt.",
        weights: { structured: 100, concise: 70 },
        reportSignal: "Cần dàn bài cân đối, phân bổ dung lượng đều giữa 6 câu hỏi.",
      },
      {
        id: "B",
        label: "Ghi nhanh các ý chính và sơ đồ nháp trước, sau đó mới gom lại thành văn bản hoàn chỉnh.",
        weights: { structured: 20, analytical: 35 },
        reportSignal: "Phù hợp với văn phong tự nhiên, nhấn mạnh mạch tư duy thiết kế.",
      },
      {
        id: "C",
        label: "Làm xong toàn bộ phần tính toán, code VHDL và mạch trước, viết chữ giải thích sau cùng.",
        weights: { practical: 95, concise: 85 },
        reportSignal: "Ưu tiên độ chính xác của code, công thức và mạch hơn văn hoa dài dòng.",
      },
      {
        id: "D",
        label: "Đọc kỹ tài liệu tham khảo tiếng Anh/Việt để đối chiếu thuật ngữ trước khi viết từng mục.",
        weights: { analytical: 85, practical: 15, structured: 75 },
        reportSignal: "Coi trọng thuật ngữ chuẩn học thuật và trích dẫn tài liệu rõ ràng.",
      },
    ],
  },
  {
    id: "q5",
    prompt: "Nếu phải giải thích kiến trúc máy tính cho một bạn học cùng lớp, bạn sẽ bắt đầu từ đâu?",
    context: "Đo tư duy diễn giải",
    options: [
      {
        id: "A",
        label: "Vẽ sơ đồ 4 khối CPU, Bộ nhớ, I/O và Hệ thống Bus, sau đó giải thích ngắn từng khối.",
        weights: { concise: 90, structured: 90 },
        reportSignal: "Trình bày trực quan theo sơ đồ khối và bảng vai trò từng thành phần.",
      },
      {
        id: "B",
        label: "Lấy ví dụ một phép cộng cụ thể chạy từ lúc nạp lệnh đến lúc ghi kết quả vào thanh ghi.",
        weights: { practical: 90, concise: 25 },
        reportSignal: "Thích dùng ví dụ chu trình thực thi cụ thể để minh họa lý thuyết.",
      },
      {
        id: "C",
        label: "So sánh kiến trúc Von Neumann và Harvard để thấy rõ điểm nghẽn bộ nhớ.",
        weights: { analytical: 95, practical: 25 },
        reportSignal: "Ưa chuộng bảng so sánh đối chiếu và phân tích ưu nhược điểm.",
      },
      {
        id: "D",
        label: "Liên hệ trực tiếp với máy tính hoặc vi điều khiển đang dùng hàng ngày.",
        weights: { practical: 85, analytical: 20, structured: 25 },
        reportSignal: "Muốn gắn kiến thức lý thuyết với thiết bị thực tế gần gũi.",
      },
    ],
  },
  {
    id: "q6",
    prompt: "Với phần viết mã VHDL cho các cổng AND, OR, NAND, NOR 3 ngõ vào, bạn muốn trình bày ra sao?",
    context: "Đo mức độ chi tiết kỹ thuật",
    options: [
      {
        id: "A",
        label: "Viết gọn, chuẩn cú pháp IEEE 1164, tách rõ phần entity và architecture kèm chú thích ngắn.",
        weights: { concise: 95, structured: 85 },
        reportSignal: "Mã VHDL phải sạch, chuẩn thư viện IEEE và có giải thích từng khối ngắn gọn.",
      },
      {
        id: "B",
        label: "Giải thích kỹ từng dòng khai báo library, port, signal và cách mô phỏng kiểm tra dạng sóng.",
        weights: { concise: 15, structured: 80, practical: 75 },
        reportSignal: "Cần diễn giải từng dòng mã và hướng dẫn kiểm chứng dạng sóng.",
      },
      {
        id: "C",
        label: "So sánh cách viết Dataflow với Behavioral để thấy rõ cách VHDL mô tả phần cứng song song.",
        weights: { analytical: 95, practical: 20 },
        reportSignal: "Muốn làm nổi bật bản chất xử lý song song của VHDL so với ngôn ngữ tuần tự.",
      },
      {
        id: "D",
        label: "Nêu rõ ứng dụng khi tổng hợp lên FPGA/CPLD và lỗi cú pháp sinh viên hay gặp.",
        weights: { practical: 95, analytical: 35 },
        reportSignal: "Ưa phần lưu ý thực tế khi nạp mạch và các lỗi phổ biến cần tránh.",
      },
    ],
  },
  {
    id: "q7",
    prompt: "Khi gặp một mạch tổ hợp phức tạp (4 ngõ vào, 2 ngõ ra), bạn xử lý thế nào để không nhầm lẫn?",
    context: "Đo chiến lược kiểm soát sai sót",
    options: [
      {
        id: "A",
        label: "Liệt kê đủ 16 hàng bảng sự thật theo thứ tự nhị phân 0000 đến 1111 rồi khoanh nhóm bìa K.",
        weights: { structured: 100, analytical: 95 },
        reportSignal: "Bắt buộc trình bày đầy đủ 16 trạng thái và bước rút gọn từng biến.",
      },
      {
        id: "B",
        label: "Chuyển điều kiện đề bài thành quy tắc đếm số bit 1 trước, rồi mới suy ra hàm logic.",
        weights: { analytical: 85, concise: 85 },
        reportSignal: "Thích cách tư duy quy đổi điều kiện bài toán thành quy luật gọn trước khi lập bảng.",
      },
      {
        id: "C",
        label: "Kiểm tra chéo từng trường hợp biên (0 bit 1, 2 bit 1, 3 bit 1, 4 bit 1) trên mạch mô phỏng.",
        weights: { practical: 95, analytical: 75 },
        reportSignal: "Cần bảng kịch bản kiểm thử các trường hợp biên để chứng minh mạch đúng.",
      },
      {
        id: "D",
        label: "Vẽ sơ đồ cổng logic tối giản trước trên giấy nháp để nhìn đường tín hiệu cho trực quan.",
        weights: { structured: 30, practical: 70, concise: 40 },
        reportSignal: "Ưu tiên mô tả trực quan luồng tín hiệu từ ngõ vào qua từng tầng cổng.",
      },
    ],
  },
  {
    id: "q8",
    prompt: "Trong một nhóm làm đồ án, bạn thường tự nhiên đảm nhận phần việc nào?",
    context: "Đo vai trò và giọng điệu cá nhân",
    options: [
      {
        id: "A",
        label: "Người rà soát logic, kiểm tra số liệu và bắt lỗi sai trong tính toán của cả nhóm.",
        weights: { analytical: 100, concise: 75 },
        reportSignal: "Giọng văn báo cáo nên sắc bén, tập trung vào tính chặt chẽ và kiểm chứng.",
      },
      {
        id: "B",
        label: "Người dựng mạch mô phỏng, chạy thử thực tế và sửa lỗi khi mạch không chạy.",
        weights: { practical: 100, structured: 40 },
        reportSignal: "Giọng văn thực chiến, mô tả rõ thao tác cài đặt và xử lý lỗi mô phỏng.",
      },
      {
        id: "C",
        label: "Người tổng hợp dàn ý, căn chỉnh bố cục và đảm bảo bài khớp thể thức quy định.",
        weights: { structured: 100, concise: 60 },
        reportSignal: "Cần tuân thủ nghiêm ngặt mẫu báo cáo, mục lục và cấu trúc tiêu đề.",
      },
      {
        id: "D",
        label: "Người viết lời mở đầu, kết luận và liên kết các phần rời rạc thành một câu chuyện mạch lạc.",
        weights: { concise: 15, analytical: 25, structured: 35 },
        reportSignal: "Đề cao sự liền mạch giữa lời mở đầu, thân bài và kết luận tổng hợp.",
      },
    ],
  },
  {
    id: "q9",
    prompt: "Khi đánh giá chất lượng một bài tiểu luận kỹ thuật, yếu tố nào khiến bạn chấm điểm cao nhất?",
    context: "Đo ưu tiên chất lượng đầu ra",
    options: [
      {
        id: "A",
        label: "Đủ 100% ý đề bài yêu cầu, không bỏ sót yêu cầu phụ nào trong rubric.",
        weights: { structured: 95, analytical: 75 },
        reportSignal: "Phải bám sát checklist đủ 6 câu và 4 tiêu chí rubric (40% đủ nội dung).",
      },
      {
        id: "B",
        label: "Lập luận gãy gọn, mỗi câu đều mang thông tin kỹ thuật, không viết câu sáo rỗng.",
        weights: { concise: 100, analytical: 85 },
        reportSignal: "Loại bỏ hoàn toàn câu dẫn thừa; mọi đoạn văn đều phải có dữ kiện kỹ thuật.",
      },
      {
        id: "C",
        label: "Có ví dụ ứng dụng thực tế rõ ràng cho từng mạch tổ hợp và mạch tuần tự.",
        weights: { practical: 95, concise: 35 },
        reportSignal: "Mỗi mục lý thuyết cần gắn thêm ví dụ ứng dụng đời thực cụ thể.",
      },
      {
        id: "D",
        label: "Giải thích dễ hiểu đến mức người mới học Kỹ thuật Số đọc vẫn theo kịp mạch logic.",
        weights: { concise: 10, structured: 60, practical: 65 },
        reportSignal: "Diễn giải thân thiện, giải thích rõ ký hiệu và thuật ngữ khi lần đầu xuất hiện.",
      },
    ],
  },
  {
    id: "q10",
    prompt: "Ở phần Kết luận của báo cáo, bạn muốn chốt lại theo hướng nào?",
    context: "Đo cách tổng kết vấn đề",
    options: [
      {
        id: "A",
        label: "Bảng tóm tắt ngắn gọn kết quả đạt được của 6 câu hỏi và mức độ đáp ứng CLO.",
        weights: { concise: 95, structured: 95, analytical: 80 },
        reportSignal: "Kết luận dạng tổng hợp đối chiếu trực tiếp với CLO1–CLO5.",
      },
      {
        id: "B",
        label: "Nêu các kinh nghiệm thực tế rút ra khi thiết kế và mô phỏng mạch số trên Proteus.",
        weights: { practical: 100, concise: 45 },
        reportSignal: "Kết luận nhấn mạnh kinh nghiệm thiết kế, gỡ lỗi mô phỏng và hướng mở rộng phần cứng.",
      },
      {
        id: "C",
        label: "Nhìn lại mối liên hệ xuyên suốt từ cổng logic cơ bản đến cấu trúc máy tính hoàn chỉnh.",
        weights: { analytical: 30, practical: 20, concise: 25 },
        reportSignal: "Kết luận tổng hợp theo mạch phát triển từ mức cổng đến mức hệ thống máy tính.",
      },
      {
        id: "D",
        label: "Chỉ rõ các giới hạn của thiết kế hiện tại (tần số, trễ lan truyền) và hướng cải tiến.",
        weights: { analytical: 95, practical: 75 },
        reportSignal: "Kết luận phản biện kỹ thuật, chỉ ra hạn chế mạch và đề xuất nâng cấp.",
      },
    ],
  },
];

const ARCHETYPE_MAP: Record<string, { name: string; summary: string }> = {
  DSCP: {
    name: "Kỹ sư Thực chứng Tối giản",
    summary:
      "Bạn làm việc dựa trên dữ kiện rõ ràng, thích cấu trúc gọn gàng và ưu tiên kết quả kiểm chứng được trên mạch thực tế hơn là diễn giải dài dòng.",
  },
  DSCT: {
    name: "Nhà Phân tích Hệ thống Chặt chẽ",
    summary:
      "Bạn đặt độ chính xác toán học và bố cục khoa học lên hàng đầu, thích chốt công thức ngắn gọn và chứng minh rõ ràng từng bước.",
  },
  DSNP: {
    name: "Người Thiết kế Mạch Quy trình",
    summary:
      "Bạn kết hợp giữa kỷ luật trình bày và khả năng diễn giải từng bước thực hành, giúp người đọc dễ theo dõi từ bảng sự thật đến mạch mô phỏng.",
  },
  DSNT: {
    name: "Học giả Kỹ thuật Chuyên sâu",
    summary:
      "Bạn thích đào sâu bản chất nguyên lý, giữ bố cục chặt chẽ và giải thích thấu đáo mối liên hệ giữa lý thuyết số và phương án thiết kế.",
  },
  DFCP: {
    name: "Người Giải quyết Vấn đề Thực chiến",
    summary:
      "Bạn linh hoạt khi tiếp cận bài toán, ưu tiên đi thẳng vào giải pháp chạy được trên mạch và loại bỏ các bước rườm rà không cần thiết.",
  },
  DFCT: {
    name: "Nhà Phản biện Logic Linh hoạt",
    summary:
      "Bạn tập trung vào tính đúng đắn của lập luận và thích so sánh nhiều hướng thiết kế ngắn gọn trước khi chốt phương án cuối.",
  },
  DFNP: {
    name: "Kỹ sư Khám phá Ứng dụng",
    summary:
      "Bạn thích phân tích bài toán qua lăng kính ứng dụng đời thực, linh hoạt kết nối số liệu kiểm chứng với kịch bản vận hành mạch.",
  },
  DFNT: {
    name: "Nhà Nghiên cứu Tư duy Mở",
    summary:
      "Bạn kết hợp tư duy phân tích sắc bén với lối diễn đạt linh hoạt, luôn muốn giải thích nguyên nhân gốc rễ đằng sau mỗi quy luật số.",
  },
  ISCP: {
    name: "Kiến trúc sư Hệ thống Gọn nhẹ",
    summary:
      "Bạn nắm bắt nhanh bức tranh tổng thể, sắp xếp ý theo khung rõ ràng và thích chuyển ngay ý tưởng thành sơ đồ mạch cụ thể.",
  },
  ISCT: {
    name: "Người Tổng hợp Khái niệm",
    summary:
      "Bạn giỏi hệ thống hóa các khái niệm rộng thành khung sườn ngăn nắp, súc tích và dễ tra cứu.",
  },
  ISNP: {
    name: "Người Dẫn dắt Thực hành Mạch lạc",
    summary:
      "Bạn nhìn vấn đề theo mạch liên kết từ tổng quan đến chi tiết, diễn đạt tự nhiên và luôn gắn lý thuyết với tình huống mô phỏng cụ thể.",
  },
  ISNT: {
    name: "Người Kể chuyện Học thuật Có khung",
    summary:
      "Bạn xây dựng văn bản theo trình tự rõ ràng nhưng vẫn giữ nhịp dẫn dắt mềm mại, giúp kiến thức khô khan trở nên dễ tiếp nhận.",
  },
  IFCP: {
    name: "Người Thử nghiệm Nhanh Nhạy",
    summary:
      "Bạn thiên về trực giác kỹ thuật, thích thử nghiệm trực tiếp trên mô phỏng và trình bày kết quả thẳng thắn, cô đọng.",
  },
  IFCT: {
    name: "Tư duy Chiến lược Tối giản",
    summary:
      "Bạn nhìn vấn đề từ góc độ hệ thống lớn, lược bỏ chi tiết thừa để tập trung vào những nguyên lý cốt lõi nhất.",
  },
  IFNP: {
    name: "Người Sáng tạo Giải pháp Thực tế",
    summary:
      "Bạn thích liên hệ kiến thức Kỹ thuật Số với sản phẩm thực tế, diễn đạt linh hoạt và giàu ví dụ minh họa gần gũi.",
  },
  IFNT: {
    name: "Nhà Tư duy Liên kết Tổng quan",
    summary:
      "Bạn nhìn nhận 6 nội dung của môn học như một dòng chảy thống nhất từ cổng logic cơ bản đến kiến trúc máy tính hiện đại.",
  },
};

export function scoreQuiz(answers: QuizAnswer[]): PersonalityProfile {
  const sums: Record<AxisKey, number> = {
    analytical: 0,
    structured: 0,
    concise: 0,
    practical: 0,
  };
  const counts: Record<AxisKey, number> = {
    analytical: 0,
    structured: 0,
    concise: 0,
    practical: 0,
  };
  const signals: string[] = [];

  const answerMap = new Map(answers.map((a) => [a.questionId, a.optionId]));

  for (const q of QUIZ_QUESTIONS) {
    const selectedId = answerMap.get(q.id);
    const option = q.options.find((o) => o.id === selectedId);
    if (!option) continue;

    signals.push(option.reportSignal);
    for (const axis of Object.keys(option.weights) as AxisKey[]) {
      const value = option.weights[axis];
      if (typeof value === "number") {
        sums[axis] += value;
        counts[axis] += 1;
      }
    }
  }

  const scores: TraitScores = {
    analytical: counts.analytical > 0 ? Math.round(sums.analytical / counts.analytical) : 50,
    structured: counts.structured > 0 ? Math.round(sums.structured / counts.structured) : 50,
    concise: counts.concise > 0 ? Math.round(sums.concise / counts.concise) : 50,
    practical: counts.practical > 0 ? Math.round(sums.practical / counts.practical) : 50,
  };

  const code = [
    scores.analytical >= 50 ? "D" : "I",
    scores.structured >= 50 ? "S" : "F",
    scores.concise >= 50 ? "C" : "N",
    scores.practical >= 50 ? "P" : "T",
  ].join("");

  const archetypeMeta = ARCHETYPE_MAP[code] ?? ARCHETYPE_MAP.DSCP;

  const structureStyle =
    scores.structured >= 50
      ? "Phân cấp mục lục rõ ràng theo từng yêu cầu 1 đến 6, có bảng đối chiếu tiêu chí ở đầu hoặc cuối mục."
      : "Tổ chức theo dòng chảy tư duy thiết kế (từ khối cơ bản đến hệ thống hoàn chỉnh), linh hoạt lồng ghép nhận xét cá nhân.";

  const toneStyle =
    scores.concise >= 50
      ? "Văn phong kỹ thuật cô đọng, nêu kết luận và phương trình trước rồi mới giải thích ngắn các bước."
      : "Văn phong diễn giải mạch lạc, dẫn dắt từ nguyên nhân đến kết quả để người đọc nắm rõ logic thiết kế.";

  const evidenceStyle =
    scores.practical >= 50
      ? "Ưu tiên sơ đồ chân IC, hướng dẫn mô phỏng Proteus, kịch bản kiểm thử trường hợp biên và ứng dụng thực tế."
      : "Ưu tiên chứng minh bằng bảng sự thật đầy đủ, rút gọn bìa Karnaugh, so sánh kiến trúc và chuẩn thuật ngữ học thuật.";

  const depthLevel =
    scores.analytical >= 50
      ? "Đi sâu kiểm chứng từng trạng thái logic, phân tích rõ lý do chọn linh kiện và giới hạn kỹ thuật."
      : "Tập trung làm rõ mối liên hệ giữa các khối mạch, dùng ví dụ trực quan để kết nối lý thuyết với hệ thống số.";

  const focusPriority =
    scores.practical >= 50 && scores.structured >= 50
      ? "Cân bằng giữa thể thức mẫu báo cáo (20%) và tính khả thi khi chạy mô phỏng Proteus (40% nội dung)."
      : scores.analytical >= 50
        ? "Tối đa hóa điểm lập luận logic (20%) và độ đầy đủ của bảng sự thật, phương trình rút gọn (40%)."
        : "Tối đa hóa tính mạch lạc giữa Lời mở đầu, 6 phần nội dung và Kết luận tổng hợp (20% bố cục + 20% kết luận).";

  const summary = `Từ 10 câu trả lời (mã ${code} - ${archetypeMeta.name}), bạn muốn một bản báo cáo Kỹ thuật Số có ${
    scores.concise >= 50 ? "lối viết gãy gọn, chốt kết quả sớm" : "mạch diễn giải tự nhiên, dễ theo dõi"
  }, ${
    scores.practical >= 50
      ? "trọng tâm vào thiết kế mạch và mô phỏng Proteus thực tế"
      : "trọng tâm vào nền tảng lý thuyết, bảng sự thật và chứng minh logic chặt chẽ"
  }, và được bố trí theo kiểu ${
    scores.structured >= 50 ? "khung chuẩn phân cấp từng mục rõ ràng" : "liên kết linh hoạt giữa các khối kiến thức"
  }.`;

  return {
    scores,
    code,
    archetype: archetypeMeta.name,
    summary: archetypeMeta.summary,
    reportPreference: {
      structureStyle,
      toneStyle,
      evidenceStyle,
      depthLevel,
      focusPriority,
      summary,
      signals: signals.slice(0, 5),
    },
  };
}
