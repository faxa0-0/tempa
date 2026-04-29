-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('mcq', 'request_builder');

-- AlterEnum
ALTER TYPE "Track" ADD VALUE 'QA';

-- AlterTable
ALTER TABLE "answers" ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "questions" ADD COLUMN     "expected_method" TEXT,
ADD COLUMN     "expected_status" INTEGER,
ADD COLUMN     "required_body" JSONB,
ADD COLUMN     "required_headers" JSONB,
ADD COLUMN     "response_body_match" JSONB,
ADD COLUMN     "target_url" TEXT,
ADD COLUMN     "type" "QuestionType" NOT NULL DEFAULT 'mcq',
ALTER COLUMN "correct_idx" DROP NOT NULL;

-- AlterTable
ALTER TABLE "test_config" ADD COLUMN     "pool_qa" INTEGER NOT NULL DEFAULT 3;

-- CreateTable
CREATE TABLE "request_attempts" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "method" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "headers" JSONB,
    "body" JSONB,
    "response_status" INTEGER,
    "response_body" JSONB,
    "is_correct" BOOLEAN NOT NULL DEFAULT false,
    "error_details" TEXT,
    "attempted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "request_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "request_attempts_session_id_question_id_idx" ON "request_attempts"("session_id", "question_id");

-- AddForeignKey
ALTER TABLE "request_attempts" ADD CONSTRAINT "request_attempts_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "test_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "request_attempts" ADD CONSTRAINT "request_attempts_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
