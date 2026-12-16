-- Account removal must remove its revision history alongside owned Journeys.
ALTER TABLE plan_revision DROP CONSTRAINT plan_revision_actor_id_fkey;
ALTER TABLE plan_revision ADD CONSTRAINT plan_revision_actor_id_fkey
    FOREIGN KEY (actor_id) REFERENCES app_user(id) ON DELETE CASCADE;
