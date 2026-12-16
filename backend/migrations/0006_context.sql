CREATE TABLE context_record (
    user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    id UUID NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('fact','habit','observation')),
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    purposes JSONB NOT NULL,
    valid_until TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY(user_id,id)
);
CREATE TABLE context_permission (
    user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL CHECK (purpose IN ('planning','exercise_adaptation','nutrition_guidance')),
    granted BOOLEAN NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY(user_id,purpose)
);
