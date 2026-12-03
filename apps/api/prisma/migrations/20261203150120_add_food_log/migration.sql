-- CreateEnum
CREATE TYPE "FoodSource" AS ENUM ('CUSTOM', 'OPEN_FOOD_FACTS');

-- CreateEnum
CREATE TYPE "MealType" AS ENUM ('BREAKFAST', 'LUNCH', 'DINNER', 'SNACK');

-- CreateTable
CREATE TABLE "foods" (
    "id" UUID NOT NULL,
    "source" "FoodSource" NOT NULL,
    "off_code" VARCHAR(24),
    "created_by_id" UUID,
    "name" VARCHAR(150) NOT NULL,
    "brand" VARCHAR(100),
    "kcal" DECIMAL(5,2) NOT NULL,
    "protein_g" DECIMAL(5,2),
    "carbs_g" DECIMAL(5,2),
    "fat_g" DECIMAL(5,2),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "foods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "meal_type" "MealType" NOT NULL,
    "food_id" UUID NOT NULL,
    "grams" DECIMAL(5,1) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "food_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_templates" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "meal_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_template_items" (
    "id" UUID NOT NULL,
    "template_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "food_id" UUID NOT NULL,
    "grams" DECIMAL(5,1) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "meal_template_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "foods_off_code_key" ON "foods"("off_code");

-- CreateIndex
CREATE INDEX "foods_created_by_id_idx" ON "foods"("created_by_id");

-- CreateIndex
CREATE INDEX "foods_name_id_idx" ON "foods"("name", "id");

-- CreateIndex
CREATE INDEX "food_logs_user_id_date_idx" ON "food_logs"("user_id", "date");

-- CreateIndex
CREATE INDEX "food_logs_food_id_idx" ON "food_logs"("food_id");

-- CreateIndex
CREATE INDEX "meal_templates_user_id_name_id_idx" ON "meal_templates"("user_id", "name", "id");

-- CreateIndex
CREATE INDEX "meal_template_items_food_id_idx" ON "meal_template_items"("food_id");

-- CreateIndex
CREATE UNIQUE INDEX "meal_template_items_template_id_position_key" ON "meal_template_items"("template_id", "position");

-- AddForeignKey
ALTER TABLE "foods" ADD CONSTRAINT "foods_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_logs" ADD CONSTRAINT "food_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_logs" ADD CONSTRAINT "food_logs_food_id_fkey" FOREIGN KEY ("food_id") REFERENCES "foods"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_templates" ADD CONSTRAINT "meal_templates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_template_items" ADD CONSTRAINT "meal_template_items_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "meal_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_template_items" ADD CONSTRAINT "meal_template_items_food_id_fkey" FOREIGN KEY ("food_id") REFERENCES "foods"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- Checked at commit so that deleting a user can cascade through custom foods, diary and meals together
-- (ADR 0004). It still blocks deleting a food that is in use.
ALTER TABLE "food_logs"
  ALTER CONSTRAINT "food_logs_food_id_fkey" DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE "meal_template_items"
  ALTER CONSTRAINT "meal_template_items_food_id_fkey" DEFERRABLE INITIALLY DEFERRED;
