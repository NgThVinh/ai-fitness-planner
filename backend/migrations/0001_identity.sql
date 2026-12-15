-- External identities are mapped by verified issuer and subject, never email.
CREATE TABLE app_user (
    id UUID PRIMARY KEY,
    issuer TEXT NOT NULL CHECK (length(issuer) > 0),
    subject TEXT NOT NULL CHECK (length(subject) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (issuer, subject)
);

CREATE TABLE user_context (
    user_id UUID PRIMARY KEY REFERENCES app_user(id) ON DELETE CASCADE,
    preferred_language TEXT NOT NULL DEFAULT 'vi' CHECK (preferred_language IN ('vi', 'en')),
    timezone TEXT NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
    schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE processed_operation (
    user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    operation_id UUID NOT NULL,
    request JSONB NOT NULL,
    acknowledgement JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, operation_id)
);
