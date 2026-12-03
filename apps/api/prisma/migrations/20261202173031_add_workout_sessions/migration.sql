-- CreateEnum
CREATE TYPE "RecordType" AS ENUM ('MAX_WEIGHT_AT_REPS', 'BEST_E1RM', 'BEST_SESSION_VOLUME');

-- CreateTable
CREATE TABLE "workout_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "notes" VARCHAR(2000) NOT NULL DEFAULT '',
    "template_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "workout_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "set_logs" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "exercise_id" UUID NOT NULL,
    "exercise_position" SMALLINT NOT NULL,
    "set_number" SMALLINT NOT NULL,
    "weight_kg" DECIMAL(6,2) NOT NULL,
    "reps" SMALLINT NOT NULL,
    "rpe" DECIMAL(3,1),
    "is_warmup" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "set_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personal_records" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "exercise_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "set_log_id" UUID,
    "type" "RecordType" NOT NULL,
    "reps" SMALLINT,
    "value" DECIMAL(10,2) NOT NULL,
    "previous_value" DECIMAL(10,2),
    "achieved_at" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "personal_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "workout_sessions_user_id_date_id_idx" ON "workout_sessions"("user_id", "date", "id");

-- CreateIndex
CREATE INDEX "workout_sessions_template_id_idx" ON "workout_sessions"("template_id");

-- CreateIndex
CREATE INDEX "set_logs_exercise_id_idx" ON "set_logs"("exercise_id");

-- CreateIndex
CREATE UNIQUE INDEX "set_logs_session_id_exercise_id_set_number_key" ON "set_logs"("session_id", "exercise_id", "set_number");

-- CreateIndex
CREATE INDEX "personal_records_user_id_exercise_id_achieved_at_idx" ON "personal_records"("user_id", "exercise_id", "achieved_at");

-- CreateIndex
CREATE INDEX "personal_records_user_id_achieved_at_idx" ON "personal_records"("user_id", "achieved_at");

-- CreateIndex
CREATE INDEX "personal_records_exercise_id_idx" ON "personal_records"("exercise_id");

-- CreateIndex
CREATE INDEX "personal_records_session_id_idx" ON "personal_records"("session_id");

-- CreateIndex
CREATE INDEX "personal_records_set_log_id_idx" ON "personal_records"("set_log_id");

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "workout_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "set_logs" ADD CONSTRAINT "set_logs_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "workout_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "set_logs" ADD CONSTRAINT "set_logs_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "workout_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_set_log_id_fkey" FOREIGN KEY ("set_log_id") REFERENCES "set_logs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Checked at commit so that deleting a user can cascade through sessions and custom exercises
-- together (ADR 0004). It still blocks deleting an exercise that has logged sets.
ALTER TABLE "set_logs"
  ALTER CONSTRAINT "set_logs_exercise_id_fkey" DEFERRABLE INITIALLY DEFERRED;
