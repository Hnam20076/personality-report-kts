import assert from "node:assert/strict";
import test from "node:test";
import { QUIZ_QUESTIONS, scoreQuiz, type QuizAnswer } from "../src/lib/quiz";

test("QUIZ_QUESTIONS có đủ 10 câu hỏi và mỗi câu có 4 lựa chọn", () => {
  assert.equal(QUIZ_QUESTIONS.length, 10);
  for (const q of QUIZ_QUESTIONS) {
    assert.equal(q.options.length, 4);
  }
});

test("scoreQuiz phân loại đúng 2 hồ sơ tính cách đối lập nhau", () => {
  const analyticalAnswers: QuizAnswer[] = QUIZ_QUESTIONS.map((q) => ({
    questionId: q.id,
    optionId: "A",
  }));
  const narrativeAnswers: QuizAnswer[] = QUIZ_QUESTIONS.map((q) => ({
    questionId: q.id,
    optionId: "B",
  }));

  const p1 = scoreQuiz(analyticalAnswers);
  const p2 = scoreQuiz(narrativeAnswers);

  assert.equal(p1.code.length, 4);
  assert.equal(p2.code.length, 4);
  assert.notEqual(p1.code, p2.code);
  assert.ok(p1.scores.analytical > p2.scores.analytical);
  assert.ok(p1.reportPreference.summary.length > 30);
  assert.ok(p1.reportPreference.signals.length > 0);
});
