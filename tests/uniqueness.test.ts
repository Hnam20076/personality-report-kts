import assert from "node:assert/strict";
import test from "node:test";
import type { ExclusionRecord } from "../src/lib/db";
import { auditAndCleanProse } from "../src/lib/humanizer";
import { QUIZ_QUESTIONS, scoreQuiz, type QuizAnswer } from "../src/lib/quiz";
import { generatePersonalizedReport } from "../src/lib/report-engine";

test("3 người dùng khác nhau nhận 3 báo cáo độc lập không trùng tiêu đề và góc tiếp cận", async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    const users: Array<{ name: string; pick: "A" | "B" | "C" }> = [
      { name: "Nguyễn Minh Anh", pick: "A" },
      { name: "Trần Quốc Bảo", pick: "B" },
      { name: "Lê Hoàng Nam", pick: "C" },
    ];

    const exclusions: ExclusionRecord[] = [];
    const titles = new Set<string>();
    const angles = new Set<string>();

    for (let i = 0; i < users.length; i++) {
      const answers: QuizAnswer[] = QUIZ_QUESTIONS.map((q) => ({
        questionId: q.id,
        optionId: users[i].pick,
      }));
      const profile = scoreQuiz(answers);
      const report = await generatePersonalizedReport({
        fullName: users[i].name,
        answers,
        profile,
        exclusions,
        submissionId: `sub-${i}`,
      });

      assert.ok(!titles.has(report.title), "Tiêu đề báo cáo bị trùng");
      assert.ok(!angles.has(report.angleSummary), "Góc tiếp cận báo cáo bị trùng");
      assert.ok(
        report.similarityScore < 0.25,
        `Độ tương đồng ngôn từ quá cao: ${report.similarityScore}`,
      );

      const audit = auditAndCleanProse(report.contentMd);
      assert.equal(audit.tellsFound.length, 0, `Phát hiện dấu hiệu AI: ${audit.tellsFound.join(", ")}`);

      titles.add(report.title);
      angles.add(report.angleSummary);
      exclusions.push({
        id: `rep-${i}`,
        title: report.title,
        angleSummary: report.angleSummary,
        headings: report.headings,
        contentMd: report.contentMd,
      });
    }
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});
