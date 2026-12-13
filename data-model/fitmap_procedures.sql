-- FitMap stored procedures and triggers (PostgreSQL / Supabase)
-- Team: 4915
-- Two stored procedures that run automatically inside the apps MVP features so that the backend doesnt need to call them by hand
--
-- Run in Supabase: SQL Editor > New query > paste this file > Run. Safe to run again.
-- Run it AFTER fitmap_schema.sql and fitmap_seed.sql. Re running the schema file (or npm run reset) drops the tables and these triggers with them, so run this file again after

-- 1. Maintenance requests keep equipment condition up to date
--    MVP feature: visitor reports broken equipment, municipal admin resolves it
--    - New report on working equipment  -> that equipment becomes 'needs_repair'
--    - Request marked 'resolved'         -> resolved_at is stamped and the equipment
--                                           goes back to 'good', so the next visitor sees it working

CREATE OR REPLACE FUNCTION sync_equipment_condition()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status <> 'resolved' THEN
    UPDATE equipment_inventory
       SET condition = 'needs_repair', 
        last_updated = now()
     WHERE gym_id = NEW.gym_id AND equipment_type_id = NEW.equipment_type_id AND condition IN ('good', 'fair');

  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'resolved' AND OLD.status IS DISTINCT FROM 'resolved' THEN
    NEW.resolved_at := COALESCE(NEW.resolved_at, now());

    UPDATE equipment_inventory
       SET condition = 'good',
        last_updated = now()
     WHERE gym_id = NEW.gym_id
       AND equipment_type_id = NEW.equipment_type_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_equipment_condition ON maintenance_requests;
CREATE TRIGGER trg_sync_equipment_condition
  BEFORE INSERT OR UPDATE OF status ON maintenance_requests
  FOR EACH ROW
  EXECUTE FUNCTION sync_equipment_condition();


-- 2. Trainer bookings calculate FitMaps commission
--    MVP feature: revenue reporting. Every bookings platform_fee is set to 15% of the session price, so the commission in the revenue report is always calculated the same way, whatever the app sends

CREATE OR REPLACE FUNCTION set_platform_fee()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.platform_fee := ROUND(NEW.price * 0.15, 2);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_platform_fee ON trainer_bookings;
CREATE TRIGGER trg_set_platform_fee
  BEFORE INSERT OR UPDATE OF price ON trainer_bookings
  FOR EACH ROW
  EXECUTE FUNCTION set_platform_fee();


-- Check: both triggers are installed
SELECT event_object_table AS table_name, trigger_name, STRING_AGG(event_manipulation, ', ') AS fires_on
FROM information_schema.triggers
WHERE trigger_name IN ('trg_sync_equipment_condition', 'trg_set_platform_fee')
GROUP BY event_object_table, trigger_name;
