-- Screen Time: simpan durasi dalam menit (bilangan bulat).
ALTER TABLE "screen_time_answers" RENAME COLUMN "hours" TO "minutes";
ALTER TABLE "screen_time_answers"
  ALTER COLUMN "minutes" TYPE INTEGER
  USING ROUND("minutes" * 60)::integer;

-- KPSP: penilaian pertama dan kedua per anak.
ALTER TABLE "kpsp_assessments" ADD COLUMN "assessment_number" INTEGER;

WITH ranked AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "child_id"
      ORDER BY "published_at" ASC, "created_at" ASC, "id" ASC
    ) AS rn
  FROM "kpsp_assessments"
)
UPDATE "kpsp_assessments" AS assessment
SET "assessment_number" = ranked.rn
FROM ranked
WHERE assessment."id" = ranked."id";

ALTER TABLE "kpsp_assessments" ALTER COLUMN "assessment_number" SET NOT NULL;
CREATE UNIQUE INDEX "kpsp_assessments_child_id_assessment_number_key"
  ON "kpsp_assessments"("child_id", "assessment_number");
