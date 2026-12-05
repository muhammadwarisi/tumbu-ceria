-- AlterTable
ALTER TABLE "content_views" ADD COLUMN     "last_viewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "seen" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "view_count" INTEGER NOT NULL DEFAULT 0;

-- Backfill data lama: baris ContentView sebelumnya berarti sudah pernah dibaca.
UPDATE "content_views"
SET "seen" = true,
    "view_count" = 1,
    "last_viewed_at" = "seen_at";


-- CreateTable
CREATE TABLE "content_questions" (
    "id" UUID NOT NULL,
    "content_id" UUID NOT NULL,
    "question_text" TEXT NOT NULL,
    "options_json" TEXT NOT NULL DEFAULT '[]',
    "required" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_answers" (
    "id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "answer" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kpsp_assessments" (
    "id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "score" INTEGER NOT NULL,
    "assessed_by_id" UUID NOT NULL,
    "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kpsp_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "screen_time_questions" (
    "id" UUID NOT NULL,
    "week" INTEGER NOT NULL,
    "question_text" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 1,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "screen_time_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "screen_time_answers" (
    "id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "hours" DOUBLE PRECISION NOT NULL,
    "answered_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "screen_time_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "content_questions_content_id_idx" ON "content_questions"("content_id");

-- CreateIndex
CREATE INDEX "content_answers_user_id_idx" ON "content_answers"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "content_answers_question_id_user_id_key" ON "content_answers"("question_id", "user_id");

-- CreateIndex
CREATE INDEX "kpsp_assessments_child_id_published_at_idx" ON "kpsp_assessments"("child_id", "published_at");

-- CreateIndex
CREATE INDEX "screen_time_questions_week_active_idx" ON "screen_time_questions"("week", "active");

-- CreateIndex
CREATE INDEX "screen_time_questions_sort_order_idx" ON "screen_time_questions"("sort_order");

-- CreateIndex
CREATE INDEX "screen_time_answers_child_id_idx" ON "screen_time_answers"("child_id");

-- CreateIndex
CREATE UNIQUE INDEX "screen_time_answers_question_id_child_id_key" ON "screen_time_answers"("question_id", "child_id");

-- AddForeignKey
ALTER TABLE "content_questions" ADD CONSTRAINT "content_questions_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "education_contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_answers" ADD CONSTRAINT "content_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "content_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_answers" ADD CONSTRAINT "content_answers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kpsp_assessments" ADD CONSTRAINT "kpsp_assessments_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kpsp_assessments" ADD CONSTRAINT "kpsp_assessments_assessed_by_id_fkey" FOREIGN KEY ("assessed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "screen_time_answers" ADD CONSTRAINT "screen_time_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "screen_time_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "screen_time_answers" ADD CONSTRAINT "screen_time_answers_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "screen_time_answers" ADD CONSTRAINT "screen_time_answers_answered_by_id_fkey" FOREIGN KEY ("answered_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
