import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
  type FileChild,
} from "docx";
import type { ClientReportRecord } from "./local-report";

const FONT_NAME = "Times New Roman";
const BODY_SIZE = 26; // 13pt theo quy chuẩn đề bài 71ELEC30083 (half-points)

function parseInlineRuns(text: string, size = BODY_SIZE): TextRun[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => {
      if (part.startsWith("`") && part.endsWith("`")) {
        return new TextRun({
          text: part.slice(1, -1),
          font: "Consolas",
          size: 22, // 11pt cho ký hiệu/code inline
        });
      }
      if (part.startsWith("**") && part.endsWith("**")) {
        return new TextRun({
          text: part.slice(2, -2),
          font: FONT_NAME,
          size,
          bold: true,
        });
      }
      if (part.startsWith("*") && part.endsWith("*")) {
        return new TextRun({
          text: part.slice(1, -1),
          font: FONT_NAME,
          size,
          italics: true,
        });
      }
      return new TextRun({
        text: part,
        font: FONT_NAME,
        size,
      });
    });
}

function buildCoverPage(report: ClientReportRecord): FileChild[] {
  const now = new Date(report.createdAt);
  const dateLine = `TP. Hồ Chí Minh, ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`;

  const infoRows: Array<[string, string]> = [
    ["Học phần:", "Kỹ Thuật Số (71ELEC30083 — 3 tín chỉ)"],
    ["Mã lớp học phần:", "71K30KTCD01"],
    ["Giảng viên hướng dẫn:", "ThS. Lê Nguyễn Hoà Bình"],
    ["Sinh viên thực hiện:", report.fullName],
    ["MSSV / Định danh:", report.identifier || "Theo danh sách lớp"],
    ["Hồ sơ khảo sát:", `${report.profile.code} — ${report.profile.archetype}`],
  ];

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({
          text: "TRƯỜNG ĐẠI HỌC VĂN LANG",
          font: FONT_NAME,
          size: 28,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 600 },
      children: [
        new TextRun({
          text: "KHOA KỸ THUẬT CƠ - ĐIỆN VÀ MÁY TÍNH",
          font: FONT_NAME,
          size: 26,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 400, after: 200 },
      children: [
        new TextRun({
          text: "BÁO CÁO TIỂU LUẬN KẾT THÚC HỌC PHẦN",
          font: FONT_NAME,
          size: 36,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: "MÔN: KỸ THUẬT SỐ",
          font: FONT_NAME,
          size: 32,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 500 },
      children: [
        new TextRun({
          text: report.title,
          font: FONT_NAME,
          size: 26,
          italics: true,
        }),
      ],
    }),
    new Table({
      width: { size: 88, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.CENTER,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" },
        left: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" },
        right: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" },
        insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      },
      rows: infoRows.map(
        ([label, value]) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: 36, type: WidthType.PERCENTAGE },
                margins: { top: 100, bottom: 100, left: 160, right: 120 },
                shading: { type: ShadingType.CLEAR, fill: "F8FAFC" },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: label, font: FONT_NAME, size: BODY_SIZE, bold: true })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 64, type: WidthType.PERCENTAGE },
                margins: { top: 100, bottom: 100, left: 140, right: 140 },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: value, font: FONT_NAME, size: BODY_SIZE })],
                  }),
                ],
              }),
            ],
          }),
      ),
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 700, after: 120 },
      children: [
        new TextRun({
          text: `Định hướng cá nhân hóa: ${report.profile.reportPreference.focusPriority}`,
          font: FONT_NAME,
          size: 22,
          italics: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 500 },
      children: [
        new TextRun({
          text: dateLine,
          font: FONT_NAME,
          size: BODY_SIZE,
          bold: true,
        }),
      ],
    }),
  ];
}

function buildTocPage(): FileChild[] {
  return [
    new Paragraph({
      pageBreakBefore: true,
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 240 },
      children: [
        new TextRun({
          text: "MỤC LỤC",
          font: FONT_NAME,
          size: 30,
          bold: true,
        }),
      ],
    }),
    new TableOfContents("Mục lục tự động", {
      hyperlink: true,
      headingStyleRange: "1-3",
    }),
    new Paragraph({
      spacing: { before: 160, after: 120 },
      children: [
        new TextRun({
          text: "Lưu ý: Khi mở lần đầu trong Microsoft Word, chọn Yes để tự động cập nhật số trang mục lục (hoặc bấm chuột phải vào Mục lục -> Update Field).",
          font: FONT_NAME,
          size: 22,
          italics: true,
        }),
      ],
    }),
  ];
}

function parseMarkdownToDocxChildren(markdown: string): FileChild[] {
  const lines = markdown.split(/\r?\n/);
  const children: FileChild[] = [];
  let i = 0;
  let skippingManualToc = false;
  let isFirstSection = true;

  while (i < lines.length) {
    const line = lines[i];

    // Bỏ tiêu đề H1 và khối metadata đầu (đã đưa lên Trang bìa chuẩn)
    if (line.startsWith("# ")) {
      i += 1;
      continue;
    }
    if (line.trim().startsWith(">")) {
      while (i < lines.length && lines[i].trim().startsWith(">")) i += 1;
      continue;
    }

    // Bỏ mục lục text thủ công vì đã có TableOfContents tự động chuẩn Word
    if (line.trim().toLowerCase() === "## mục lục") {
      skippingManualToc = true;
      i += 1;
      continue;
    }
    if (skippingManualToc) {
      if (line.startsWith("## ")) {
        skippingManualToc = false;
      } else {
        i += 1;
        continue;
      }
    }

    // Khối code VHDL
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
            left: { style: BorderStyle.SINGLE, size: 12, color: "1D4ED8" },
            right: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
          },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  shading: { type: ShadingType.CLEAR, fill: "F8FAFC" },
                  margins: { top: 100, bottom: 100, left: 160, right: 160 },
                  children: codeLines.map(
                    (codeLine) =>
                      new Paragraph({
                        spacing: { before: 0, after: 40, line: 240 },
                        children: [
                          new TextRun({
                            text: codeLine || " ",
                            font: "Consolas",
                            size: 20, // 10pt cho mã nguồn
                          }),
                        ],
                      }),
                  ),
                }),
              ],
            }),
          ],
        }),
      );
      children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
      continue;
    }

    // Bảng sự thật / bảng so sánh Markdown
    if (line.trim().startsWith("|") && i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
      const rawRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cells = lines[i]
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
        rawRows.push(cells);
        i += 1;
      }

      const header = rawRows[0] ?? [];
      const body = rawRows.slice(2);
      const colCount = Math.max(header.length, 1);

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 6, color: "64748B" },
            bottom: { style: BorderStyle.SINGLE, size: 6, color: "64748B" },
            left: { style: BorderStyle.SINGLE, size: 6, color: "64748B" },
            right: { style: BorderStyle.SINGLE, size: 6, color: "64748B" },
            insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
            insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
          },
          rows: [
            new TableRow({
              tableHeader: true,
              children: header.map(
                (cell) =>
                  new TableCell({
                    width: { size: Math.floor(100 / colCount), type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: "E2E8F0" },
                    margins: { top: 70, bottom: 70, left: 90, right: 90 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({ text: cell, font: FONT_NAME, size: 22, bold: true }),
                        ],
                      }),
                    ],
                  }),
              ),
            }),
            ...body.map(
              (row) =>
                new TableRow({
                  children: Array.from({ length: colCount }, (_, cIdx) => {
                    const cellText = row[cIdx] ?? "";
                    const isCompact = cellText.length <= 14;
                    return new TableCell({
                      margins: { top: 60, bottom: 60, left: 90, right: 90 },
                      children: [
                        new Paragraph({
                          alignment: isCompact ? AlignmentType.CENTER : AlignmentType.LEFT,
                          children: parseInlineRuns(cellText, 22),
                        }),
                      ],
                    });
                  }),
                }),
            ),
          ],
        }),
      );
      children.push(new Paragraph({ spacing: { after: 140 }, children: [] }));
      continue;
    }

    // Heading 1 (## ) -> Tự động đưa vào Mục lục Word
    if (line.startsWith("## ")) {
      const headingText = line.slice(3).trim();
      const shouldBreak =
        isFirstSection ||
        headingText.toLowerCase().includes("lời cảm ơn") ||
        headingText.startsWith("1.") ||
        headingText.toLowerCase().includes("tài liệu tham khảo");
      isFirstSection = false;

      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          pageBreakBefore: shouldBreak,
          spacing: { before: 240, after: 140 },
          children: [
            new TextRun({
              text: headingText,
              font: FONT_NAME,
              size: 28, // 14pt đậm
              bold: true,
              color: "0F172A",
            }),
          ],
        }),
      );
      i += 1;
      continue;
    }

    // Heading 2 (### )
    if (line.startsWith("### ")) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 180, after: 100 },
          children: [
            new TextRun({
              text: line.slice(4).trim(),
              font: FONT_NAME,
              size: BODY_SIZE,
              bold: true,
              color: "1E293B",
            }),
          ],
        }),
      );
      i += 1;
      continue;
    }

    // Danh sách gạch đầu dòng
    if (/^\s*[-*]\s+/.test(line)) {
      const text = line.replace(/^\s*[-*]\s+/, "").trim();
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 80, line: 312 },
          children: parseInlineRuns(text),
        }),
      );
      i += 1;
      continue;
    }

    // Danh sách đánh số
    if (/^\s*\d+\.\s+/.test(line)) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { left: 360 },
          spacing: { after: 80, line: 312 },
          children: parseInlineRuns(line.trim()),
        }),
      );
      i += 1;
      continue;
    }

    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Đoạn văn thường
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].startsWith("#") &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith(">") &&
      !lines[i].trim().startsWith("|") &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    children.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 120, line: 312 }, // ~1.3 line spacing chuẩn tiểu luận
        children: parseInlineRuns(paraLines.join(" ")),
      }),
    );
  }

  return children;
}

export function buildReportDocument(report: ClientReportRecord): Document {
  return new Document({
    features: {
      updateFields: true,
    },
    creator: report.fullName,
    title: report.title,
    description: report.angleSummary,
    styles: {
      default: {
        document: {
          run: {
            font: FONT_NAME,
            size: BODY_SIZE,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          titlePage: true,
          page: {
            margin: {
              top: 1134,    // 2 cm
              bottom: 1134, // 2 cm
              left: 1701,   // 3 cm (chuẩn đóng gáy báo cáo ĐH)
              right: 1134,  // 2 cm
            },
          },
        },
        footers: {
          first: new Footer({ children: [] }),
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: "Trang ", font: FONT_NAME, size: 22 }),
                  new TextRun({ children: [PageNumber.CURRENT], font: FONT_NAME, size: 22 }),
                ],
              }),
            ],
          }),
        },
        children: [
          ...buildCoverPage(report),
          ...buildTocPage(),
          ...parseMarkdownToDocxChildren(report.contentMd),
        ],
      },
    ],
  });
}

export async function generateReportDocxBlob(report: ClientReportRecord): Promise<Blob> {
  const doc = buildReportDocument(report);
  return Packer.toBlob(doc);
}

export async function generateReportDocxBuffer(report: ClientReportRecord): Promise<Buffer> {
  const doc = buildReportDocument(report);
  return Packer.toBuffer(doc);
}
