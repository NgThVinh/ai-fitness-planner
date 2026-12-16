CREATE TABLE account_schedule (
    account_id TEXT NOT NULL,
    journey_id TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision >= 0),
    snapshot_json TEXT NOT NULL,
    PRIMARY KEY(account_id, journey_id)
);
