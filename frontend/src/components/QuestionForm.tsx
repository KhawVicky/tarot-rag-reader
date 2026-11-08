import { ArrowRight, Loader2 } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";

import { validateQuestion } from "../validation";

interface QuestionFormProps {
  question: string;
  onQuestionChange: (question: string) => void;
  onSubmit: (question: string) => void;
  onAttempt?: () => void;
  loading: boolean;
  description: string;
}

export default function QuestionForm({ question, onQuestionChange, onSubmit, onAttempt, loading, description }: QuestionFormProps) {
  const [questionError, setQuestionError] = useState("");
  const questionRef = useRef<HTMLTextAreaElement>(null);
  const errorId = useId();

  function submit(event: FormEvent) {
    event.preventDefault();
    onAttempt?.();
    const message = validateQuestion(question);
    setQuestionError(message);
    if (message) {
      questionRef.current?.focus();
      return;
    }
    onSubmit(question.trim());
  }

  return (
    <form className="draw-question-panel" noValidate onSubmit={submit}>
      <div>
        <p className="section-kicker">直接提问</p>
        <h3 className="font-display text-2xl text-paleGold">直接提问</h3>
        <p className="mt-2 text-sm leading-6 text-[#d8cbbb]">{description}</p>
      </div>
      <div>
        <textarea
          aria-describedby={questionError ? errorId : undefined}
          aria-invalid={Boolean(questionError)}
          aria-label="问题"
          className={`text-input min-h-28 resize-y ${questionError ? "text-input-invalid" : ""}`}
          placeholder="例如：这段感情未来如何？"
          ref={questionRef}
          required
          value={question}
          onChange={(event) => {
            const value = event.target.value;
            onQuestionChange(value);
            if (questionError) setQuestionError(validateQuestion(value));
          }}
        />
        {questionError ? <p className="field-error" id={errorId} role="alert">{questionError}</p> : null}
      </div>
      <button className="gold-button justify-center self-start" disabled={loading} type="submit">
        {loading ? <Loader2 className="animate-spin" size={18} /> : null}
        {loading ? "正在占卜…" : "开始占卜"}
        {!loading ? <ArrowRight size={18} /> : null}
      </button>
    </form>
  );
}
