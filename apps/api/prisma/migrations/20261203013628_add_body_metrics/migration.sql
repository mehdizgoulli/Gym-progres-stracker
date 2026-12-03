-- CreateEnum
CREATE TYPE "BodyMetricType" AS ENUM ('BODY_WEIGHT', 'WAIST', 'CHEST', 'HIPS', 'SHOULDERS', 'NECK', 'UPPER_ARM', 'FOREARM', 'THIGH', 'CALF');

-- CreateTable
CREATE TABLE "body_metrics" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "BodyMetricType" NOT NULL,
    "date" DATE NOT NULL,
    "value" DECIMAL(5,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "body_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "body_metrics_user_id_type_date_key" ON "body_metrics"("user_id", "type", "date");

-- AddForeignKey
ALTER TABLE "body_metrics" ADD CONSTRAINT "body_metrics_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
