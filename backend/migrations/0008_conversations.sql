CREATE TABLE conversation (
    user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY(user_id,id)
);
CREATE TABLE chat_turn (
    user_id UUID NOT NULL,
    id UUID NOT NULL,
    conversation_id UUID NOT NULL,
    prompt TEXT NOT NULL,
    reply TEXT,
    content_language TEXT NOT NULL CHECK(content_language IN ('vi','en')),
    state TEXT NOT NULL CHECK(state IN ('processing','failed','done')),
    lease_id UUID NOT NULL,
    lease_until TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY(user_id,id),
    FOREIGN KEY(user_id,conversation_id) REFERENCES conversation(user_id,id) ON DELETE CASCADE
);
CREATE INDEX chat_turn_history ON chat_turn(user_id,conversation_id,created_at);
