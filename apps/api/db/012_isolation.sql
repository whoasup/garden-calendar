CREATE INDEX plants_garden ON plants(garden_id);
ALTER TABLE plants ENABLE ROW LEVEL SECURITY;
ALTER TABLE plants FORCE ROW LEVEL SECURITY;
ALTER TABLE waterings ENABLE ROW LEVEL SECURITY;
ALTER TABLE waterings FORCE ROW LEVEL SECURITY;
CREATE POLICY member_plants ON plants USING (
  garden_id IN (SELECT garden_id FROM memberships WHERE account_id=actor_id())
);
CREATE POLICY member_history ON waterings USING (
  EXISTS(SELECT 1 FROM plants WHERE plants.id=waterings.plant_id)
);
