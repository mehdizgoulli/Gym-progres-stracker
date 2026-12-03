-- CreateEnum
CREATE TYPE "ActivityLevel" AS ENUM ('SEDENTARY', 'LIGHT', 'MODERATE', 'VERY_ACTIVE', 'EXTRA_ACTIVE');

-- CreateEnum
CREATE TYPE "NutritionGoalType" AS ENUM ('CUT', 'MILD_CUT', 'MAINTAIN', 'LEAN_BULK', 'BULK');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "activity_level" "ActivityLevel",
ADD COLUMN     "goal" "NutritionGoalType";

-- CreateTable
CREATE TABLE "nutrition_goals" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "valid_from" DATE NOT NULL,
    "calories" SMALLINT NOT NULL,
    "protein_g" SMALLINT NOT NULL,
    "fat_g" SMALLINT NOT NULL,
    "carbs_g" SMALLINT NOT NULL,
    "bmr_kcal" SMALLINT NOT NULL,
    "tdee_kcal" SMALLINT NOT NULL,
    "is_raised_to_bmr" BOOLEAN NOT NULL,
    "weight_kg" DECIMAL(5,2) NOT NULL,
    "activity_level" "ActivityLevel" NOT NULL,
    "goal" "NutritionGoalType" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "nutrition_goals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "nutrition_goals_user_id_valid_from_key" ON "nutrition_goals"("user_id", "valid_from");

-- AddForeignKey
ALTER TABLE "nutrition_goals" ADD CONSTRAINT "nutrition_goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
