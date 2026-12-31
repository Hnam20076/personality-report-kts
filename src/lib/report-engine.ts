import { GoogleGenAI } from "@google/genai";
import type { ExclusionRecord } from "./db";
import { auditAndCleanProse, computeMaxSimilarity, extractHeadings } from "./humanizer";
import {
  ASSIGNMENT_TOPIC,
  buildPreferenceAnalysisPrompt,
  buildUniqueReportPrompt,
} from "./prompts";
import type { PersonalityProfile, QuizAnswer, ReportPreference } from "./quiz";

export interface GeneratedReportResult {
  topic: string;
  title: string;
  angleSummary: string;
  headings: string[];
  contentMd: string;
  similarityScore: number;
  generationMode: "gemini" | "local-engine";
  updatedPreference: ReportPreference;
}

interface PerspectivePack {
  id: string;
  titleTemplate: (name: string) => string;
  angleSummary: string;
  intro: (name: string, profile: PersonalityProfile) => string;
  thanks: (name: string) => string;
  headings: [string, string, string, string, string, string];
  q1Body: () => string;
  q2Body: () => string;
  q3Body: () => string;
  q4Body: () => string;
  q5Body: () => string;
  q6Body: () => string;
  conclusion: (profile: PersonalityProfile) => string;
}

const PERSPECTIVE_PACKS: PerspectivePack[] = [
  {
    id: "signal-verification",
    titleTemplate: (name) =>
      `Tiểu luận Kỹ Thuật Số: Thiết kế và kiểm chứng tín hiệu mạch logic — ${name}`,
    angleSummary:
      "Tiếp cận theo hướng kiểm chứng tín hiệu, trường hợp biên và độ chính xác logic từ mã VHDL đến mô phỏng Proteus.",
    intro: (name, profile) =>
      `Báo cáo này do ${name} biên soạn cho học phần Kỹ Thuật Số (71ELEC30083) theo định hướng ${profile.archetype.toLowerCase()}. Trọng tâm của bài viết là chứng minh tính đúng đắn của từng mạch thông qua bảng trạng thái, biểu thức đại số Boole và các điểm kiểm tra tín hiệu khi chạy mô phỏng. Mỗi nội dung được trình bày ngắn gọn, ưu tiên dữ kiện kỹ thuật và loại bỏ phần mô tả rườm rà.`,
    thanks: (name) =>
      `Em là ${name}, xin gửi lời cảm ơn tới ThS. Lê Nguyễn Hoà Bình đã hướng dẫn học phần Kỹ Thuật Số và xây dựng bộ đề tiểu luận sát với kỹ năng thiết kế mạch thực tế. Trong quá trình hoàn thiện bài làm, em đã đối chiếu lại toàn bộ bảng chân trị và kịch bản mô phỏng để hạn chế sai sót kỹ thuật.`,
    headings: [
      "1. Khảo sát ngôn ngữ VHDL và mô tả 4 cổng logic 3 ngõ vào",
      "2. Phân tích hoạt động các mạch tổ hợp tiêu chuẩn",
      "3. Tổ chức phần cứng và luồng dữ liệu trong máy tính",
      "4. Thiết kế mạch đếm lên Mod 15 tác động cạnh lên",
      "5. Triển khai mạch đếm 1 đến 10 và 0000 đến 9999 trên Proteus",
      "6. Tổng hợp mạch tổ hợp 4 ngõ vào, 2 ngõ ra theo điều kiện bit 1",
    ],
    q1Body: () => `VHDL (VHSIC Hardware Description Language) là ngôn ngữ mô tả phần cứng dùng để đặc tả cấu trúc và hành vi của mạch số trước khi tổng hợp lên FPGA hoặc ASIC. Khác với ngôn ngữ lập trình tuần tự như C, các lệnh gán tín hiệu đồng thời trong VHDL phản ánh trực tiếp các cổng logic hoạt động song song trên bo mạch.

Cấu trúc một thiết kế VHDL gồm hai phần bắt buộc: \`entity\` khai báo giao diện chân vào/ra và \`architecture\` mô tả quan hệ logic bên trong. Dưới đây là mã VHDL chuẩn thư viện \`IEEE.STD_LOGIC_1164\` cho 4 cổng 3 ngõ vào viết theo phong cách luồng dữ liệu (Dataflow):

\`\`\`vhdl
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;

entity logic_gates_3in_verify is
  port (
    in_a, in_b, in_c : in  STD_LOGIC;
    out_and          : out STD_LOGIC;
    out_or           : out STD_LOGIC;
    out_nand         : out STD_LOGIC;
    out_nor          : out STD_LOGIC
  );
end entity logic_gates_3in_verify;

architecture dataflow of logic_gates_3in_verify is
begin
  out_and  <= in_a and in_b and in_c;
  out_or   <= in_a or  in_b or  in_c;
  out_nand <= not (in_a and in_b and in_c);
  out_nor  <= not (in_a or  in_b or  in_c);
end architecture dataflow;
\`\`\`

Khi kiểm tra dạng sóng (testbench), cần quét đủ 8 tổ hợp từ \`000\` đến \`111\`. Cổng AND chỉ lên \`1\` tại tổ hợp \`111\`, còn NOR chỉ lên \`1\` tại \`000\`; NAND và OR là phần bù logic trực tiếp của hai cổng này.`,
    q2Body: () => `Mạch tổ hợp có trạng thái ngõ ra tại thời điểm t chỉ phụ thuộc vào tổ hợp ngõ vào tại đúng thời điểm t, không có phần tử nhớ hồi tiếp.

- **Mạch cộng (Adder)**: Half Adder cộng 2 bit A, B tạo \`Sum = A xor B\` và \`Carry = A.B\`. Full Adder cộng thêm bit nhớ vào \`Cin\`, cho \`Sum = A xor B xor Cin\` và \`Cout = A.B + Cin.(A xor B)\`. Khi ghép nối tiếp n bộ Full Adder, ta thu được bộ cộng Ripple Carry Adder n-bit.
- **Bộ dồn kênh (MUX)**: Chọn 1 trong \`2^n\` đường dữ liệu đưa ra ngõ ra duy nhất dựa trên n chân chọn \`S\`. Ví dụ MUX 4-1 dùng 2 chân chọn \`S1, S0\` để định tuyến 4 kênh đầu vào.
- **Bộ phân kênh (DEMUX)**: Thực hiện chiều ngược lại với MUX, đưa 1 tín hiệu đầu vào đến đúng 1 trong \`2^n\` ngõ ra theo địa chỉ của chân chọn.
- **Bộ giải mã (DECODER)**: Chuyển mã nhị phân n-bit ở ngõ vào thành tối đa \`2^n\` đường kích hoạt độc lập (như IC 74LS138 giải mã 3 sang 8 hoặc 74LS47 giải mã BCD sang LED 7 đoạn).
- **Bộ mã hóa (ENCODER)**: Nén \`2^n\` đường tín hiệu yêu cầu thành mã nhị phân n-bit; trong thực tế thường dùng Priority Encoder (như 74LS148) để xử lý trường hợp nhiều ngõ vào cùng tích cực một lúc.`,
    q3Body: () => `Một hệ thống máy tính số tiêu chuẩn gồm 4 khối chức năng chính liên kết qua hệ thống Bus:

1. **Bộ xử lý trung tâm (CPU)**: Gồm khối điều khiển (CU) giải mã lệnh, khối số học và logic (ALU) thực hiện phép tính, cùng tập thanh ghi tốc độ cao lưu dữ liệu tức thời.
2. **Bộ nhớ (Memory)**: Lưu trữ lệnh chương trình và dữ liệu xử lý, phân cấp từ thanh ghi, bộ nhớ đệm Cache, RAM chính đến bộ nhớ lưu trữ ngoài.
3. **Khối vào/ra (I/O)**: Cầu nối chuyển đổi tín hiệu giữa CPU với thiết bị ngoại vi như bàn phím, màn hình, cảm biến và bộ truyền động.
4. **Hệ thống Bus**: Gồm Bus địa chỉ (chọn ô nhớ/cổng I/O), Bus dữ liệu (truyền hai chiều) và Bus điều khiển (tín hiệu đọc/ghi, xung nhịp, ngắt).

So sánh nhanh hai kiến trúc phổ biến: kiến trúc **Von Neumann** dùng chung một không gian nhớ và một bus cho cả lệnh lẫn dữ liệu (đơn giản phần cứng nhưng dễ nghẽn băng thông), trong khi kiến trúc **Harvard** tách riêng bộ nhớ lệnh và bộ nhớ dữ liệu nên CPU có thể nạp lệnh và đọc dữ liệu trong cùng một chu kỳ xung nhịp.`,
    q4Body: () => `Mạch đếm lên Mod 15 đếm qua 15 trạng thái liên tiếp từ \`0\` (\`0000\`) đến \`14\` (\`1110\`), sau đó quay lại \`0000\`. Vì \`2^3 < 15 <= 2^4\`, mạch cần 4 Flip-Flop (\`Q3 Q2 Q1 Q0\`, với \`Q3\` là bit có trọng số cao nhất).

Theo yêu cầu đề bài: xung \`CLK\` tác động cạnh lên, hai chân điều khiển không đồng bộ \`PRE\` và \`CLR\` tác động mức cao (Active-High). Do đó:
- Nối toàn bộ chân \`PRE\` của 4 Flip-Flop xuống mức \`0\` (GND) để vô hiệu hóa đặt trước.
- Khi bộ đếm nhảy lên trạng thái \`15\` (\`1111\`), dùng cổng \`AND\` 4 ngõ vào nhận \`Q3, Q2, Q1, Q0\` để tạo xung mức \`1\` đưa thẳng vào chân \`CLR\` của cả 4 Flip-Flop, xóa nhanh mạch về \`0000\`.

| Số xung | Q3 | Q2 | Q1 | Q0 | Trạng thái | Ghi chú |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 0 | 0 | 0 | 0 | 0 | 0 | Bắt đầu chu kỳ |
| 1 | 0 | 0 | 0 | 1 | 1 | Đếm lên |
| ... | ... | ... | ... | ... | ... | Tăng đều từng đơn vị |
| 13 | 1 | 1 | 0 | 1 | 13 | Đếm lên |
| 14 | 1 | 1 | 1 | 0 | 14 | Giá trị lớn nhất hiển thị |
| 15 (tức thời) | 1 | 1 | 1 | 1 | Reset | AND4 = 1 kích CLR mức cao về 0000 |

Khi mô phỏng kiểm chứng, cấp xung vuông 1 Hz vào \`CLK\` cạnh lên và gắn \`LOGICPROBE (BIG)\` vào 4 chân \`Q0..Q3\` để quan sát chuỗi đếm quay vòng từ 0 đến 14.`,
    q5Body: () => `### 5.1. Mạch đếm lên từ 1 đến 10
Mạch cần hiển thị 10 giá trị từ \`01\` đến \`10\`. Phương án gọn và dễ kiểm soát trên Proteus là dùng hai IC đếm thập phân \`74LS192\` (hoặc 1 IC đếm nhị phân có nạp song song \`74LS161\` kết hợp giải mã) cấu hình đếm lên:
- Hàng đơn vị đếm 1..9 rồi chuyển sang 0 đồng thời kích hàng chục lên 1 (hiển thị \`10\`).
- Khi sang xung kế tiếp (trạng thái \`11\`, tức hàng chục = \`0001\` và hàng đơn vị = \`0001\`), cổng \`AND\` phát hiện điều kiện \`11\` sẽ kích nạp song song (\`PL\`) đưa hàng chục về \`0\` và hàng đơn vị về \`1\`.
- Mỗi tầng nối qua IC giải mã \`74LS47\` ra LED 7 đoạn Anode chung (\`7SEG-COM-ANODE\`) kèm điện trở hạn dòng 220 Ohm.

### 5.2. Mạch đếm từ 0000 đến 9999
Dùng 4 tầng đếm thập phân giống nhau (4 IC \`74LS90\` cấu hình Mod 10 hoặc 4 IC \`74LS192\`):
- Tầng 1 (hàng đơn vị) nhận xung \`DCLOCK\` ở ngõ vào xung đếm lên.
- Ngõ ra nhớ tràn (\`QD\` của \`74LS90\` hoặc \`TCU\` của \`74LS192\`) nối sang ngõ vào \`CLK\` của tầng kế tiếp (hàng chục -> hàng trăm -> hàng nghìn).
- 4 ngõ ra BCD (\`Q0..Q3\`) của mỗi tầng đưa vào 4 IC \`74LS47\` và 4 LED 7 đoạn Anode chung. Khi đếm đến \`9999\`, xung tiếp theo sẽ tự động quay vòng về \`0000\`.`,
    q6Body: () => `Đặt 4 ngõ vào là \`A, B, C, D\` (mỗi biến nhận giá trị \`0\` hoặc \`1\`). Gọi \`k\` là số ngõ vào đang ở mức \`1\`:
- \`Y1 = 1\` khi có ít nhất 2 ngõ vào lên \`1\` (tức \`k >= 2\`).
- \`Y2 = 1\` khi số ngõ vào lên \`1\` lớn hơn số ngõ vào ở mức \`0\` (với 4 ngõ vào: \`k > 4 - k\`, suy ra \`k >= 3\`).

| STT | A | B | C | D | Số bit 1 (k) | Y1 (k >= 2) | Y2 (k >= 3) |
| :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1 | 0 | 0 | 0 | 1 | 1 | 0 | 0 |
| 2 | 0 | 0 | 1 | 0 | 1 | 0 | 0 |
| 3 | 0 | 0 | 1 | 1 | 2 | 1 | 0 |
| 4 | 0 | 1 | 0 | 0 | 1 | 0 | 0 |
| 5 | 0 | 1 | 0 | 1 | 2 | 1 | 0 |
| 6 | 0 | 1 | 1 | 0 | 2 | 1 | 0 |
| 7 | 0 | 1 | 1 | 1 | 3 | 1 | 1 |
| 8 | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| 9 | 1 | 0 | 0 | 1 | 2 | 1 | 0 |
| 10 | 1 | 0 | 1 | 0 | 2 | 1 | 0 |
| 11 | 1 | 0 | 1 | 1 | 3 | 1 | 1 |
| 12 | 1 | 1 | 0 | 0 | 2 | 1 | 0 |
| 13 | 1 | 1 | 0 | 1 | 3 | 1 | 1 |
| 14 | 1 | 1 | 1 | 0 | 3 | 1 | 1 |
| 15 | 1 | 1 | 1 | 1 | 4 | 1 | 1 |

Từ bìa Karnaugh 4 biến, hai hàm rút gọn tối giản ở dạng tổng các tích (SOP):
- \`Y1 = AB + AC + AD + BC + BD + CD\`
- \`Y2 = ABC + ABD + ACD + BCD\`

Khi vẽ mô phỏng, dùng 4 công tắc \`LOGICSTATE\` cho \`A, B, C, D\`, ghép tầng cổng \`AND\` 2 ngõ vào (6 cổng) và \`OR\` cho \`Y1\`, tầng cổng \`AND\` 3 ngõ vào (4 cổng) và \`OR\` 4 ngõ vào cho \`Y2\`, cuối cùng kiểm chứng bằng 2 đầu dò \`LOGICPROBE (BIG)\` ở các điểm biên \`k = 1, 2, 3\`.`,
    conclusion: (profile) =>
      `Bài tiểu luận đã hoàn thành đầy đủ 6 nội dung của đề Kỹ Thuật Số 71ELEC30083, bám sát chuẩn đầu ra từ CLO1 đến CLO5 và phong cách kiểm chứng chặt chẽ (${profile.code}). Điểm cần lưu ý khi đưa các mạch đếm bất đồng bộ lên tần số cao là trễ lan truyền cộng dồn giữa các tầng Flip-Flop có thể gây xung gai tại mạch giải mã reset; khi mở rộng thực tế nên cân nhắc chuyển sang mạch đếm đồng bộ.`,
  },
  {
    id: "modular-hardware",
    titleTemplate: (name) =>
      `Báo cáo Tiểu luận Kỹ Thuật Số: Kiến trúc mô-đun từ cổng logic đến bộ đếm đa tầng — ${name}`,
    angleSummary:
      "Tiếp cận theo tư duy thiết kế phân tầng mô-đun: xem mỗi mạch số là một khối độc lập có giao diện vào/ra rõ ràng.",
    intro: (name, profile) =>
      `Trong bài tiểu luận Kỹ Thuật Số này, ${name} tiếp cận toàn bộ 6 yêu cầu đề bài theo góc nhìn thiết kế phần cứng dạng mô-đun (phù hợp với hồ sơ ${profile.archetype}). Thay vì xem các câu hỏi như những phần tách rời, báo cáo tổ chức nội dung theo chiều tăng dần của mức độ tích hợp: từ cổng logic mô tả bằng VHDL, đến các khối tổ hợp trung gian, sang hệ thống máy tính và các bộ đếm ghép tầng trên Proteus.`,
    thanks: (name) =>
      `Tác giả ${name} trân trọng cảm ơn sự giảng dạy của ThS. Lê Nguyễn Hoà Bình tại Khoa Kỹ thuật Cơ - Điện và Máy tính, Trường Đại học Văn Lang. Những bài giảng về phân tích mạch tổ hợp và tuần tự đã giúp việc phân tách và lắp ghép các khối mạch trong tiểu luận trở nên mạch lạc hơn.`,
    headings: [
      "1. Mô hình hóa phần cứng bằng VHDL cho nhóm cổng 3 ngõ vào",
      "2. Thư viện khối mạch tổ hợp nền tảng trong hệ thống số",
      "3. Liên kết khối chức năng trong kiến trúc máy tính hiện đại",
      "4. Xây dựng khối đếm Mod 15 xung cạnh lên với PRE/CLR mức cao",
      "5. Ghép tầng khối đếm 1–10 và hệ đếm 4 chữ số 0000–9999",
      "6. Khối tổ hợp bỏ phiếu 4 ngõ vào với 2 ngưỡng đầu ra Y1, Y2",
    ],
    q1Body: () => `Trong quy trình thiết kế vi mạch hiện đại, VHDL đóng vai trò bản vẽ kỹ thuật dạng văn bản giúp kỹ sư định nghĩa từng mô-đun độc lập, kiểm thử trước khi sản xuất và tái sử dụng lại ở các hệ thống lớn hơn. Điểm mạnh của VHDL là kiểu dữ liệu chặt chẽ và khả năng tách biệt giao diện chân nối (\`entity\`) khỏi cấu trúc bên trong (\`architecture\`).

Dưới đây là cài đặt 4 cổng logic 3 ngõ vào theo phong cách hành vi (\`process\`), giúp nhìn rõ danh sách nhạy cảm (\`sensitivity list\`) của khối phần cứng:

\`\`\`vhdl
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;

entity basic_3in_module is
  port (
    x1, x2, x3 : in  STD_LOGIC;
    y_and3     : out STD_LOGIC;
    y_or3      : out STD_LOGIC;
    y_nand3    : out STD_LOGIC;
    y_nor3     : out STD_LOGIC
  );
end entity basic_3in_module;

architecture behavioral of basic_3in_module is
begin
  comb_proc : process (x1, x2, x3)
  begin
    y_and3  <= x1 and x2 and x3;
    y_or3   <= x1 or  x2 or  x3;
    y_nand3 <= not (x1 and x2 and x3);
    y_nor3  <= not (x1 or  x2 or  x3);
  end process comb_proc;
end architecture behavioral;
\`\`\`

Mọi thay đổi ở bất kỳ chân nào trong bộ \`(x1, x2, x3)\` đều kích hoạt tính toán lại đồng thời 4 ngõ ra, mô phỏng đúng bản chất không trễ chu kỳ xung nhịp của mạch tổ hợp.`,
    q2Body: () => `Nếu cổng logic là các viên gạch nhỏ nhất thì 5 nhóm mạch tổ hợp dưới đây là những khối chức năng xuất hiện trong hầu hết bo mạch số:

| Khối mạch | Chức năng mô-đun | Giao diện điển hình | Ứng dụng thực tế |
| :--- | :--- | :--- | :--- |
| Mạch cộng (HA, FA, RCA) | Thực hiện phép cộng nhị phân có nhớ | A, B, Cin -> Sum, Cout | Bộ ALU trong CPU, bộ tính địa chỉ |
| MUX (Bộ hợp kênh) | Chọn 1 kênh dữ liệu ra ngõ chung | \`2^n\` ngõ vào + n chân chọn -> 1 ngõ ra | Chia sẻ đường truyền bus, định tuyến tín hiệu |
| DEMUX (Bộ tách kênh) | Rẽ nhánh 1 tín hiệu ra 1 kênh đích | 1 ngõ vào + n chân chọn -> \`2^n\` ngõ ra | Phân phối xung nhịp, điều khiển thiết bị |
| DECODER (Giải mã) | Biến mã nhị phân thành 1 đường kích hoạt | n ngõ vào -> \`2^n\` ngõ ra | Chọn chip bộ nhớ (CS), lái LED 7 đoạn |
| ENCODER (Mã hóa) | Chuyển đường kích hoạt thành mã nhị phân | \`2^n\` ngõ vào -> n ngõ ra | Quét bàn phím ma trận, mã hóa ngắt ưu tiên |

Việc đóng gói các chức năng này thành IC tiêu chuẩn (như 74LS283, 74LS151, 74LS138, 74LS148) giúp rút ngắn đáng kể thời gian thiết kế mạch nguyên lý.`,
    q3Body: () => `Nhìn ở góc độ lắp ghép mô-đun, máy tính số là sự phối hợp của 4 khối độc lập giao tiếp theo chuẩn bus thống nhất:

- **Khối xử lý (CPU)**: Trung tâm điều phối toàn hệ thống. Bộ điều khiển (CU) đọc mã lệnh và phát tín hiệu điều khiển; bộ ALU xử lý phép toán số học và logic; các thanh ghi giữ toán hạng tạm để giảm số lần truy cập RAM.
- **Khối lưu trữ (Bộ nhớ)**: Tổ chức thành các ô nhớ có địa chỉ duy nhất. Bộ nhớ trong (RAM, ROM, Cache) phục vụ trực tiếp tốc độ của CPU, còn ổ cứng SSD/HDD đảm nhiệm lưu trữ lâu dài.
- **Khối giao tiếp ngoại vi (I/O)**: Chứa các bộ đệm và bộ điều khiển cổng giúp đồng bộ tốc độ giữa CPU rất nhanh và thiết bị ngoài chậm hơn.
- **Hệ thống Bus liên kết**: Bus địa chỉ (một chiều từ CPU), Bus dữ liệu (hai chiều) và Bus điều khiển (đồng bộ đọc/ghi và ngắt).

Ở mức kiến trúc, thiết kế **Von Neumann** tối ưu chi phí nhờ dùng chung bộ nhớ lệnh và dữ liệu, trong khi thiết kế **Harvard** tách hai kênh bus độc lập giúp vi điều khiển và bộ xử lý tín hiệu số (DSP) đạt thông lượng lệnh cao hơn.`,
    q4Body: () => `Để dựng mô-đun đếm lên Mod 15 (từ 0 đến 14), ta ghép 4 Flip-Flop JK (cấu hình \`J = K = 1\` để hoạt động ở chế độ lật trạng thái Toggle) hoặc 4 Flip-Flop D phản hồi đảo:

1. **Điều kiện xung nhịp**: Xung \`CLK\` tác động cạnh lên. Ở mạch đếm bất đồng bộ, ngõ ra đảo \`Q_bar\` của tầng trước cấp cho \`CLK\` tầng sau để tạo chuỗi đếm tăng dần.
2. **Xử lý chân PRE và CLR mức cao**:
   - Chân \`PRE\` (Preset mức cao) nối cố định về \`0\` (GND) để không cưỡng bức ngõ ra lên 1.
   - Chân \`CLR\` (Clear mức cao) nối chung vào ngõ ra của 1 cổng \`AND\` 4 ngõ vào lấy tín hiệu từ \`Q3, Q2, Q1, Q0\`.
3. **Cơ chế tự quay vòng**: Khi mạch đi qua 15 trạng thái hợp lệ \`0000\` đến \`1110\` và bước vào \`1111\` (số 15), cổng \`AND\` xuất mức \`1\` kích \`CLR\` xóa ngay 4 Flip-Flop về \`0000\`.

| Trạng thái thập phân | Mã nhị phân Q3 Q2 Q1 Q0 | Tín hiệu AND4 -> CLR | Trạng thái kế tiếp |
| :---: | :---: | :---: | :---: |
| 0 | 0000 | 0 | 0001 (1) |
| 1 .. 13 | 0001 .. 1101 | 0 | Tăng thêm 1 |
| 14 | 1110 | 0 | 1111 -> xóa tức thì về 0000 |
| 15 (quá độ) | 1111 | 1 (kích CLR) | 0000 (0) |`,
    q5Body: () => `### 5.1. Khối đếm lên 1 đến 10 trên Proteus
Thay vì đếm từ 0 đến 9 như mạch BCD mặc định, mạch này cần bỏ qua trạng thái 0 và dừng ở 10 trước khi quay về 1:
- Sử dụng 2 IC \`74LS192\` (đếm thập phân có chân nạp song song \`PL\` tích cực mức thấp): tầng đơn vị đặt giá trị nạp \`D3..D0 = 0001\` (số 1), tầng chục đặt \`D3..D0 = 0000\` (số 0).
- Nối chân \`TCU\` tầng đơn vị sang \`UP\` tầng chục.
- Khi hệ thống đạt số \`11\` (tầng chục \`Q0 = 1\` và tầng đơn vị \`Q0 = 1\`), dùng cổng \`NAND\` 2 ngõ vào kích \`PL\` xuống mức \`0\` để nạp tức thời cả hệ thống về \`01\`.
- Hiển thị bằng 2 IC \`74LS47\` và 2 LED 7 đoạn Anode chung.

### 5.2. Hệ đếm 4 tầng 0000 đến 9999 trên Proteus
Bốn mô-đun đếm BCD giống hệt nhau được nối tầng nối tiếp:
- Mỗi mô-đun gồm 1 IC \`74LS90\` (nối \`QA\` vào \`CKB\` để chạy chế độ Mod 10) + 1 IC giải mã \`74LS47\` + 1 LED 7 đoạn \`7SEG-COM-ANODE\`.
- Chân \`QD\` của mô-đun thấp hơn nối vào \`CKA\` của mô-đun cao hơn (nhờ \`74LS90\` kích cạnh xuống khi \`QD\` chuyển từ 1 về 0 tại nhịp 9 -> 0).
- Cấp nguồn xung \`DCLOCK\` vào tầng đơn vị; toàn hệ thống đếm mượt từ \`0000\` đến \`9999\` rồi tự động trở về \`0000\`.`,
    q6Body: () => `Bài toán thực chất là một khối bỏ phiếu đa số 4 ngõ vào \`(A, B, C, D)\` với hai mức ngưỡng độc lập:
- Ngõ ra \`Y1\` tích cực khi có từ 2 phiếu mức \`1\` trở lên (\`sum >= 2\`).
- Ngõ ra \`Y2\` tích cực khi số phiếu mức \`1\` vượt số phiếu mức \`0\` (\`sum >= 3\`).

| A B C D | Tổng bit 1 | Y1 | Y2 | A B C D | Tổng bit 1 | Y1 | Y2 |
| :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| 0000 | 0 | 0 | 0 | 1000 | 1 | 0 | 0 |
| 0001 | 1 | 0 | 0 | 1001 | 2 | 1 | 0 |
| 0010 | 1 | 0 | 0 | 1010 | 2 | 1 | 0 |
| 0011 | 2 | 1 | 0 | 1011 | 3 | 1 | 1 |
| 0100 | 1 | 0 | 0 | 1100 | 2 | 1 | 0 |
| 0101 | 2 | 1 | 0 | 1101 | 3 | 1 | 1 |
| 0110 | 2 | 1 | 0 | 1110 | 3 | 1 | 1 |
| 0111 | 3 | 1 | 1 | 1111 | 4 | 1 | 1 |

Rút gọn bằng bìa Karnaugh 4 biến:
- \`Y1 = A.B + A.C + A.D + B.C + B.D + C.D\` (tổng của 6 cặp tích 2 biến).
- \`Y2 = A.B.C + A.B.D + A.C.D + B.C.D\` (tổng của 4 tích 3 biến).

Khi dựng mô phỏng Proteus, tách rõ 2 cụm cổng tổ hợp dùng chung 4 đường bus ngõ vào \`A, B, C, D\` để sơ đồ gọn, dễ dò dây và kiểm thử từng tổ hợp bit.`,
    conclusion: (profile) =>
      `Qua 6 phần thiết kế theo tư duy mô-đun (${profile.code}), tiểu luận cho thấy mọi hệ thống số phức tạp đều có thể phân rã thành những khối chuẩn có giao diện vào/ra minh bạch. Việc tách rõ tầng đếm, tầng giải mã và tầng hiển thị giúp quá trình lắp mạch trên Proteus dễ kiểm soát lỗi và thuận tiện nâng cấp khi mở rộng số chữ số hiển thị.`,
  },
  {
    id: "boolean-optimization",
    titleTemplate: (name) =>
      `Tiểu luận Kỹ Thuật Số: Phân tích đại số Boole và tối ưu hóa thiết kế mạch số — ${name}`,
    angleSummary:
      "Nhấn mạnh nền tảng toán học logic, rút gọn biểu thức Boole và cơ sở lựa chọn phương án mạch ít cổng nhất.",
    intro: (name, profile) =>
      `Tiểu luận của sinh viên ${name} thực hiện yêu cầu đánh giá kết thúc học phần Kỹ Thuật Số (71ELEC30083) theo phong cách ${profile.archetype.toLowerCase()}. Xuyên suốt 6 câu hỏi, bài làm ưu tiên lập luận chặt chẽ dựa trên định lý đại số Boole, bảng trạng thái đầy đủ và cách rút gọn mạch trước khi chuyển sang bước mô phỏng bằng công cụ.`,
    thanks: (name) =>
      `Em là ${name}, xin bày tỏ lòng biết ơn đến ThS. Lê Nguyễn Hoà Bình đã truyền đạt kiến thức nền tảng về hệ tổ hợp, hệ tuần tự và phương pháp rút gọn mạch logic. Những tài liệu tham khảo và hướng dẫn của thầy là cơ sở giúp em hoàn thành bài tiểu luận này đúng tiến độ.`,
    headings: [
      "1. Ngôn ngữ VHDL và biểu diễn 4 hàm logic cơ bản 3 biến",
      "2. Cơ sở toán học của các mạch tổ hợp thông dụng",
      "3. Nguyên lý cấu tạo và chu trình lệnh của máy tính số",
      "4. Tổng hợp mạch đếm Mod 15 kích cạnh lên, xóa bằng CLR mức cao",
      "5. Phương án thiết kế mạch đếm 1–10 và 0000–9999 trên Proteus",
      "6. Rút gọn bìa Karnaugh cho mạch tổ hợp 4 biến vào, 2 ngõ ra",
    ],
    q1Body: () => `VHDL ra đời nhằm chuẩn hóa việc mô tả hệ thống số ở nhiều mức trừu tượng khác nhau: mức hệ thống, mức truyền thanh ghi (RTL) và mức cổng logic. Nhờ cú pháp chặt chẽ, cùng một đoạn mã VHDL có thể vừa dùng để mô phỏng kiểm tra tính đúng đắn của hàm Boole, vừa dùng để tổng hợp thành lưới cổng vật lý (netlist).

Dưới đây là mã VHDL dùng kiểu vector 3 bit \`STD_LOGIC_VECTOR(2 downto 0)\` để thể hiện gọn 4 cổng AND, OR, NAND, NOR 3 ngõ vào:

\`\`\`vhdl
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;

entity gates3_boolean is
  port (
    v    : in  STD_LOGIC_VECTOR(2 downto 0);
    f_and  : out STD_LOGIC;
    f_or   : out STD_LOGIC;
    f_nand : out STD_LOGIC;
    f_nor  : out STD_LOGIC
  );
end entity gates3_boolean;

architecture rtl of gates3_boolean is
begin
  f_and  <= v(2) and v(1) and v(0);
  f_or   <= v(2) or  v(1) or  v(0);
  f_nand <= not (v(2) and v(1) and v(0));
  f_nor  <= not (v(2) or  v(1) or  v(0));
end architecture rtl;
\`\`\`

Theo định lý De Morgan, hai cổng phổ quát NAND và NOR có thể biểu diễn lại toàn bộ hàm Boole bất kỳ, do đó việc nắm chắc mô tả VHDL của nhóm cổng này là bước đệm cho mọi mạch tổ hợp phức tạp hơn.`,
    q2Body: () => `Mọi mạch tổ hợp đều được đặc trưng bằng một tập hàm Boole xác định hoàn toàn bởi ngõ vào hiện tại:

1. **Các mạch cộng nhị phân**: Half Adder thực hiện cộng 2 bit không nhớ vào; Full Adder bổ sung \`Cin\` để ghép thành bộ cộng nhiều bit Ripple Carry Adder. Hạn chế của Ripple Carry Adder là thời gian chờ bit nhớ lan truyền từ LSB đến MSB tăng tuyến tính theo số bit.
2. **MUX (Multiplexer)**: Hàm logic của MUX 4-1 có dạng \`Y = S1'S0'D0 + S1'S0D1 + S1S0'D2 + S1S0D3\`. Ngoài việc chọn kênh, MUX còn dùng để thực hiện trực tiếp bất kỳ hàm Boole nào theo bảng chân trị.
3. **DEMUX (Demultiplexer)**: Phân phối 1 đầu vào \`D\` ra đúng 1 ngõ ra \`Yi\` thỏa mãn mã nhị phân của các chân chọn \`S\`.
4. **DECODER**: Thực chất là DEMUX có ngõ vào dữ liệu cố định bằng 1 (hoặc dùng chân Enable \`E\`). Mỗi ngõ ra của Decoder n-sang-\`2^n\` tương ứng đúng một minterm của hàm logic n biến.
5. **ENCODER**: Ánh xạ ngược từ \`2^n\` ngõ vào thành mã nhị phân n-bit; phiên bản có ưu tiên (Priority Encoder) giải quyết xung đột khi có từ hai đường yêu cầu trở lên cùng lên mức tích cực.`,
    q3Body: () => `Cấu trúc máy tính số hoạt động theo chu trình lặp 3 bước cơ bản: **Nạp lệnh (Fetch) -> Giải mã lệnh (Decode) -> Thực thi (Execute)**. Để vận hành chu trình này, phần cứng được chia thành 4 thành phần:

- **CPU (ALU + CU + Thanh ghi)**: Bộ đếm chương trình (PC) giữ địa chỉ lệnh kế tiếp; thanh ghi lệnh (IR) giữ lệnh đang giải mã; khối CU phát xung điều khiển các bus; khối ALU tính toán số học/logic và cập nhật thanh ghi cờ trạng thái.
- **Bộ nhớ chính và bộ nhớ đệm**: Tổ chức theo mô hình phân cấp tốc độ để cân bằng chi phí và độ trễ truy xuất.
- **Hệ thống vào/ra (I/O)**: Quản lý trao đổi dữ liệu qua cơ chế thăm dò (polling), ngắt (interrupt) hoặc truy cập bộ nhớ trực tiếp (DMA).
- **Hệ thống Bus**: Ba đường truyền song song gồm Bus địa chỉ, Bus dữ liệu và Bus điều khiển quyết định độ rộng từ máy và không gian địa chỉ tối đa.

Về mô hình lưu trữ, **Von Neumann** dùng chung một bus cho lệnh và dữ liệu nên chịu hiện tượng nghẽn cổ chai khi CPU tăng tốc; **Harvard** giải quyết điểm nghẽn này bằng cách cấp riêng đường bus lệnh và bus dữ liệu.`,
    q4Body: () => `Thiết kế bộ đếm lên Mod 15 yêu cầu số trạng thái \`M = 15\`, nên số Flip-Flop tối thiểu là \`n = ceil(log2(15)) = 4\` (\`Q3, Q2, Q1, Q0\`). Chuỗi trạng thái hợp lệ trải từ \`0000\` (0) đến \`1110\` (14).

Điều kiện ràng buộc của đề:
- Xung \`CLK\` tác động cạnh lên (Positive-Edge Triggered).
- Chân \`PRE\` và \`CLR\` tích cực mức cao (\`1\` là tác động, \`0\` là nghỉ).

Phương án tối ưu ít linh kiện: dùng 4 Flip-Flop JK kích cạnh lên mắc ở chế độ Toggle (\`J = K = 1\`), toàn bộ chân \`PRE\` nối về mức \`0\`. Vì trạng thái đầu tiên vượt ngưỡng là \`15 = (1111)_2\`, hàm logic điều khiển chân \`CLR\` chỉ cần đúng một minterm:
\`CLR = Q3 . Q2 . Q1 . Q0\`

| Nhịp CLK | Q3 | Q2 | Q1 | Q0 | Giá trị | Điều kiện CLR = Q3.Q2.Q1.Q0 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1 | 0 | 0 | 0 | 1 | 1 | 0 |
| 7 | 0 | 1 | 1 | 1 | 7 | 0 |
| 14 | 1 | 1 | 1 | 0 | 14 | 0 |
| 15 (tức thời) | 1 | 1 | 1 | 1 | 15 -> 0 | 1 (Reset về 0000) |

Khi mô phỏng trên Proteus, chỉ cần 1 cổng AND 4 ngõ vào nối từ 4 ngõ ra về chân \`CLR\` chung là đảm bảo mạch quay vòng chính xác ở chu kỳ 15 xung.`,
    q5Body: () => `### 5.1. Thiết kế mạch đếm lên 1 đến 10
Chu kỳ đếm gồm 10 giá trị \`1, 2, ..., 10\`. Dùng cặp IC đếm thập phân \`74LS192\` (hàng đơn vị và hàng chục):
- Đặt dữ liệu nạp song song của hàng đơn vị là \`0001\` và hàng chục là \`0000\`.
- Trạng thái cần chặn là \`11\` (hàng chục \`Q0 = 1\`, hàng đơn vị \`Q0 = 1\`). Đưa hai tín hiệu này qua cổng \`NAND\` 2 ngõ vào rồi nối về chân \`PL\` (mức thấp) của cả hai IC. Ngay khi mạch chạm 11, hệ thống lập tức nạp lại giá trị \`01\`.
- Tín hiệu BCD ở mỗi tầng đi qua \`74LS47\` để hiển thị lên LED 7 đoạn Anode chung.

### 5.2. Thiết kế mạch đếm 0000 đến 9999
Chu kỳ đếm là \`10^4 = 10.000\` trạng thái, tách thành 4 tầng Mod 10 nối nối tiếp:
- Dùng 4 IC \`74LS90\` (mắc chế độ BCD: nối \`QA\` vào \`CKB\`, nối \`R01, R02, R91, R92\` xuống GND).
- Nối ngõ ra \`QD\` tầng đơn vị vào \`CKA\` tầng chục, tương tự cho tầng trăm và tầng nghìn. Khi một tầng chuyển từ \`9\` (\`1001\`) về \`0\` (\`0000\`), sườn xuống của \`QD\` tự động tăng tầng kế tiếp thêm 1 đơn vị.
- Kết nối 4 IC giải mã \`74LS47\` với 4 LED 7 đoạn Anode chung để hiển thị đầy đủ từ \`0000\` đến \`9999\`.`,
    q6Body: () => `Gọi 4 biến đầu vào là \`A, B, C, D\`. Ta xét số lượng bit \`1\` (trọng số Hamming \`w\`) trong mỗi tổ hợp 4 bit:
- Hàm \`Y1 = 1\` khi \`w >= 2\`. Tập minterm: \`m(3, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15)\` (11 ô bằng 1, 5 ô bằng 0).
- Hàm \`Y2 = 1\` khi số bit 1 lớn hơn số bit 0, tức \`w > 4 - w => w >= 3\`. Tập minterm: \`m(7, 11, 13, 14, 15)\` (5 ô bằng 1).

| Minterm | A | B | C | D | Y1 | Y2 |
| :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| m0 | 0 | 0 | 0 | 0 | 0 | 0 |
| m1 | 0 | 0 | 0 | 1 | 0 | 0 |
| m2 | 0 | 0 | 1 | 0 | 0 | 0 |
| m3 | 0 | 0 | 1 | 1 | 1 | 0 |
| m4 | 0 | 1 | 0 | 0 | 0 | 0 |
| m5 | 0 | 1 | 0 | 1 | 1 | 0 |
| m6 | 0 | 1 | 1 | 0 | 1 | 0 |
| m7 | 0 | 1 | 1 | 1 | 1 | 1 |
| m8 | 1 | 0 | 0 | 0 | 0 | 0 |
| m9 | 1 | 0 | 0 | 1 | 1 | 0 |
| m10 | 1 | 0 | 1 | 0 | 1 | 0 |
| m11 | 1 | 0 | 1 | 1 | 1 | 1 |
| m12 | 1 | 1 | 0 | 0 | 1 | 0 |
| m13 | 1 | 1 | 0 | 1 | 1 | 1 |
| m14 | 1 | 1 | 1 | 0 | 1 | 1 |
| m15 | 1 | 1 | 1 | 1 | 1 | 1 |

Khoanh nhóm tối ưu trên bìa Karnaugh 4 biến cho ta:
- \`Y1 = AB + AC + AD + BC + BD + CD\` (hoặc viết dạng gọn hơn để tiết kiệm cổng: \`Y1 = A(B + C + D) + B(C + D) + CD\`).
- \`Y2 = ABC + ABD + ACD + BCD\` (dạng tối ưu cổng: \`Y2 = AB(C + D) + CD(A + B)\`).

Dạng rút gọn theo thừa số chung giúp giảm đáng kể số lượng cổng AND nhiều ngõ vào khi lắp mạch thực tế trên Proteus.`,
    conclusion: (profile) =>
      `Báo cáo hoàn tất 6 yêu cầu kỹ thuật của học phần Kỹ Thuật Số dựa trên phân tích đại số Boole chặt chẽ (hồ sơ ${profile.code}). Kết quả rút gọn bằng thừa số chung cho bài 6 và điều kiện minterm duy nhất cho bài 4 cho thấy tối ưu ở bước toán học giúp giảm số cổng logic và hạn chế sai sót khi đi dây mô phỏng.`,
  },
  {
    id: "proteus-lab-practice",
    titleTemplate: (name) =>
      `Hồ sơ thực hành và thiết kế tiểu luận Kỹ Thuật Số trên Proteus — ${name}`,
    angleSummary:
      "Tập trung vào kinh nghiệm dựng mạch thực hành, chọn họ IC TTL 74LS, chống lỗi mô phỏng Proteus và kiểm thử trực quan.",
    intro: (name, profile) =>
      `Hồ sơ tiểu luận này được ${name} xây dựng theo định hướng thực hành phòng thí nghiệm (tương ứng mã tính cách ${profile.code} - ${profile.archetype}). Mọi câu hỏi trong đề 71ELEC30083 đều được triển khai theo quy trình thực tế của người làm mạch: xác định yêu cầu tín hiệu, viết mã hoặc chọn IC họ 74LS phù hợp, lập bảng kiểm tra và mô tả rõ cách lắp chạy trên Proteus 8.`,
    thanks: (name) =>
      `Em là ${name}, xin chân thành cảm ơn ThS. Lê Nguyễn Hoà Bình đã hướng dẫn tận tình cách thiết kế mạch số và sử dụng phần mềm Proteus trong suốt học kỳ. Nhờ các buổi thực hành trên lớp, em nắm vững cách xử lý mức tích cực của chân IC và kiểm tra lỗi ERC trước khi chạy mô phỏng.`,
    headings: [
      "1. Ứng dụng ngôn ngữ VHDL mô phỏng 4 cổng logic 3 ngõ vào",
      "2. Các IC mạch tổ hợp cơ bản dùng trong thực hành mạch số",
      "3. Kiến trúc phần cứng máy tính nhìn từ góc độ bo mạch hệ thống",
      "4. Lắp mạch đếm lên Mod 15 cạnh lên với PRE và CLR tích cực cao",
      "5. Hướng dẫn dựng mạch đếm 1–10 và 0000–9999 chạy trên Proteus",
      "6. Thiết kế và kiểm thử mạch 4 công tắc vào, 2 ngõ ra Y1, Y2",
    ],
    q1Body: () => `Khi số lượng cổng logic tăng lên hàng nghìn, việc vẽ sơ đồ nguyên lý thủ công rất dễ nhầm dây. VHDL giải quyết bài toán này bằng cách cho phép mô tả mạch bằng văn bản chuẩn IEEE, chạy mô phỏng kiểm tra dạng sóng rồi mới nạp vào chip khả trình FPGA/CPLD.

Đoạn mã VHDL dưới đây tách riêng tín hiệu trung gian cho AND và OR 3 ngõ vào rồi lấy đảo sang NAND và NOR, giúp dễ theo dõi tín hiệu trên cửa sổ mô phỏng:

\`\`\`vhdl
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;

entity lab_gates_3input is
  port (
    s1, s2, s3 : in  STD_LOGIC;
    q_and      : out STD_LOGIC;
    q_or       : out STD_LOGIC;
    q_nand     : out STD_LOGIC;
    q_nor      : out STD_LOGIC
  );
end entity lab_gates_3input;

architecture sim_ready of lab_gates_3input is
  signal tmp_and : STD_LOGIC;
  signal tmp_or  : STD_LOGIC;
begin
  tmp_and <= s1 and s2 and s3;
  tmp_or  <= s1 or  s2 or  s3;

  q_and   <= tmp_and;
  q_or    <= tmp_or;
  q_nand  <= not tmp_and;
  q_nor   <= not tmp_or;
end architecture sim_ready;
\`\`\`

Lưu ý thực hành: không được đọc trực tiếp cổng khai báo mode \`out\` trong các phiên bản VHDL-93 cũ, nên dùng tín hiệu nội bộ \`signal\` như trên là thói quen an toàn nhất.`,
    q2Body: () => `Trong thực hành mạch số họ TTL 74LS, 5 nhóm mạch tổ hợp nền tảng gắn liền với các mã IC quen thuộc:

- **Mạch cộng**: Half Adder ghép từ 1 cổng XOR và 1 cổng AND; Full Adder mở rộng thêm ngõ nhớ vào \`Cin\`. Trên mạch thực tế thường dùng IC \`74LS283\` tích hợp sẵn bộ cộng 4 bit tốc độ cao.
- **MUX (Bộ chọn kênh)**: IC tiêu biểu là \`74LS151\` (8 chọn 1) hoặc \`74LS153\` (kép 4 chọn 1). Cần chú ý chân cho phép \`EN\` thường tích cực mức thấp (nối GND để mạch chạy).
- **DEMUX và DECODER**: Hai chức năng này thường dùng chung một họ IC như \`74LS138\` (3 sang 8) hoặc \`74LS139\` (kép 2 sang 4). Riêng giải mã hiển thị LED 7 đoạn dùng \`74LS47\` cho LED Anode chung và \`74LS48\` cho LED Cathode chung.
- **ENCODER**: IC \`74LS148\` mã hóa 8 đường ngõ vào ưu tiên sang mã nhị phân 3 bit, rất hay dùng trong mạch đọc nút nhấn nhiều kênh để tránh nhiễu khi bấm đồng thời.`,
    q3Body: () => `Nếu mở một thùng máy tính thực tế, 4 khối kiến trúc cơ bản hiện diện trực tiếp trên bo mạch chủ (mainboard):

1. **CPU**: Chip xử lý trung tâm chứa ALU, bộ điều khiển CU và các tầng Cache L1/L2/L3 nằm sát nhân xử lý.
2. **Bộ nhớ**: Các thanh RAM cắm trên khe DIMM giữ chương trình đang chạy; chip ROM/Flash chứa BIOS/UEFI khởi động máy.
3. **Khối vào/ra (I/O)**: Các bộ điều khiển USB, SATA, PCIe, cổng mạng và âm thanh giao tiếp với thiết bị ngoài.
4. **Hệ thống Bus**: Các nhóm đường mạch đồng in trên PCB chia thành Bus địa chỉ, Bus dữ liệu và Bus điều khiển, hoạt động đồng bộ theo mạch tạo xung thạch anh.

Điểm khác biệt quan trọng khi lập trình phần cứng: máy tính cá nhân thường theo kiến trúc **Von Neumann** (linh hoạt nạp nhiều loại phần mềm vào chung RAM), còn vi điều khiển nhúng như AVR/PIC thường theo kiến trúc **Harvard** để đọc lệnh Flash và thao tác RAM cùng lúc.`,
    q4Body: () => `Khi lắp mạch đếm lên Mod 15 trên Proteus 8, cần kiểm tra kỹ 3 thông số đề bài cho: đếm từ \`0\` đến \`14\`, xung \`CLK\` cạnh lên, và chân \`PRE\` / \`CLR\` tác động mức cao.

Các bước dựng mạch chuẩn xác:
1. Chọn 4 Flip-Flop kích cạnh lên có \`PRE\` và \`CLR\` tích cực mức cao (ví dụ cấu trúc JK-FF cạnh lên mức cao trong thư viện, đặt \`J = K = 1\` nối lên nguồn \`VCC\`).
2. Nối toàn bộ chân \`PRE\` về \`GND\` (mức 0) để tránh đặt ngõ ra lên 1 ngoài ý muốn.
3. Nối nguồn xung \`DCLOCK\` vào \`CLK\` của tầng \`Q0\`; dùng ngõ ra đảo \`!Q\` cấp sang \`CLK\` của tầng tiếp theo để đếm tăng.
4. Lấy 4 ngõ ra \`Q0, Q1, Q2, Q3\` đưa vào cổng \`AND_4\`; ngõ ra cổng \`AND_4\` nối chung vào chân \`CLR\` của cả 4 Flip-Flop.

| Giá trị đếm | Q3 Q2 Q1 Q0 | Trạng thái chân CLR | Kết quả hiển thị |
| :---: | :---: | :---: | :--- |
| 0 -> 14 | 0000 -> 1110 | Mức 0 (nghỉ) | Đếm tăng đều từng nhịp cạnh lên |
| 15 (tức thời) | 1111 | Mức 1 (kích xóa) | Trở ngay về 0000, không dừng ở 15 |

Mẹo kiểm tra lỗi: đặt \`LOGICPROBE (BIG)\` ngay sau cổng \`AND_4\` và 4 ngõ ra để thấy xung reset ngắn xuất hiện đúng sau số 14.`,
    q5Body: () => `### 5.1. Dựng mạch đếm lên 1 đến 10 trên Proteus
- Linh kiện chính: 2 IC \`74LS192\`, 2 IC giải mã \`74LS47\`, 2 LED \`7SEG-COM-ANODE\`, 1 cổng \`NAND\` 2 ngõ vào, nguồn xung \`DCLOCK\`.
- Thiết lập mức nạp sẵn: ở tầng đơn vị nối \`D0 = VCC\`, \`D1 = D2 = D3 = GND\` (nạp số 1); ở tầng chục nối \`D0..D3 = GND\` (nạp số 0). Chân \`MR\` nối \`GND\`, chân \`DN\` nối \`VCC\`.
- Điều kiện quay vòng: nối \`Q0\` tầng chục và \`Q0\` tầng đơn vị vào cổng \`NAND\`, ngõ ra \`NAND\` đưa vào chân \`PL\` (tích cực mức thấp) của cả 2 IC. Khi đếm đến 10 rồi sang nhịp 11, mạch tự nạp ngay về \`01\`.

### 5.2. Dựng mạch đếm 0000 đến 9999 trên Proteus
- Linh kiện chính: 4 IC \`74LS90\`, 4 IC \`74LS47\`, 4 LED \`7SEG-COM-ANODE\`, 1 nguồn \`DCLOCK\` tần số 5–10 Hz để dễ quan sát quá trình nhảy sang hàng chục, hàng trăm.
- Cách đi dây chuẩn: mỗi IC \`74LS90\` nối \`QA\` với \`CKB\`, nối 4 chân reset \`R01, R02, R91, R92\` xuống \`GND\`. Chân \`QD\` của IC đứng trước nối sang \`CKA\` của IC đứng sau.
- Lưu ý khi chạy mô phỏng: luôn gắn nhãn \`VCC\` và \`GND\` rõ ràng, chạy kiểm tra ERC đạt 0 lỗi trước khi bấm Play.`,
    q6Body: () => `Mạch có 4 công tắc ngõ vào \`A, B, C, D\` (\`LOGICSTATE\`) và 2 đèn dò ngõ ra \`Y1, Y2\` (\`LOGICPROBE (BIG)\`):
- \`Y1 = 1\` khi bật ít nhất 2 công tắc.
- \`Y2 = 1\` khi số công tắc bật (mức 1) nhiều hơn số công tắc tắt (mức 0), tức phải bật 3 hoặc 4 công tắc.

| A | B | C | D | Y1 (ít nhất 2 mức 1) | Y2 (nhiều 1 hơn 0) |
| :-: | :-: | :-: | :-: | :-: | :-: |
| 0 | 0 | 0 | 0 | 0 | 0 |
| 0 | 0 | 0 | 1 | 0 | 0 |
| 0 | 0 | 1 | 0 | 0 | 0 |
| 0 | 0 | 1 | 1 | 1 | 0 |
| 0 | 1 | 0 | 0 | 0 | 0 |
| 0 | 1 | 0 | 1 | 1 | 0 |
| 0 | 1 | 1 | 0 | 1 | 0 |
| 0 | 1 | 1 | 1 | 1 | 1 |
| 1 | 0 | 0 | 0 | 0 | 0 |
| 1 | 0 | 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 0 | 1 | 0 |
| 1 | 0 | 1 | 1 | 1 | 1 |
| 1 | 1 | 0 | 0 | 1 | 0 |
| 1 | 1 | 0 | 1 | 1 | 1 |
| 1 | 1 | 1 | 0 | 1 | 1 |
| 1 | 1 | 1 | 1 | 1 | 1 |

Biểu thức sau rút gọn:
- \`Y1 = AB + AC + AD + BC + BD + CD\`
- \`Y2 = ABC + ABD + ACD + BCD\`

Khi test thực tế trên Proteus, chỉ cần bấm lần lượt 1 công tắc (cả 2 đèn tắt), 2 công tắc bất kỳ (\`Y1 = 1, Y2 = 0\`), 3 công tắc bất kỳ (\`Y1 = 1, Y2 = 1\`) và cả 4 công tắc (\`Y1 = 1, Y2 = 1\`) để xác nhận mạch hoạt động đúng 100%.`,
    conclusion: (profile) =>
      `Toàn bộ 6 bài tập trong đề Kỹ Thuật Số đã được thiết kế và trình bày rõ thao tác kiểm thử thực tế theo hồ sơ ${profile.code}. Kinh nghiệm rút ra là luôn kiểm tra mức tích cực của chân điều khiển (PRE, CLR, PL, MR) và chọn đúng loại LED 7 đoạn đi kèm IC giải mã trước khi nối dây trên Proteus.`,
  },
  {
    id: "industrial-control",
    titleTemplate: (name) =>
      `Tiểu luận Kỹ Thuật Số: Ứng dụng mạch logic và bộ đếm trong hệ thống điều khiển công nghiệp — ${name}`,
    angleSummary:
      "Gắn từng yêu cầu kỹ thuật của đề bài với tình huống điều khiển tự động thực tế như dây chuyền đếm sản phẩm và giám sát cảm biến.",
    intro: (name, profile) =>
      `Bài tiểu luận do ${name} thực hiện kết nối 6 nội dung của môn Kỹ Thuật Số (71ELEC30083) với các bài toán thực tiễn trong dây chuyền công nghiệp, bám sát thế mạnh của nhóm tính cách ${profile.archetype}. Từ việc mô tả cổng logic bằng VHDL, phân tích các mạch chọn kênh/giải mã đến thiết kế mạch đếm sản phẩm và mạch cảnh báo đa cảm biến, mỗi phần đều làm rõ vai trò ứng dụng bên cạnh lời giải chuẩn kỹ thuật.`,
    thanks: (name) =>
      `Em là ${name}, xin gửi lời cảm ơn chân thành đến giảng viên ThS. Lê Nguyễn Hoà Bình đã tận tâm giảng dạy môn Kỹ Thuật Số tại Trường Đại học Văn Lang. Các ví dụ gắn liền với thực tế kỹ thuật của thầy là nguồn cảm hứng để em hoàn thiện tiểu luận này.`,
    headings: [
      "1. Vai trò của VHDL trong thiết kế vi mạch điều khiển và 4 cổng 3 ngõ vào",
      "2. Ứng dụng mạch cộng, MUX, DEMUX, DECODER, ENCODER trong tự động hóa",
      "3. Tổ chức máy tính số làm bộ não điều khiển hệ thống",
      "4. Thiết kế bộ đếm đóng gói 15 sản phẩm (Mod 15, cạnh lên, PRE/CLR mức cao)",
      "5. Bộ đếm theo lô 1–10 và đồng hồ đếm tổng sản lượng 0000–9999 trên Proteus",
      "6. Mạch giám sát 4 cảm biến với 2 cấp cảnh báo Y1 và Y2",
    ],
    q1Body: () => `Trong thiết bị điều khiển công nghiệp tốc độ cao, kỹ sư thường dùng FPGA lập trình bằng VHDL thay vì vi điều khiển thông thường khi cần phản ứng song song với độ trễ nano-giây. VHDL cho phép mô tả chính xác từng cổng logic và kiểm tra điều kiện an toàn trước khi nạp vào phần cứng.

Mã VHDL mô tả 4 cổng AND, OR, NAND, NOR 3 ngõ vào cho khối xử lý 3 tín hiệu cảm biến (\`c1, c2, c3\`):

\`\`\`vhdl
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;

entity sensor_gates_3in is
  port (
    c1, c2, c3 : in  STD_LOGIC;
    all_high   : out STD_LOGIC; -- Cong AND 3 ngo vao
    any_high   : out STD_LOGIC; -- Cong OR 3 ngo vao
    not_all    : out STD_LOGIC; -- Cong NAND 3 ngo vao
    all_low    : out STD_LOGIC  -- Cong NOR 3 ngo vao
  );
end entity sensor_gates_3in;

architecture ctrl_flow of sensor_gates_3in is
begin
  all_high <= c1 and c2 and c3;
  any_high <= c1 or  c2 or  c3;
  not_all  <= not (c1 and c2 and c3);
  all_low  <= not (c1 or  c2 or  c3);
end architecture ctrl_flow;
\`\`\`

Cách đặt tên cổng theo ý nghĩa vận hành giúp người bảo trì đọc nhanh chức năng của từng cổng logic trên sơ đồ điều khiển.`,
    q2Body: () => `Trong tủ điện và bộ điều khiển số, các mạch tổ hợp đảm nhiệm các công việc định tuyến và xử lý tín hiệu tức thời:

- **Mạch cộng (Half Adder, Full Adder, Ripple Carry Adder)**: Dùng để cộng dồn xung đo lường, tính toán sai lệch vị trí hoặc cộng giá trị đặt trong bộ xử lý.
- **MUX (Bộ dồn kênh)**: Cho phép một bộ chuyển đổi ADC duy nhất lần lượt đọc tín hiệu từ 4 hoặc 8 cảm biến nhiệt độ khác nhau thông qua các chân chọn địa chỉ.
- **DEMUX (Bộ phân kênh)**: Dùng một ngõ điều khiển chung để cấp xung kích lần lượt đến từng van điện từ hoặc rơ-le trên dây chuyền.
- **DECODER (Bộ giải mã)**: Chuyển mã trạng thái nhị phân thành tín hiệu hiển thị LED 7 đoạn trên bảng điều khiển hoặc kích hoạt đèn báo từng khu vực máy.
- **ENCODER (Bộ mã hóa)**: Gom nhiều nút dừng khẩn cấp hoặc công tắc hành trình về ít dây tín hiệu hơn khi truyền về bộ điều khiển trung tâm.`,
    q3Body: () => `Một máy tính công nghiệp (IPC) hay hệ thống nhúng đều tuân theo 4 khối cấu trúc máy tính kinh điển:

1. **CPU**: Xử lý thuật toán điều khiển nhờ khối ALU, đồng bộ thao tác qua khối điều khiển CU và giữ biến tạm trong thanh ghi.
2. **Bộ nhớ**: Lưu chương trình điều khiển (ROM/Flash) và dữ liệu vận hành thời gian thực (RAM/Cache).
3. **Khối I/O**: Giao tiếp trực tiếp với cảm biến, màn hình HMI, động cơ và mạng truyền thông công nghiệp.
4. **Hệ thống Bus**: Ba tuyến bus địa chỉ, dữ liệu và điều khiển kết nối xuyên suốt CPU với bộ nhớ và các card mở rộng I/O.

Trong đó, kiến trúc **Harvard** thường được ưa chuộng ở các bộ điều khiển nhúng chuyên dụng vì tách riêng đường đọc mã chương trình khỏi vùng dữ liệu cảm biến, tăng độ ổn định và tốc độ phản hồi thời gian thực so với **Von Neumann**.`,
    q4Body: () => `Bài toán đếm lên Mod 15 tương ứng với bộ đếm đóng gói 15 sản phẩm mỗi thùng (hiển thị từ 0 đến 14, sản phẩm thứ 15 phát tín hiệu hoàn thành thùng và đưa bộ đếm về 0).

Thiết kế theo đúng thông số đề bài:
- Dùng 4 Flip-Flop kích cạnh lên (đủ biểu diễn tối đa 16 trạng thái, lấy 15 trạng thái từ \`0000\` đến \`1110\`).
- Chân \`PRE\` tác động mức cao được nối đất (\`GND\`) để không can thiệp trong quá trình đếm.
- Trạng thái \`1111\` (15) được nhận diện bằng 1 cổng \`AND\` 4 ngõ vào nối vào 4 chân \`Q3, Q2, Q1, Q0\`; ngõ ra cổng AND kích mức cao vào chân \`CLR\` để reset đồng loạt về \`0000\`.

| Nhịp cảm biến (CLK) | Q3 | Q2 | Q1 | Q0 | Số đếm | Hành động của mạch |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 0 | 0 | 0 | 0 | 0 | 0 | Sẵn sàng đếm thùng mới |
| 1 .. 14 | 0001 .. 1110 | - | - | - | 1 .. 14 | Tăng 1 sau mỗi cạnh lên xung CLK |
| 15 | 1 | 1 | 1 | 1 | Reset | Ngõ ra AND4 = 1 kích CLR về 0000 |`,
    q5Body: () => `### 5.1. Bộ đếm theo lô từ 1 đến 10 (Proteus)
Trong đóng gói theo lốc 10 sản phẩm, người vận hành muốn đồng hồ bắt đầu hiển thị từ \`01\` và đếm đến \`10\`:
- Sử dụng 2 IC \`74LS192\` ghép tầng đơn vị và hàng chục, cấu hình chân nạp song song để giá trị khởi tạo là \`01\` (đơn vị \`0001\`, chục \`0000\`).
- Khi sang xung thứ 11 (mạch vừa chạm trạng thái \`11\`), cổng \`NAND\` bắt bit \`Q0\` của cả hai tầng sẽ kéo chân \`PL\` xuống mức thấp để nạp lại \`01\`.
- Giải mã ra 2 LED 7 đoạn Anode chung qua 2 IC \`74LS47\`.

### 5.2. Đồng hồ đếm tổng sản lượng 0000 đến 9999 (Proteus)
Dùng 4 tầng đếm thập phân \`74LS90\` nối nối tiếp nhau:
- Xung từ cảm biến đếm sản phẩm (mô phỏng bằng \`DCLOCK\`) cấp vào \`CKA\` tầng hàng đơn vị.
- Ngõ ra \`QD\` của từng tầng truyền xung sang \`CKA\` của tầng cao hơn (đơn vị -> chục -> trăm -> nghìn).
- Mỗi tầng kết nối với 1 IC \`74LS47\` và 1 LED 7 đoạn \`7SEG-COM-ANODE\`, cho dải đếm đầy đủ 10.000 sản phẩm từ \`0000\` đến \`9999\`.`,
    q6Body: () => `Xét 4 ngõ vào \`A, B, C, D\` như 4 cảm biến an toàn lắp trên cùng một thiết bị:
- Ngõ ra \`Y1\` là đèn cảnh báo mức 1: bật sáng (\`Y1 = 1\`) khi có ít nhất 2 cảm biến cùng báo động.
- Ngõ ra \`Y2\` là tín hiệu dừng máy khẩn cấp mức 2: kích hoạt (\`Y2 = 1\`) khi số cảm biến báo động lớn hơn số cảm biến bình thường (tức có 3 hoặc 4 cảm biến lên mức 1).

| Tổ hợp A B C D | Số cảm biến mức 1 | Cảnh báo Y1 | Dừng khẩn Y2 |
| :---: | :---: | :---: | :---: |
| 0000 | 0 | 0 | 0 |
| 0001, 0010, 0100, 1000 | 1 | 0 | 0 |
| 0011, 0101, 0110, 1001, 1010, 1100 | 2 | 1 | 0 |
| 0111, 1011, 1101, 1110 | 3 | 1 | 1 |
| 1111 | 4 | 1 | 1 |

(Khi trình bày chi tiết đủ 16 dòng từ \`0000\` đến \`1111\`, có đúng 11 dòng cho \`Y1 = 1\` và 5 dòng cho \`Y2 = 1\`.)

Sau khi rút gọn bằng bìa Karnaugh 4 biến:
- \`Y1 = AB + AC + AD + BC + BD + CD\`
- \`Y2 = ABC + ABD + ACD + BCD\`

Sơ đồ mô phỏng trên Proteus sử dụng tầng cổng AND và OR chuẩn xác, đảm bảo hệ thống cảnh báo hai cấp phản hồi ngay lập tức khi có tổ hợp cảm biến vượt ngưỡng.`,
    conclusion: (profile) =>
      `Gắn kết 6 yêu cầu tiểu luận Kỹ Thuật Số với các bài toán tự động hóa (hồ sơ ${profile.code}) giúp thấy rõ giá trị thực tế của từng mạch tổ hợp và mạch tuần tự. Toàn bộ bảng chân trị, mã VHDL và sơ đồ nối tầng Proteus đều sẵn sàng để triển khai thử nghiệm trên bo mạch thật.`,
  },
];

function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function selectUniquePerspective(
  seedKey: string,
  exclusions: ExclusionRecord[],
): PerspectivePack {
  const usedAngles = new Set(exclusions.map((e) => e.angleSummary.trim().toLowerCase()));
  const available = PERSPECTIVE_PACKS.filter(
    (pack) => !usedAngles.has(pack.angleSummary.trim().toLowerCase()),
  );

  const pool = available.length > 0 ? available : PERSPECTIVE_PACKS;
  const idx = stableHash(seedKey) % pool.length;
  return pool[idx];
}

function buildLocalReport(params: {
  fullName: string;
  identifier?: string;
  profile: PersonalityProfile;
  exclusions: ExclusionRecord[];
  submissionId: string;
}): GeneratedReportResult {
  const { fullName, identifier, profile, exclusions, submissionId } = params;
  const pack = selectUniquePerspective(`${fullName}:${profile.code}:${submissionId}`, exclusions);
  const title = pack.titleTemplate(fullName);
  const dateStr = new Date().toLocaleDateString("vi-VN");

  // Cá thể hóa phần ghi chú định hướng riêng theo 10 câu trả lời của từng người
  const personalizedSignals = profile.reportPreference.signals
    .map((signal, i) => `${i + 1}. ${signal}`)
    .join("\n");

  const rawMarkdown = `# ${title}

> **TRƯỜNG ĐẠI HỌC VĂN LANG — KHOA KỸ THUẬT CƠ - ĐIỆN VÀ MÁY TÍNH**  
> **Học phần:** Kỹ Thuật Số (71ELEC30083 — 3 tín chỉ) | **Lớp:** 71K30KTCD01  
> **Giảng viên hướng dẫn:** ThS. Lê Nguyễn Hoà Bình  
> **Sinh viên thực hiện:** ${fullName}${identifier ? ` | **MSSV / Định danh:** ${identifier}` : ""}  
> **Hồ sơ biên soạn cá nhân:** ${profile.code} (${profile.archetype}) | **Ngày lập:** ${dateStr}  
> *Quy chuẩn trình bày khi xuất Word: Font Times New Roman, cỡ chữ 13pt, đầy đủ bìa, mục lục, 6 nội dung và tài liệu tham khảo.*

## Lời mở đầu

${pack.intro(fullName, profile)}

Định hướng biên soạn riêng rút ra từ khảo sát của ${fullName}:
${personalizedSignals}

## Lời cảm ơn

${pack.thanks(fullName)}

## Mục lục

- ${pack.headings[0]}
- ${pack.headings[1]}
- ${pack.headings[2]}
- ${pack.headings[3]}
- ${pack.headings[4]}
- ${pack.headings[5]}
- Kết luận
- Tài liệu tham khảo

## ${pack.headings[0]}

${pack.q1Body()}

## ${pack.headings[1]}

${pack.q2Body()}

## ${pack.headings[2]}

${pack.q3Body()}

## ${pack.headings[3]}

${pack.q4Body()}

## ${pack.headings[4]}

${pack.q5Body()}

## ${pack.headings[5]}

${pack.q6Body()}

## Kết luận

${pack.conclusion(profile)}

## Tài liệu tham khảo

1. Lê Nguyễn Hoà Bình, *Đề thi kết thúc học phần và Rubric môn Kỹ Thuật Số (71ELEC30083)*, Khoa Kỹ thuật Cơ - Điện và Máy tính, Trường Đại học Văn Lang, 2026.
2. Thomas L. Floyd, *Digital Fundamentals* (11th Edition), Pearson Education, 2015.
3. M. Morris Mano & Michael D. Ciletti, *Digital Design: With an Introduction to the Verilog HDL, VHDL, and SystemVerilog* (6th Edition), Pearson, 2018.
4. Labcenter Electronics, *Proteus 8 Professional — ISIS Schematic Capture & VSM Simulation Reference Manual*.`;

  const audit = auditAndCleanProse(rawMarkdown);
  const similarityScore = computeMaxSimilarity(
    audit.cleanedText,
    exclusions.map((e) => e.contentMd),
  );

  return {
    topic: ASSIGNMENT_TOPIC,
    title,
    angleSummary: pack.angleSummary,
    headings: audit.headings,
    contentMd: audit.cleanedText,
    similarityScore,
    generationMode: "local-engine",
    updatedPreference: profile.reportPreference,
  };
}

function parseSplitReport(rawText: string, fallbackTitle: string): {
  title: string;
  angleSummary: string;
  contentMd: string;
} {
  const marker = "===CONTENT===";
  const idx = rawText.indexOf(marker);
  if (idx === -1) {
    return {
      title: fallbackTitle,
      angleSummary: "Báo cáo Kỹ Thuật Số được cá thể hóa theo hồ sơ tính cách riêng.",
      contentMd: rawText.trim(),
    };
  }

  const metaRaw = rawText.slice(0, idx).replace(/```json|```/g, "").trim();
  const contentMd = rawText.slice(idx + marker.length).trim();

  try {
    const parsed = JSON.parse(metaRaw) as { title?: string; angleSummary?: string };
    return {
      title: parsed.title?.trim() || fallbackTitle,
      angleSummary:
        parsed.angleSummary?.trim() || "Góc tiếp cận cá thể hóa theo hồ sơ tính cách.",
      contentMd,
    };
  } catch {
    return {
      title: fallbackTitle,
      angleSummary: "Góc tiếp cận cá thể hóa theo hồ sơ tính cách.",
      contentMd,
    };
  }
}

export async function generatePersonalizedReport(params: {
  fullName: string;
  identifier?: string;
  answers: QuizAnswer[];
  profile: PersonalityProfile;
  exclusions: ExclusionRecord[];
  submissionId: string;
}): Promise<GeneratedReportResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return buildLocalReport(params);
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const ai = new GoogleGenAI({ apiKey });

  // Bước 1: Dùng Prompt 1 tinh chỉnh phân tích "người dùng muốn làm báo cáo như thế nào"
  let updatedPreference = params.profile.reportPreference;
  try {
    const prefRes = await ai.models.generateContent({
      model,
      contents: buildPreferenceAnalysisPrompt(params.fullName, params.answers, params.profile),
      config: { temperature: 0.3 },
    });
    const prefText = (prefRes.text ?? "").replace(/```json|```/g, "").trim();
    const parsedPref = JSON.parse(prefText) as Partial<ReportPreference>;
    if (parsedPref.summary && parsedPref.structureStyle && parsedPref.toneStyle) {
      updatedPreference = {
        ...updatedPreference,
        structureStyle: parsedPref.structureStyle,
        toneStyle: parsedPref.toneStyle,
        evidenceStyle: parsedPref.evidenceStyle || updatedPreference.evidenceStyle,
        depthLevel: parsedPref.depthLevel || updatedPreference.depthLevel,
        focusPriority: parsedPref.focusPriority || updatedPreference.focusPriority,
        summary: parsedPref.summary,
      };
    }
  } catch {
    // Giữ nguyên kết quả phân tích xác định từ scoreQuiz nếu gọi bước 1 thất bại
  }

  const enrichedProfile: PersonalityProfile = {
    ...params.profile,
    reportPreference: updatedPreference,
  };

  // Bước 2: Dùng Prompt 2 sinh báo cáo độc lập + Humanizer + Similarity Gate (tối đa 1 lần viết lại)
  const existingContents = params.exclusions.map((e) => e.contentMd);
  const fallbackTitle = `Tiểu luận Kỹ Thuật Số cá nhân hóa — ${params.fullName}`;

  try {
    let rewriteReason: string | undefined;
    let bestResult: GeneratedReportResult | null = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      const prompt = buildUniqueReportPrompt({
        fullName: params.fullName,
        identifier: params.identifier,
        profile: enrichedProfile,
        exclusions: params.exclusions,
        rewriteReason,
      });

      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { temperature: attempt === 0 ? 0.8 : 0.95 },
      });

      const split = parseSplitReport(res.text ?? "", fallbackTitle);
      const audit = auditAndCleanProse(split.contentMd);
      const similarityScore = computeMaxSimilarity(audit.cleanedText, existingContents);
      const headings = audit.headings.length > 0 ? audit.headings : extractHeadings(split.contentMd);

      const candidate: GeneratedReportResult = {
        topic: ASSIGNMENT_TOPIC,
        title: split.title,
        angleSummary: split.angleSummary,
        headings,
        contentMd: audit.cleanedText,
        similarityScore,
        generationMode: "gemini",
        updatedPreference,
      };

      if (!bestResult || candidate.similarityScore < bestResult.similarityScore) {
        bestResult = candidate;
      }

      if (similarityScore <= 0.2 && audit.tellsFound.length <= 1 && audit.cleanedText.length > 600) {
        return candidate;
      }

      const reasons: string[] = [];
      if (similarityScore > 0.2) {
        reasons.push(`độ tương đồng ngôn từ đạt ${(similarityScore * 100).toFixed(1)}% (> 20%)`);
      }
      if (audit.tellsFound.length > 1) {
        reasons.push(`còn dấu hiệu văn phong AI: ${audit.tellsFound.join(", ")}`);
      }
      rewriteReason = reasons.join("; ");
    }

    if (bestResult && bestResult.contentMd.length > 300) {
      return bestResult;
    }
  } catch {
    // shortcut: fallback về động cơ nội bộ khi Gemini API lỗi mạng hoặc hết quota, nâng cấp khi có retry/queue
  }

  return buildLocalReport({
    ...params,
    profile: enrichedProfile,
  });
}
