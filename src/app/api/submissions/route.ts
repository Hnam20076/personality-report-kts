import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getRecentReportExclusions, saveSubmissionAndReport } from "@/lib/db";
import { QUIZ_QUESTIONS, scoreQuiz } from "@/lib/quiz";
import { generatePersonalizedReport } from "@/lib/report-engine";

// Rate limit tối giản theo IP trong bộ nhớ: tối đa 12 lần nộp / 10 phút
// shortcut: lưu trong RAM theo instance, nâng cấp lên Redis/Upstash nếu lưu lượng public lớn
const rateBucket = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const entry = rateBucket.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

const VALID_QUESTION_IDS = new Set(QUIZ_QUESTIONS.map((q) => q.id));

const SubmissionSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập đầy đủ họ và tên.")
    .max(100, "Họ tên không vượt quá 100 ký tự.")
    .refine(
      (val) => val.split(/\s+/).filter(Boolean).length >= 2,
      "Vui lòng nhập rõ cả họ và tên (tối thiểu 2 từ).",
    ),
  identifier: z
    .string()
    .trim()
    .max(60, "MSSV / Định danh tối đa 60 ký tự.")
    .optional()
    .or(z.literal("")),
  answers: z
    .array(
      z.object({
        questionId: z.string().refine((id) => VALID_QUESTION_IDS.has(id), "Mã câu hỏi không hợp lệ."),
        optionId: z.enum(["A", "B", "C", "D"]),
      }),
    )
    .length(QUIZ_QUESTIONS.length, `Vui lòng hoàn thành đủ ${QUIZ_QUESTIONS.length} câu hỏi.`),
});

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Bạn gửi quá nhiều yêu cầu trong thời gian ngắn. Vui lòng thử lại sau ít phút." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không phải JSON hợp lệ." }, { status: 400 });
  }

  const parsed = SubmissionSchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message || "Dữ liệu đầu vào không hợp lệ.";
    return NextResponse.json({ error: firstError }, { status: 400 });
  }

  const { fullName, identifier, answers } = parsed.data;
  const uniqueQuestionCount = new Set(answers.map((a) => a.questionId)).size;
  if (uniqueQuestionCount !== QUIZ_QUESTIONS.length) {
    return NextResponse.json(
      { error: "Danh sách câu trả lời bị trùng lặp hoặc thiếu câu hỏi." },
      { status: 400 },
    );
  }

  try {
    const profile = scoreQuiz(answers);
    const exclusions = await getRecentReportExclusions(30);
    const respondentId = randomUUID();
    const submissionId = randomUUID();
    const reportId = randomUUID();

    const generated = await generatePersonalizedReport({
      fullName,
      identifier: identifier || undefined,
      answers,
      profile,
      exclusions,
      submissionId,
    });

    const finalProfile = {
      ...profile,
      reportPreference: generated.updatedPreference,
    };

    await saveSubmissionAndReport({
      respondentId,
      fullName,
      identifier: identifier || undefined,
      submissionId,
      answers,
      profile: finalProfile,
      reportId,
      topic: generated.topic,
      title: generated.title,
      angleSummary: generated.angleSummary,
      headings: generated.headings,
      contentMd: generated.contentMd,
      similarityScore: generated.similarityScore,
      generationMode: generated.generationMode,
    });

    return NextResponse.json(
      {
        reportId,
        title: generated.title,
        personalityCode: finalProfile.code,
        archetype: finalProfile.archetype,
        similarityScore: generated.similarityScore,
        generationMode: generated.generationMode,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to process submission:", error);
    return NextResponse.json(
      { error: "Không thể lưu khảo sát hoặc tạo báo cáo lúc này. Vui lòng thử lại." },
      { status: 500 },
    );
  }
}
