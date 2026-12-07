-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('MCQ', 'MSQ', 'NAT');

-- CreateEnum
CREATE TYPE "QuizKind" AS ENUM ('TOPIC_QUIZ', 'MOCK_TEST', 'PYQ_SET');

-- CreateEnum
CREATE TYPE "AttemptStatus" AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'EXPIRED');

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "marks" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "natMax" DECIMAL(65,30),
ADD COLUMN     "natMin" DECIMAL(65,30),
ADD COLUMN     "type" "QuestionType" NOT NULL DEFAULT 'MCQ';

-- AlterTable
ALTER TABLE "Quiz" ADD COLUMN     "durationMinutes" INTEGER,
ADD COLUMN     "kind" "QuizKind" NOT NULL DEFAULT 'TOPIC_QUIZ',
ADD COLUMN     "totalMarks" INTEGER;

-- AlterTable
ALTER TABLE "QuizAttempt" ADD COLUMN     "expiresAt" TIMESTAMP(3),
ADD COLUMN     "scoreMarks" DECIMAL(65,30),
ADD COLUMN     "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
ADD COLUMN     "submittedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "QuizAttemptAnswer" ADD COLUMN     "markedForReview" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "marksAwarded" DECIMAL(65,30),
ADD COLUMN     "numericAnswer" DECIMAL(65,30),
ADD COLUMN     "selectedOptions" JSONB,
ADD COLUMN     "timeSpentSeconds" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "QuizQuestion" ADD COLUMN     "section" TEXT;
