-- Preserve the original account and every user_id reference, including both save slots.
ALTER TABLE solo_users ADD COLUMN is_owner INTEGER NOT NULL DEFAULT 0 CHECK (is_owner = 0 OR (is_owner = 1 AND role = 'ADMIN' AND status = 'ACTIVE'));
UPDATE solo_users SET is_owner = 1 WHERE role = 'ADMIN';
CREATE UNIQUE INDEX solo_one_owner ON solo_users(is_owner) WHERE is_owner = 1;
DROP INDEX solo_one_admin;
