-- FitMap queries (PostgreSQL / Supabase)
-- Team: 4915
-- To try one in Supabase: SQL Editor > New query > paste this file > highlight 1 query > Run
-- If you run the entire file it only shows the output of the last query
-- For the backend: each query uses example values (gym 1, user 5, CCNY's location,...)
-- In Express, swap those for $1, $2, ... placeholders and pass the real values, ex. pool.query('SELECT ... WHERE g.gym_id = $1', [gymId])
-- Never paste user input straight into the SQL string; placeholders prevent SQL injection
--
-- The "write" queries (9, 10, 12, 13, 14) are wrapped in BEGIN ... ROLLBACK so running the whole file doesn't change the sample data
-- The backend runs them without the ROLLBACK
-- Warning: if you highlight just one write query and run it, it WILL change the data
-- (fine to undo by rerunning fitmap_seed.sql)



-- Visitor: finding gyms on the map

-- 1. All gyms for the map pins with average rating where the featured gyms (paid by cities) come first

SELECT g.gym_id, g.name, g.latitude, g.longitude, g.city, g.state, g.wheelchair_accessible, g.is_featured, 
  ROUND(AVG(r.rating), 1) AS avg_rating,COUNT(r.rating) AS review_count
FROM outdoor_gyms g
LEFT JOIN reviews_and_ratings r ON r.gym_id = g.gym_id
GROUP BY g.gym_id
ORDER BY g.is_featured DESC, avg_rating DESC NULLS LAST;

-- 2. Gyms near me: everything within 5 km of a point w/ closest first
--    Example point = CCNY (40.8200, -73.9493) - params: lat, lng, radius in KILOMETER
--    Distance uses the haversine formula (Earth radius 6371 km)

SELECT *
FROM (
  SELECT g.gym_id, g.name, g.street_address, g.city, g.latitude, g.longitude,
    ROUND((6371 * ACOS(LEAST(1,
    COS(RADIANS(40.8200)) * COS(RADIANS(g.latitude)) *
    COS(RADIANS(g.longitude) - RADIANS(-73.9493)) +
    SIN(RADIANS(40.8200)) * SIN(RADIANS(g.latitude))
    )))::numeric, 2) AS distance_km
  FROM outdoor_gyms g
) AS nearby
WHERE distance_km <= 5
ORDER BY distance_km;

-- 3. Filter by equipment: gyms that have a working pull up bar (good or fair condition)
--    params: equipment type name. UNCOMMENT THE LAST LINE TO ALSO ALLOW WHEELCHAIR ACCESSIBLE

SELECT g.gym_id, g.name, g.city, et.name AS equipment, ei.quantity, ei.condition
FROM outdoor_gyms g
JOIN equipment_inventory ei ON ei.gym_id = g.gym_id
JOIN equipment_types et     ON et.equipment_type_id = ei.equipment_type_id
WHERE et.name = 'Pull-up Bar'
  AND ei.condition IN ('good', 'fair')
  -- AND g.wheelchair_accessible
ORDER BY g.name;

-- 4. Equipment types for the filter dropdown

SELECT equipment_type_id, name, category
FROM equipment_types
ORDER BY category, name;


-- Visitor: gym page

-- 5. Gym details plus the city that runs it. param: gym_id

SELECT g.*, m.name AS managed_by, m.contact_email
FROM outdoor_gyms g
JOIN municipal_entities m ON m.municipal_id = g.municipal_id
WHERE g.gym_id = 1;

-- 6. Equipment at that gym with how many and what condition theyre in. param: gym_id

SELECT et.name AS equipment, et.category, ei.quantity, ei.condition, ei.last_updated
FROM equipment_inventory ei
JOIN equipment_types et ON et.equipment_type_id = ei.equipment_type_id
WHERE ei.gym_id = 1
ORDER BY et.category, et.name;

-- 7. Reviews for that gym, newest first. param: gym_id

SELECT u.username, r.rating, r.comment, r.photo_url, r.created_at
FROM reviews_and_ratings r
JOIN users u ON u.user_id = r.user_id
WHERE r.gym_id = 1
ORDER BY r.created_at DESC;

-- 8. Promotions to show on that gyms page: ones for this gym plus app wide ads, running today param: gym_id

SELECT p.promotion_id, p.promo_type, p.title, p.details, u.username AS business, p.end_date
FROM promotions p
JOIN users u ON u.user_id = p.business_id
WHERE (p.gym_id = 1 OR p.gym_id IS NULL) AND CURRENT_DATE BETWEEN p.start_date AND p.end_date;


-- Visitor: actions (rate a gym, report broken equipment)

BEGIN;

-- 9. Leave a review or update it if this user already reviewed this gym
--    The (user_id, gym_id) primary key is what allows one review per user per gym.=
--    params: user_id, gym_id, rating, comment

INSERT INTO reviews_and_ratings (user_id, gym_id, rating, comment)
VALUES (10, 1, 4, 'Visited on a trip, the bars are great.')
ON CONFLICT (user_id, gym_id)
DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = now();

-- 10. Report broken equipment. The (gym_id, equipment_type_id) pair must exist in equipment_inventory so you can only report equipment the gym actually has
--     params: gym_id, equipment_type_id, user_id, description

INSERT INTO maintenance_requests (gym_id, equipment_type_id, reported_by, description)
VALUES (2, 4, 10, 'Two of the monkey bar rungs are loose.')
RETURNING request_id, status, created_at;

ROLLBACK;  -- undo the examples above, remove this in the app


-- Municipal admin: repair requests and equipment status

-- 11. Repair queue for one city: everything not resolved yet, oldest goes first
--     param: municipal_id (the logged in admins city)
SELECT mr.request_id, g.name AS gym, et.name AS equipment, ei.condition,
  mr.status, mr.description, rep.username AS reported_by,
  mr.created_at, mr.scheduled_for,
  CURRENT_DATE - mr.created_at::date AS days_open
FROM maintenance_requests mr
JOIN outdoor_gyms g          ON g.gym_id = mr.gym_id
JOIN equipment_types et      ON et.equipment_type_id = mr.equipment_type_id
JOIN equipment_inventory ei  ON ei.gym_id = mr.gym_id AND ei.equipment_type_id = mr.equipment_type_id
JOIN users rep               ON rep.user_id = mr.reported_by
WHERE g.municipal_id = 1 AND mr.status <> 'resolved'
ORDER BY mr.created_at;

BEGIN;

-- 12. Schedule a repair, param: admin user_id, date, request_id

UPDATE maintenance_requests
SET status = 'scheduled', handled_by = 1, scheduled_for = '2026-12-15 09:00'
WHERE request_id = 5;

-- 13. Mark a repair done AND set the equipment back to good, so the next visitor sees it working. 
-- Both updates run together in one transaction. param: request_id

UPDATE maintenance_requests
SET status = 'resolved', resolved_at = now()
WHERE request_id = 3;

UPDATE equipment_inventory ei
SET condition = 'good', last_updated = now()
FROM maintenance_requests mr
WHERE mr.request_id = 3 AND ei.gym_id = mr.gym_id AND ei.equipment_type_id = mr.equipment_type_id;

-- 14. Add new equipment to a gym, or change the count if its already listed
--     param: gym_id, equipment_type_id, quantity, condition

INSERT INTO equipment_inventory (gym_id, equipment_type_id, quantity, condition, last_updated)
VALUES (9, 10, 2, 'good', now())
ON CONFLICT (gym_id, equipment_type_id)
DO UPDATE SET quantity = EXCLUDED.quantity, condition = EXCLUDED.condition, last_updated = now();

ROLLBACK;  -- undo the examples above; remove this in the app


-- Revenue and analytics (how FitMap makes money)

-- 15. Trainer bookings: FitMaps commission per month (completed sessions only)

SELECT TO_CHAR(DATE_TRUNC('month', session_start), 'YYYY-MM') AS month,
  COUNT(*)          AS sessions,
  SUM(price)        AS trainer_revenue,
  SUM(platform_fee) AS fitmap_commission
FROM trainer_bookings
WHERE status = 'completed'
GROUP BY DATE_TRUNC('month', session_start)
ORDER BY month;

-- 16. Promotions: what each business has paid for the offers and ads

SELECT u.username AS business,
  COUNT(*)   AS promotions,
  SUM(p.fee) AS total_paid,
  COUNT(*) FILTER (WHERE CURRENT_DATE BETWEEN p.start_date AND p.end_date) AS running_now
FROM promotions p
JOIN users u ON u.user_id = p.business_id
GROUP BY u.username
ORDER BY total_paid DESC;

-- 17. Citys by plan tier, with how many gyms they list and how many are featured

SELECT m.plan_tier,
  COUNT(DISTINCT m.municipal_id)            AS cities,
  COUNT(g.gym_id)                           AS gyms,
  COUNT(g.gym_id) FILTER (WHERE g.is_featured) AS featured_gyms
FROM municipal_entities m
LEFT JOIN outdoor_gyms g ON g.municipal_id = m.municipal_id
GROUP BY m.plan_tier
ORDER BY cities DESC;

-- 18. Equipment demand by city (the kind of report cities pay for on the analytics plan):
--     how many of each equipment type exist, and how many are broken

SELECT g.city, et.name AS equipment,
  SUM(ei.quantity) AS total_units,
  COALESCE(SUM(ei.quantity) FILTER (WHERE ei.condition IN ('needs_repair', 'out_of_service')), 0) AS broken_units
FROM equipment_inventory ei
JOIN outdoor_gyms g     ON g.gym_id = ei.gym_id
JOIN equipment_types et ON et.equipment_type_id = ei.equipment_type_id
GROUP BY g.city, et.name
ORDER BY g.city, total_units DESC;


-- EXCEL EXPORT (one-click export from the requirements)

-- 19. One row per gym with everything an admin would want in a spreadsheet
--     The backend runs this and sends it back as a .csv file, which opens in an excel file
--     In Supabase you can also run it and click Export > CSV above the result

SELECT g.gym_id, g.name, g.street_address, g.city, g.state, g.zip_code,
  m.name AS municipality, m.plan_tier,
  g.wheelchair_accessible, g.is_featured,
  (SELECT STRING_AGG(ei.quantity || ' x ' || et.name || ' (' || ei.condition || ')', '; ' ORDER BY et.name)
      FROM equipment_inventory ei
      JOIN equipment_types et ON et.equipment_type_id = ei.equipment_type_id
    WHERE ei.gym_id = g.gym_id)                                AS equipment,
  (SELECT ROUND(AVG(r.rating), 1) FROM reviews_and_ratings r
    WHERE r.gym_id = g.gym_id)                                 AS avg_rating,
  (SELECT COUNT(*) FROM reviews_and_ratings r
    WHERE r.gym_id = g.gym_id)                                 AS review_count,
  (SELECT COUNT(*) FROM maintenance_requests mr
    WHERE mr.gym_id = g.gym_id AND mr.status <> 'resolved')    AS open_repairs

FROM outdoor_gyms g
JOIN municipal_entities m ON m.municipal_id = g.municipal_id
ORDER BY m.name, g.name;
