-- Everybody can read the title in the calendar. The bookings made before it was introduced get a neutral one.
ALTER TABLE gym_reservations ADD COLUMN title VARCHAR(60) NOT NULL DEFAULT 'Foglalás';
ALTER TABLE gym_reservations ALTER COLUMN title DROP DEFAULT;
