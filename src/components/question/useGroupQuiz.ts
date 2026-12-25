import { errorMessage } from "@/components/kit";
import { questionService } from "@/services/question.service";
import { useToastStore } from "@/stores/useToastStore";
import type { GradeResult, PracticeAnswer, PublicQuestion } from "@/types/question";
import { useState } from "react";
import { isAnswered } from "./AnswerInput";

/** Làm và nộp một nhóm câu hỏi của bài nghe hoặc bài đọc. */
export function useGroupQuiz(questions: PublicQuestion[]) {
  const toast = useToastStore((s) => s.addToast);
  const [answers, setAnswers] = useState<Record<string, PracticeAnswer>>({});
  const [results, setResults] = useState<Record<string, GradeResult> | null>(null);
  const [busy, setBusy] = useState(false);
  const done = questions.filter((q) => isAnswered(q, answers[q.id])).length;
  const submit = async () => {
    setBusy(true);
    try {
      const list = await Promise.all(
        questions.map((q) => questionService.grade({ questionId: q.id, questionVersionId: q.currentVersionId, answerJson: answers[q.id] ?? {} })),
      );
      setResults(Object.fromEntries(list.map((r, i) => [questions[i].id, r])));
      return true;
    } catch (e) {
      toast(errorMessage(e, "Chưa nộp được bài. Câu trả lời của bạn vẫn còn, thử lại nhé."), "error");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return {
    answers,
    set: (id: string, a: PracticeAnswer) => setAnswers((s) => ({ ...s, [id]: a })),
    results,
    right: results ? Object.values(results).filter((r) => r.isCorrect).length : 0,
    done,
    busy,
    submit,
    reset: () => {
      setAnswers({});
      setResults(null);
    },
  };
}
