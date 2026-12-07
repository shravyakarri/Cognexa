import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ContextResolver } from '../modules/assistant/interfaces/assistant.interfaces';

@Injectable()
export class CognexaContextResolver implements ContextResolver {
  constructor(private readonly prisma: PrismaService) {}

  async resolveContext(
    input: Record<string, unknown>,
  ): Promise<Record<string, unknown> | undefined> {
    const rawContext = input.questionContext;
    if (
      typeof rawContext !== 'object' ||
      rawContext === null ||
      Array.isArray(rawContext)
    ) {
      return undefined;
    }

    const qc = rawContext as {
      stem?: string;
      studentAnswer?: string;
      questionId?: string;
    };

    let correctAnswer: string | undefined;
    if (input.mode === 'hint' && qc.questionId) {
      const q = await this.prisma.question.findUnique({
        where: { id: qc.questionId },
        include: { options: true },
      });
      if (q) {
        if (q.type === 'NAT' && q.natMin !== null) {
          correctAnswer = String(q.natMin);
        } else {
          correctAnswer = q.options
            .filter((o) => o.isCorrect)
            .map((o) => o.label)
            .join(',');
        }
      }
    }

    return {
      stem: qc.stem,
      student_answer: qc.studentAnswer,
      correct_answer: correctAnswer,
    };
  }
}
