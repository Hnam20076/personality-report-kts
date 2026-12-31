import { QuizClient } from "@/components/QuizClient";
import { QUIZ_QUESTIONS } from "@/lib/quiz";

export const metadata = {
  title: "Bài trắc nghiệm tính cách · Khảo sát Kỹ Thuật Số",
};

export default function QuizPage() {
  return (
    <div className="py-2">
      <QuizClient questions={QUIZ_QUESTIONS} />
    </div>
  );
}
