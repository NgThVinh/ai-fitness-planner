-- Append-only schema addition. A single row holds both the candidate projection
-- and its queued operation so a crash cannot persist only half of a local write.
CREATE TABLE offline_operation (
    account_id TEXT NOT NULL,
    operation_id TEXT NOT NULL,
    candidate_id TEXT NOT NULL,
    operation_json TEXT NOT NULL,
    candidate_json TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('pending', 'accepted', 'conflict', 'rejected')),
    PRIMARY KEY (account_id, operation_id),
    UNIQUE (account_id, candidate_id)
);
CREATE INDEX offline_pending ON offline_operation(account_id, state);
