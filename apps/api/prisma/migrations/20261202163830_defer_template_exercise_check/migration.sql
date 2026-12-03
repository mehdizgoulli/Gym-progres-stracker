-- Deleting a user cascades to their exercises before their template rows are gone, so an immediate
-- check would reject it. Checked at commit, it still blocks deleting an exercise that is in use.
ALTER TABLE "template_exercises"
  ALTER CONSTRAINT "template_exercises_exercise_id_fkey" DEFERRABLE INITIALLY DEFERRED;
