-- Aggregate once even before a bulk import has fresh planner statistics.
CREATE OR REPLACE FUNCTION plant_overview(p_today date)
RETURNS TABLE (plant_id uuid, last_watered_on date, next_due_on date, delta_days integer, status text)
LANGUAGE sql STABLE AS $$
  WITH dates AS (
    SELECT p.id, w.last_day, w.last_day + p.interval_days AS due
    FROM plants p LEFT JOIN (
      SELECT plant_id, max(watered_on) AS last_day FROM waterings GROUP BY plant_id
    ) w ON w.plant_id=p.id
  )
  SELECT id, last_day, due, due - p_today,
    CASE WHEN due IS NULL THEN NULL
         WHEN due < p_today THEN 'overdue'
         WHEN due = p_today THEN 'today'
         ELSE 'upcoming' END
  FROM dates
$$;
