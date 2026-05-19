export interface PendingUserQuestion {
  questionId: string;
  toolCallId: string;
  question: string;
  options?: string[];
}

type Resolver = (answer: string, cancelled: boolean) => void;

export class QuestionEngine {
  private pending?: PendingUserQuestion;
  private resolver?: Resolver;

  async request(question: PendingUserQuestion): Promise<{
    answer: string;
    cancelled: boolean;
  }> {
    return new Promise((resolve) => {
      this.pending = question;
      this.resolver = (answer, cancelled) => resolve({ answer, cancelled });
    });
  }

  resolve(
    questionId: string,
    answer: string,
    cancelled = false,
  ): boolean {
    if (!this.pending || this.pending.questionId !== questionId) {
      return false;
    }
    this.resolver?.(answer, cancelled);
    this.pending = undefined;
    this.resolver = undefined;
    return true;
  }

  getPending(): PendingUserQuestion | undefined {
    return this.pending;
  }
}

export function parseAskUserArgs(args: unknown): {
  question: string;
  options?: string[];
} {
  const record =
    args && typeof args === "object"
      ? (args as Record<string, unknown>)
      : {};
  const question = String(
    record.question ?? record.message ?? record.prompt ?? "Your answer:",
  );
  const rawOptions = record.options;
  const options = Array.isArray(rawOptions)
    ? rawOptions.map((o) => String(o))
    : undefined;
  return { question, options };
}
