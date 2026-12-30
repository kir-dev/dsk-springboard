-- Until now everybody who had logged in was a MEMBER. That is a USER from now on, still implied and never stored, and
-- MEMBER is granted to the members of the club. Whoever holds an office is a member, too.

ALTER TABLE user_roles DROP CONSTRAINT user_roles_role_check;
ALTER TABLE user_roles ADD CONSTRAINT user_roles_role_check
    CHECK (role IN ('MEMBER', 'EQUIPMENT_RENTER', 'GYM_RENTER', 'BLOGGER', 'ADMIN'));
INSERT INTO user_roles (user_id, role) SELECT DISTINCT user_id, 'MEMBER' FROM user_roles;

ALTER TABLE audit_log DROP CONSTRAINT audit_log_actor_role_check;
UPDATE audit_log SET actor_role = 'USER' WHERE actor_role = 'MEMBER';
ALTER TABLE audit_log ADD CONSTRAINT audit_log_actor_role_check
    CHECK (actor_role IN ('USER', 'MEMBER', 'EQUIPMENT_RENTER', 'GYM_RENTER', 'BLOGGER', 'ADMIN'));
