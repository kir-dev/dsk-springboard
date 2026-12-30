-- "hu-x-icu" sorts names by the Hungarian alphabet.
-- "version" columns belong to Hibernate: they detect when two people save the same row at once.

CREATE TABLE users (
    id            UUID PRIMARY KEY,
    version       BIGINT       NOT NULL,
    display_name  VARCHAR(120) COLLATE "hu-x-icu" NOT NULL,
    email         VARCHAR(255),
    auth_id       VARCHAR(255) UNIQUE,
    google_id     VARCHAR(255) UNIQUE,
    created_at    TIMESTAMPTZ  NOT NULL,
    last_login_at TIMESTAMPTZ  NOT NULL,
    CONSTRAINT users_have_an_identity CHECK (auth_id IS NOT NULL OR google_id IS NOT NULL)
);

-- MEMBER is implied for every user, so it is never stored.
CREATE TABLE user_roles (
    user_id UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role    VARCHAR(32) NOT NULL CHECK (role IN ('EQUIPMENT_RENTER', 'GYM_RENTER', 'BLOGGER', 'ADMIN')),
    PRIMARY KEY (user_id, role)
);

CREATE TABLE articles (
    id         UUID PRIMARY KEY,
    version    BIGINT       NOT NULL,
    author_id  UUID         NOT NULL REFERENCES users (id),
    title      VARCHAR(200) NOT NULL,
    content    TEXT         NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL
);
CREATE INDEX articles_by_date ON articles (created_at DESC);

CREATE TABLE faqs (
    id       UUID PRIMARY KEY,
    version  BIGINT       NOT NULL,
    question VARCHAR(300) NOT NULL,
    answer   TEXT         NOT NULL,
    position INTEGER      NOT NULL
);

-- Sports and equipment are archived instead of deleted, because past rentings refer to them.
CREATE TABLE sports (
    id       UUID PRIMARY KEY,
    version  BIGINT       NOT NULL,
    name     VARCHAR(100) COLLATE "hu-x-icu" NOT NULL,
    archived BOOLEAN      NOT NULL DEFAULT FALSE
);
CREATE UNIQUE INDEX sports_unique_name ON sports (lower(name)) WHERE NOT archived;

CREATE TABLE equipments (
    id          UUID PRIMARY KEY,
    version     BIGINT       NOT NULL,
    sport_id    UUID         NOT NULL REFERENCES sports (id),
    name        VARCHAR(120) COLLATE "hu-x-icu" NOT NULL,
    description TEXT         NOT NULL,
    count       INTEGER      NOT NULL CHECK (count >= 0),
    image       VARCHAR(100),
    archived    BOOLEAN      NOT NULL DEFAULT FALSE
);
CREATE INDEX equipments_by_sport ON equipments (sport_id);

CREATE TABLE rentings (
    id                UUID PRIMARY KEY,
    version           BIGINT      NOT NULL,
    creating_user_id  UUID        NOT NULL REFERENCES users (id),
    start_time        TIMESTAMPTZ NOT NULL,
    end_time          TIMESTAMPTZ NOT NULL,
    status            VARCHAR(16) NOT NULL
        CHECK (status IN ('REQUESTED', 'ACCEPTED', 'REJECTED', 'ISSUED', 'RETURNED', 'CANCELLED')),
    created_at        TIMESTAMPTZ NOT NULL,
    issuing_user_id   UUID REFERENCES users (id),
    issued_at         TIMESTAMPTZ,
    returning_user_id UUID REFERENCES users (id),
    returned_at       TIMESTAMPTZ,
    CONSTRAINT rentings_end_after_start CHECK (end_time > start_time)
);
CREATE INDEX rentings_by_user ON rentings (creating_user_id);
CREATE INDEX rentings_by_period ON rentings (start_time, end_time);

CREATE TABLE renting_items (
    id           UUID PRIMARY KEY,
    version      BIGINT  NOT NULL,
    renting_id   UUID    NOT NULL REFERENCES rentings (id) ON DELETE CASCADE,
    equipment_id UUID    NOT NULL REFERENCES equipments (id),
    count        INTEGER NOT NULL CHECK (count > 0),
    UNIQUE (renting_id, equipment_id)
);
CREATE INDEX renting_items_by_equipment ON renting_items (equipment_id);

CREATE TABLE gym_reservations (
    id               UUID PRIMARY KEY,
    version          BIGINT      NOT NULL,
    creating_user_id UUID        NOT NULL REFERENCES users (id),
    start_time       TIMESTAMPTZ NOT NULL,
    end_time         TIMESTAMPTZ NOT NULL,
    status           VARCHAR(16) NOT NULL CHECK (status IN ('BOOKED', 'CANCELLED')),
    created_at       TIMESTAMPTZ NOT NULL,
    CONSTRAINT gym_reservations_end_after_start CHECK (end_time > start_time),
    -- Two bookings may never overlap, not even when they are sent at the same moment. Touching ones are fine.
    CONSTRAINT gym_reservations_no_overlap
        EXCLUDE USING gist (tstzrange(start_time, end_time) WITH &&) WHERE (status = 'BOOKED')
);
CREATE INDEX gym_reservations_by_user ON gym_reservations (creating_user_id);

CREATE TABLE audit_log (
    id         UUID PRIMARY KEY,
    version    BIGINT      NOT NULL,
    user_id    UUID        NOT NULL REFERENCES users (id),
    category   VARCHAR(16) NOT NULL
        CHECK (category IN ('USER', 'NEWS', 'FAQ', 'EQUIPMENT', 'RENTING', 'GYM')),
    message    TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX audit_log_by_date ON audit_log (created_at DESC);
