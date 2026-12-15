CREATE TABLE IF NOT EXISTS votes (
    id TEXT PRIMARY KEY,
    answer TEXT NOT NULL CHECK (answer IN ('1T', '2T', '3T', 'Others'))
);

CREATE TABLE IF NOT EXISTS totals (
    answer TEXT PRIMARY KEY,
    count INTEGER NOT NULL
);

CREATE TRIGGER IF NOT EXISTS count_vote AFTER INSERT ON votes
BEGIN
    INSERT INTO totals (answer, count) VALUES (NEW.answer, 1)
    ON CONFLICT(answer) DO UPDATE SET count = count + 1;
END;
