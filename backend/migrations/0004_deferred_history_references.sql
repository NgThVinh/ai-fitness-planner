-- History relationships remain enforced at commit while allowing all owned
-- records to be removed together through the account's cascading delete.
ALTER TABLE journey_version ALTER CONSTRAINT journey_version_goal_id_goal_version_id_fkey DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE journey_version ALTER CONSTRAINT journey_version_journey_id_based_on_version_id_fkey DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE plan_revision ALTER CONSTRAINT plan_revision_journey_id_from_version_id_fkey DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE plan_revision ALTER CONSTRAINT plan_revision_journey_id_to_version_id_fkey DEFERRABLE INITIALLY DEFERRED;
