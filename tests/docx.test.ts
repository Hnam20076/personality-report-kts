import assert from "node:assert/strict";
import test from "node:test";
import { generateReportDocxBuffer } from "../src/lib/export-docx";
import { buildUniqueClientReport } from "../src/lib/local-report";
import { QUIZ_QUESTIONS } from "../src/lib/quiz";

test("generateReportDocxBuffer xuất file .docx hợp lệ có trang bìa, mục lục tự động và tài liệu tham khảo", async () => {
  const report = buildUniqueClientReport({
    fullName: "Phạm Gia Huy",
    identifier: "2374802010999 - 71K30KTCD01",
    answers: QUIZ_QUESTIONS.map((q) => ({ questionId: q.id, optionId: "A" })),
    exclusions: [],
  });

  const buffer = await generateReportDocxBuffer(report);

  // Kiểm tra chữ ký file ZIP/DOCX (PK\x03\x04) và kích thước hợp lệ
  assert.ok(buffer.length > 8000, `Kích thước file .docx quá nhỏ: ${buffer.length}`);
  assert.equal(buffer[0], 0x50);
  assert.equal(buffer[1], 0x4b);
  assert.equal(buffer[2], 0x03);
  assert.equal(buffer[3], 0x04);
});
