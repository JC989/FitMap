-- FitMap views for the tableau admin dashboard (popular Gyms, maintenance, ratings)
-- Team: 4915
-- Run once in Supabase: SQL Editor > New query > paste this file > Run
-- Then export each view as a CSV:  SELECT * FROM tableau_popular_gyms;  > Run > Export > CSV
-- Views hold no data of their own, they always show the current data in the tables
-- No emails or passwords are included, since the tbleau public dashboard is public
-- security_invoker = true makes each view follow the same access rules (RLS) as its tables

-- Popular Gyms: one row per gym, with latitude/longitude so tableau can draw a map

CREATE OR REPLACE VIEW tableau_popular_gyms WITH (security_invoker = true) AS
SELECT g.gym_id,
     g.name AS gym,
     g.city,
     g.state,
     m.name AS municipality,
     m.plan_tier,
     g.latitude,
     g.longitude,
     g.is_featured,
     g.wheelchair_accessible,
     COALESCE(r.review_count, 0)    AS review_count,
     r.avg_rating,
     COALESCE(b.trainer_sessions, 0) AS trainer_sessions,
     COALESCE(r.review_count, 0) + COALESCE(b.trainer_sessions, 0) AS popularity_score
FROM outdoor_gyms g
JOIN municipal_entities m ON m.municipal_id = g.municipal_id
LEFT JOIN (SELECT gym_id, COUNT(*) AS review_count, ROUND(AVG(rating), 2) AS avg_rating
     FROM reviews_and_ratings GROUP BY gym_id) r ON r.gym_id = g.gym_id
LEFT JOIN (SELECT gym_id, COUNT(*) AS trainer_sessions
     FROM trainer_bookings WHERE status <> 'cancelled' GROUP BY gym_id) b ON b.gym_id = g.gym_id;

-- Maintenance: one row per repair request, days_open counts up to today for unfinished requests, days_to_fix is for resolved ones

CREATE OR REPLACE VIEW tableau_maintenance WITH (security_invoker = true) AS
SELECT mr.request_id,
     g.name AS gym,
     g.city,
     et.name AS equipment,
     et.category AS equipment_category,
     ei.condition AS current_condition,
     mr.status,
     (mr.created_at    AT TIME ZONE 'America/New_York')::date AS reported_on,
     (mr.scheduled_for AT TIME ZONE 'America/New_York')::date AS scheduled_on,
     (mr.resolved_at   AT TIME ZONE 'America/New_York')::date AS resolved_on,
     CASE WHEN mr.status <> 'resolved'
          THEN (now() AT TIME ZONE 'America/New_York')::date - (mr.created_at AT TIME ZONE 'America/New_York')::date END AS days_open,
     CASE WHEN mr.status = 'resolved'
          THEN (mr.resolved_at AT TIME ZONE 'America/New_York')::date
          - (mr.created_at  AT TIME ZONE 'America/New_York')::date END AS days_to_fix
FROM maintenance_requests mr
JOIN outdoor_gyms g         ON g.gym_id = mr.gym_id
JOIN equipment_types et     ON et.equipment_type_id = mr.equipment_type_id
JOIN equipment_inventory ei ON ei.gym_id = mr.gym_id AND ei.equipment_type_id = mr.equipment_type_id;

-- Ratings: one row per review (no usernames), for rating charts and trends

CREATE OR REPLACE VIEW tableau_ratings WITH (security_invoker = true) AS
SELECT g.gym_id,
     g.name AS gym,
     g.city,
     r.rating,
     (r.created_at AT TIME ZONE 'America/New_York')::date AS reviewed_on,
     u.role AS reviewer_role
FROM reviews_and_ratings r
JOIN outdoor_gyms g ON g.gym_id = r.gym_id
JOIN users u ON u.user_id = r.user_id;
