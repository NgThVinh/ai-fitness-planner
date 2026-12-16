CREATE TABLE goal (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    UNIQUE (user_id, id)
);
CREATE TABLE goal_version (
    id UUID PRIMARY KEY,
    goal_id UUID NOT NULL REFERENCES goal(id) ON DELETE CASCADE,
    version BIGINT NOT NULL CHECK (version > 0),
    intent TEXT NOT NULL CHECK (length(trim(intent)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (goal_id, version),
    UNIQUE (goal_id, id)
);
CREATE TABLE journey (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    goal_id UUID NOT NULL,
    active_version_id UUID,
    revision BIGINT NOT NULL DEFAULT 0 CHECK (revision >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (user_id, goal_id) REFERENCES goal(user_id, id) ON DELETE CASCADE,
    UNIQUE (id, goal_id)
);
CREATE INDEX journey_owner ON journey(user_id, created_at DESC);
CREATE TABLE journey_version (
    id UUID PRIMARY KEY,
    journey_id UUID NOT NULL,
    goal_id UUID NOT NULL,
    goal_version_id UUID NOT NULL,
    version BIGINT NOT NULL CHECK (version > 0),
    based_on_version_id UUID,
    status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'superseded', 'cancelled')),
    content JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (journey_id, goal_id) REFERENCES journey(id, goal_id) ON DELETE CASCADE,
    FOREIGN KEY (goal_id, goal_version_id) REFERENCES goal_version(goal_id, id),
    UNIQUE (journey_id, version),
    UNIQUE (journey_id, id),
    FOREIGN KEY (journey_id, based_on_version_id) REFERENCES journey_version(journey_id, id)
);
ALTER TABLE journey ADD CONSTRAINT journey_active_version
    FOREIGN KEY (id, active_version_id) REFERENCES journey_version(journey_id, id) DEFERRABLE INITIALLY DEFERRED;
CREATE UNIQUE INDEX journey_one_active ON journey_version(journey_id) WHERE status = 'active';
CREATE TABLE plan_revision (
    id UUID PRIMARY KEY,
    journey_id UUID NOT NULL REFERENCES journey(id) ON DELETE CASCADE,
    from_version_id UUID NOT NULL,
    to_version_id UUID NOT NULL,
    rationale TEXT NOT NULL,
    actor_id UUID NOT NULL REFERENCES app_user(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (journey_id, from_version_id) REFERENCES journey_version(journey_id, id),
    FOREIGN KEY (journey_id, to_version_id) REFERENCES journey_version(journey_id, id),
    UNIQUE (to_version_id)
);

CREATE FUNCTION preserve_planning_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_TABLE_NAME = 'goal_version' THEN
        RAISE EXCEPTION 'Goal version is immutable';
    END IF;
    IF OLD.status <> 'draft' AND (
        NEW.content IS DISTINCT FROM OLD.content OR
        NEW.goal_version_id IS DISTINCT FROM OLD.goal_version_id OR
        NEW.journey_id IS DISTINCT FROM OLD.journey_id OR
        NEW.goal_id IS DISTINCT FROM OLD.goal_id OR
        NEW.version IS DISTINCT FROM OLD.version OR
        NEW.based_on_version_id IS DISTINCT FROM OLD.based_on_version_id OR
        NEW.id IS DISTINCT FROM OLD.id
    ) THEN RAISE EXCEPTION 'Activated content is immutable'; END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER immutable_goal BEFORE UPDATE ON goal_version FOR EACH ROW EXECUTE FUNCTION preserve_planning_history();
CREATE TRIGGER immutable_journey_content BEFORE UPDATE ON journey_version FOR EACH ROW EXECUTE FUNCTION preserve_planning_history();
