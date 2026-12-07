-- FitMap sample data for testing and demo
-- Run after fitmap_schema.sql (SQL Editor > New query > paste > Run)
-- Park names are real NYC/NJ parks, but locations are all approximate
-- equipment, reviews, users, bookings and businesses are all fictional and made up
-- Emails use example domains and password_hash values are placeholders, not real logins

SET TIME ZONE 'America/New_York';  -- the times below are New York local time

-- Running this file starts the sample data over from scratch
TRUNCATE promotions, trainer_bookings, maintenance_requests, reviews_and_ratings, equipment_inventory, outdoor_gyms, equipment_types, users, municipal_entities
RESTART IDENTITY CASCADE;

INSERT INTO municipal_entities (municipal_id, name, entity_type, contact_email, phone, plan_tier) VALUES
  (1, 'NYC Department of Parks & Recreation', 'parks_department', 'fitness@nycparks.example',  '212-555-0100', 'analytics'),
  (2, 'Jersey City Division of Recreation',    'city_department',  'rec@jerseycity.example',    '201-555-0142', 'premium'),
  (3, 'Hoboken Parks Department',              'parks_department', 'parks@hoboken.example',     '201-555-0175', 'free');

INSERT INTO users (user_id, municipal_id, role, username, email, password_hash, created_at) VALUES
  (1,  1,    'municipal_admin', 'nycparks_admin',     'admin@nycparks.example',     'placeholder_hash', '2026-09-01 09:00'),
  (2,  2,    'municipal_admin', 'jc_rec_admin',       'admin@jerseycity.example',   'placeholder_hash', '2026-09-03 10:30'),
  (3,  3,    'municipal_admin', 'hoboken_admin',      'admin@hoboken.example',      'placeholder_hash', '2026-09-10 14:00'),
  (4,  NULL, 'developer',       'fitmap_dev',         'dev@fitmap.example',         'placeholder_hash', '2026-08-25 12:00'),
  (5,  NULL, 'visitor',         'maria_runs',         'maria@example.com',          'placeholder_hash', '2026-09-12 07:45'),
  (6,  NULL, 'visitor',         'kev_calisthenics',   'kevin@example.com',          'placeholder_hash', '2026-09-14 18:20'),
  (7,  NULL, 'visitor',         'priya_lifts',        'priya@example.com',          'placeholder_hash', '2026-09-20 08:10'),
  (8,  NULL, 'visitor',         'tomas_outdoors',     'tomas@example.com',          'placeholder_hash', '2026-09-28 17:00'),
  (9,  NULL, 'visitor',         'jada_moves',         'jada@example.com',           'placeholder_hash', '2026-10-02 06:30'),
  (10, NULL, 'visitor',         'sam_travels',        'sam@example.com',            'placeholder_hash', '2026-10-15 20:15'),
  (11, NULL, 'trainer',         'coach_dre',          'dre@example.com',            'placeholder_hash', '2026-09-05 11:00'),
  (12, NULL, 'trainer',         'coach_lena',         'lena@example.com',           'placeholder_hash', '2026-09-18 13:30'),
  (13, NULL, 'business',        'harlem_smoothie_co', 'hello@harlemsmoothie.example', 'placeholder_hash', '2026-10-01 09:00'),
  (14, NULL, 'business',        'peakform_gear',      'ads@peakform.example',       'placeholder_hash', '2026-10-05 15:00');

INSERT INTO equipment_types (equipment_type_id, name, category) VALUES
  (1,  'Pull-up Bar',        'strength'),
  (2,  'Parallel Dip Bars',  'strength'),
  (3,  'Sit-up Bench',       'core'),
  (4,  'Monkey Bars',        'strength'),
  (5,  'Elliptical',         'cardio'),
  (6,  'Leg Press',          'strength'),
  (7,  'Chest Press',        'strength'),
  (8,  'Stationary Bike',    'cardio'),
  (9,  'Balance Beam',       'balance'),
  (10, 'Plyo Box',           'plyometrics'),
  (11, 'Stretching Station', 'flexibility');

INSERT INTO outdoor_gyms (gym_id, municipal_id, name, street_address, city, state, zip_code, latitude, longitude, photo_url, wheelchair_accessible, accessibility_notes, is_featured) VALUES
  (1, 1, 'St. Nicholas Park Fitness Area',     'St Nicholas Ave & W 135th St', 'New York',    'NY', '10031', 40.817500, -73.947000, NULL, TRUE,  'Paved path from the W 135th St entrance', TRUE),
  (2, 1, 'Riverside Park Fitness Area',        'Riverside Dr & W 105th St',    'New York',    'NY', '10025', 40.802000, -73.970500, NULL, TRUE,  'Ramp from Riverside Dr',                  FALSE),
  (3, 1, 'Thomas Jefferson Park Fitness Zone', 'E 112th St & 1st Ave',         'New York',    'NY', '10029', 40.793700, -73.935400, NULL, FALSE, 'Stairs at the main entrance',             FALSE),
  (4, 1, 'Marcus Garvey Park Fitness Area',    'Madison Ave & E 122nd St',     'New York',    'NY', '10035', 40.804300, -73.944000, NULL, TRUE,  NULL,                                      FALSE),
  (5, 1, 'Astoria Park Fitness Area',          'Shore Blvd & Ditmars Blvd',    'Queens',      'NY', '11105', 40.779000, -73.923000, NULL, TRUE,  'Next to the running track',               TRUE),
  (6, 1, 'McCarren Park Fitness Area',         'Bedford Ave & N 12th St',      'Brooklyn',    'NY', '11211', 40.720500, -73.951500, NULL, TRUE,  NULL,                                      FALSE),
  (7, 2, 'Lincoln Park Fitness Area',          'West Side Ave & Belmont Ave',  'Jersey City', 'NJ', '07304', 40.724400, -74.079000, NULL, TRUE,  'Flat rubber surface',                     TRUE),
  (8, 2, 'Pershing Field Fitness Zone',        'Summit Ave & Manhattan Ave',   'Jersey City', 'NJ', '07307', 40.749500, -74.052500, NULL, FALSE, 'Gravel surface around the equipment',     FALSE),
  (9, 3, 'Pier A Park Fitness Stations',       'Frank Sinatra Dr & 1st St',    'Hoboken',     'NJ', '07030', 40.737000, -74.026500, NULL, TRUE,  NULL,                                      FALSE);

INSERT INTO equipment_inventory (gym_id, equipment_type_id, quantity, condition, last_updated) VALUES
  (1, 1, 3, 'good',           '2026-11-20 10:00'),
  (1, 2, 2, 'good',           '2026-11-20 10:00'),
  (1, 3, 2, 'fair',           '2026-10-20 13:30'),
  (1, 5, 2, 'needs_repair',   '2026-11-28 09:00'),
  (1, 10, 1, 'good',          '2026-11-20 10:00'),
  (2, 1, 3, 'good',           '2026-11-15 09:00'),
  (2, 2, 2, 'good',           '2026-11-15 09:00'),
  (2, 4, 1, 'good',           '2026-11-15 09:00'),
  (2, 11, 2, 'good',          '2026-11-15 09:00'),
  (3, 1, 2, 'fair',           '2026-11-30 16:30'),
  (3, 3, 1, 'good',           '2026-10-05 12:00'),
  (3, 6, 1, 'out_of_service', '2026-12-02 18:00'),
  (3, 7, 1, 'good',           '2026-10-05 12:00'),
  (4, 1, 2, 'good',           '2026-11-10 11:00'),
  (4, 5, 1, 'good',           '2026-11-10 11:00'),
  (4, 8, 2, 'fair',           '2026-12-05 13:00'),
  (4, 9, 1, 'good',           '2026-11-10 11:00'),
  (5, 1, 4, 'good',           '2026-11-25 08:00'),
  (5, 2, 3, 'good',           '2026-11-25 08:00'),
  (5, 3, 2, 'good',           '2026-11-25 08:00'),
  (5, 4, 2, 'good',           '2026-11-25 08:00'),
  (5, 10, 4, 'good',          '2026-11-25 08:00'),
  (6, 1, 3, 'good',           '2026-11-18 10:00'),
  (6, 2, 2, 'fair',           '2026-11-18 10:00'),
  (6, 5, 2, 'good',           '2026-11-18 10:00'),
  (6, 6, 1, 'needs_repair',   '2026-12-04 08:00'),
  (7, 1, 2, 'good',           '2026-11-22 09:30'),
  (7, 6, 2, 'good',           '2026-11-22 09:30'),
  (7, 7, 2, 'good',           '2026-11-22 09:30'),
  (7, 8, 2, 'good',           '2026-11-22 09:30'),
  (8, 1, 2, 'good',           '2026-11-06 11:45'),
  (8, 3, 1, 'fair',           '2026-10-12 10:00'),
  (8, 9, 1, 'good',           '2026-10-12 10:00'),
  (9, 1, 2, 'good',           '2026-11-01 09:00'),
  (9, 5, 1, 'good',           '2026-11-01 09:00'),
  (9, 11, 3, 'good',          '2026-11-01 09:00');

INSERT INTO reviews_and_ratings (user_id, gym_id, rating, comment, photo_url, created_at) VALUES
  (5,  1, 5, 'Best pull-up bars uptown and never crowded in the morning.',      NULL, '2026-10-03 08:15'),
  (6,  1, 4, 'Great bars, but one of the ellipticals has been broken for weeks.', NULL, '2026-11-29 07:40'),
  (7,  1, 4, 'Good mix of equipment. The plyo box is a nice extra.',            NULL, '2026-11-02 18:05'),
  (11, 1, 5, 'I train clients here. Perfect for bodyweight sessions.',          NULL, '2026-11-09 09:00'),
  (8,  2, 5, 'River views while you work out. Hard to beat.',                   NULL, '2026-10-11 17:30'),
  (5,  2, 4, 'Solid setup and easy to reach from the 1 train.',                 NULL, '2026-11-23 09:10'),
  (9,  3, 2, 'Leg press is out of order and the bars are getting rusty.',       NULL, '2026-12-02 18:30'),
  (6,  3, 3, 'Fine for a quick session, but needs some upkeep.',                NULL, '2026-11-30 16:20'),
  (10, 4, 4, 'Found this while visiting. Clean and easy to get to.',            NULL, '2026-10-19 10:45'),
  (7,  4, 4, 'Bikes are a nice touch, one seat wobbles a bit.',                 NULL, '2026-12-05 12:45'),
  (5,  5, 5, 'Huge setup with the track right next door.',                      NULL, '2026-10-26 07:20'),
  (6,  5, 5, 'Best calisthenics spot in Queens.',                               NULL, '2026-11-08 08:00'),
  (8,  5, 4, 'Gets busy on weekends but worth it.',                             NULL, '2026-11-16 11:30'),
  (9,  6, 3, 'Decent, but the leg press is broken.',                            NULL, '2026-12-04 07:30'),
  (10, 6, 4, 'Good stop on a Williamsburg trip.',                               NULL, '2026-10-22 16:00'),
  (10, 7, 5, 'Well kept and lots of space.',                                    NULL, '2026-11-01 10:15'),
  (8,  7, 4, 'Nice machines, a bit far from the PATH.',                         NULL, '2026-11-27 14:00'),
  (9,  8, 3, 'Pull-up bar is fixed now, but the area is small.',                NULL, '2026-11-10 18:10'),
  (10, 9, 5, 'Stretching by the water after a run is perfect.',                 NULL, '2026-11-04 08:30');

INSERT INTO maintenance_requests (request_id, gym_id, equipment_type_id, reported_by, handled_by, description, status, created_at, scheduled_for, resolved_at) VALUES
  (1, 1, 3, 5, 1,    'Padding on the sit-up bench is torn.',                'resolved',  '2026-10-14 09:00', '2026-10-20 09:00', '2026-10-20 13:30'),
  (2, 8, 1, 8, 2,    'Pull-up bar is loose on the left post.',              'resolved',  '2026-11-02 18:20', '2026-11-06 09:00', '2026-11-06 11:45'),
  (3, 1, 5, 6, 1,    'Resistance knob snapped off, pedals spin freely.',    'scheduled', '2026-11-28 08:15', '2026-12-10 10:00', NULL),
  (4, 3, 1, 6, 1,    'Rust spreading on the pull-up bars.',                 'scheduled', '2026-11-30 16:00', '2026-12-12 09:00', NULL),
  (5, 3, 6, 9, 1,    'Seat is cracked and the press arm is stuck.',         'open',      '2026-12-02 17:40', NULL,               NULL),
  (6, 6, 6, 9, NULL, 'Cover over the weight stack is loose.',               'open',      '2026-12-04 07:05', NULL,               NULL),
  (7, 4, 8, 7, NULL, 'One of the bike seats wobbles.',                      'open',      '2026-12-05 12:30', NULL,               NULL);

-- platform_fee is FitMap's 15% commission on each session
INSERT INTO trainer_bookings (booking_id, trainer_id, client_id, gym_id, session_start, duration_min, price, platform_fee, status) VALUES
  (1, 11, 5,  1, '2026-11-08 07:00', 60, 60.00,  9.00, 'completed'),
  (2, 12, 8,  5, '2026-11-12 18:00', 60, 70.00, 10.50, 'completed'),
  (3, 11, 7,  1, '2026-11-15 07:00', 60, 60.00,  9.00, 'completed'),
  (4, 12, 9,  5, '2026-11-19 18:00', 60, 70.00, 10.50, 'cancelled'),
  (5, 11, 5,  2, '2026-11-22 08:00', 45, 45.00,  6.75, 'completed'),
  (6, 11, 6,  4, '2026-12-01 07:30', 30, 35.00,  5.25, 'completed'),
  (7, 12, 8,  6, '2026-12-03 18:30', 60, 70.00, 10.50, 'completed'),
  (8, 11, 7,  1, '2026-12-13 07:00', 60, 60.00,  9.00, 'booked'),
  (9, 12, 10, 7, '2026-12-14 10:00', 90, 95.00, 14.25, 'booked');

INSERT INTO promotions (promotion_id, business_id, gym_id, promo_type, title, details, start_date, end_date, fee) VALUES
  (1, 13, 1,    'offer', '10% off smoothies after your workout', 'Show the FitMap app at our W 135th St shop.', '2026-11-01', '2026-12-31', 150.00),
  (2, 14, 5,    'ad',    'PeakForm grip gloves',                 'Banner on the Astoria Park listing.',        '2026-10-01', '2026-10-31', 120.00),
  (3, 14, NULL, 'ad',    'PeakForm winter training gear',        'App-wide banner ad.',                        '2026-11-15', '2026-12-31', 500.00),
  (4, 13, 4,    'offer', 'Free protein add-on',                  'Any smoothie, Marcus Garvey Park visitors.', '2026-12-01', '2027-01-31', 150.00);

-- The inserts above set IDs by hand, so move each ID counter past the highest ID
-- Otherwise the next row the app adds would try to reuse ID 1 and fail
SELECT setval(pg_get_serial_sequence('municipal_entities',   'municipal_id'),      (SELECT MAX(municipal_id)      FROM municipal_entities));
SELECT setval(pg_get_serial_sequence('users',                'user_id'),           (SELECT MAX(user_id)           FROM users));
SELECT setval(pg_get_serial_sequence('equipment_types',      'equipment_type_id'), (SELECT MAX(equipment_type_id) FROM equipment_types));
SELECT setval(pg_get_serial_sequence('outdoor_gyms',         'gym_id'),            (SELECT MAX(gym_id)            FROM outdoor_gyms));
SELECT setval(pg_get_serial_sequence('maintenance_requests', 'request_id'),        (SELECT MAX(request_id)        FROM maintenance_requests));
SELECT setval(pg_get_serial_sequence('trainer_bookings',     'booking_id'),        (SELECT MAX(booking_id)        FROM trainer_bookings));
SELECT setval(pg_get_serial_sequence('promotions',           'promotion_id'),      (SELECT MAX(promotion_id)      FROM promotions));

-- Quick check: row counts per table
SELECT 'municipal_entities' AS table_name, COUNT(*) AS row_count FROM municipal_entities
UNION ALL SELECT 'users',                COUNT(*) FROM users
UNION ALL SELECT 'equipment_types',      COUNT(*) FROM equipment_types
UNION ALL SELECT 'outdoor_gyms',         COUNT(*) FROM outdoor_gyms
UNION ALL SELECT 'equipment_inventory',  COUNT(*) FROM equipment_inventory
UNION ALL SELECT 'reviews_and_ratings',  COUNT(*) FROM reviews_and_ratings
UNION ALL SELECT 'maintenance_requests', COUNT(*) FROM maintenance_requests
UNION ALL SELECT 'trainer_bookings',     COUNT(*) FROM trainer_bookings
UNION ALL SELECT 'promotions',           COUNT(*) FROM promotions;
