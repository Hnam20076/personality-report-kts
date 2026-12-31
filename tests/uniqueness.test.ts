import assert from "node:assert/strict";
import test from "node:test";
import { auditAndCleanProse } from "../src/lib/humanizer";
import {
  buildUniqueClientReport,
  decodeShareToken,
  type StoredExclusion,
} from "../src/lib/local-report";
import { QUIZ_QUESTIONS, type QuizAnswer } from "../src/lib/quiz";

test("3 người dùng khác nhau nhận 3 báo cáo độc lập và giải mã link chia sẻ chính xác", () => {
  const users: Array<{ name: string; pick: "A" | "B" | "C" }> = [
    { name: "Nguyễn Minh Anh", pick: "A" },
    { name: "Trần Quốc Bảo", pick: "B" },
    { name: "Lê Hoàng Nam", pick: "C" },
  ];

  const exclusions: StoredExclusion[] = [];
  const titles = new Set<string>();
  const angles = new Set<string>();

  for (const user of users) {
    const answers: QuizAnswer[] = QUIZ_QUESTIONS.map((q) => ({
      questionId: q.id,
      optionId: user.pick,
    }));
    const report = buildUniqueClientReport({
      fullName: user.name,
      identifier: "71K30KTCD01",
      answers,
      exclusions,
    });

    assert.ok(!titles.has(report.title), "Tiêu đề báo cáo bị trùng");
    assert.ok(!angles.has(report.angleSummary), "Góc tiếp cận báo cáo bị trùng");
    assert.ok(
      report.similarityScore < 0.25,
      `Độ tương đồng ngôn từ quá cao: ${report.similarityScore}`,
    );

    const audit = auditAndCleanProse(report.contentMd);
    assert.equal(audit.tellsFound.length, 0, `Phát hiện dấu hiệu AI: ${audit.tellsFound.join(", ")}`);

    // Kiểm tra round-trip shareable URL token cho GitHub Pages
    const decoded = decodeShareToken(report.shareToken);
    assert.ok(decoded, "Không giải mã được shareToken");
    assert.equal(decoded.fullName, user.name);
    assert.equal(decoded.title, report.title);
    assert.equal(decoded.answers.length, QUIZ_QUESTIONS.length);

    titles.add(report.title);
    angles.add(report.angleSummary);
    exclusions.push({
      title: report.title,
      angleSummary: report.angleSummary,
      contentMd: report.contentMd,
    });
  }
});
