-- The log becomes visible to every user, so it has to know whom an event concerns, and in which role it was done.

ALTER TABLE audit_log RENAME COLUMN user_id TO actor_id;
ALTER TABLE audit_log ADD COLUMN actor_role VARCHAR(32);
ALTER TABLE audit_log ADD COLUMN affected_user_id UUID REFERENCES users (id);

-- Until now only changes were logged, so a user with any granted role was most probably acting as a manager.
UPDATE audit_log l
SET actor_role = COALESCE(
    (SELECT r.role FROM user_roles r WHERE r.user_id = l.actor_id ORDER BY r.role LIMIT 1),
    'MEMBER'
);
UPDATE audit_log SET affected_user_id = actor_id WHERE actor_role = 'MEMBER';

ALTER TABLE audit_log ALTER COLUMN actor_role SET NOT NULL;
ALTER TABLE audit_log ADD CONSTRAINT audit_log_actor_role_check
    CHECK (actor_role IN ('MEMBER', 'EQUIPMENT_RENTER', 'GYM_RENTER', 'BLOGGER', 'ADMIN'));

ALTER TABLE audit_log DROP CONSTRAINT audit_log_category_check;
ALTER TABLE audit_log ADD CONSTRAINT audit_log_category_check
    CHECK (category IN ('LOGIN', 'USER', 'NEWS', 'FAQ', 'EQUIPMENT', 'RENTING', 'GYM'));

CREATE INDEX audit_log_by_actor ON audit_log (actor_id);
CREATE INDEX audit_log_by_affected_user ON audit_log (affected_user_id);
