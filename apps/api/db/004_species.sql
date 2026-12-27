CREATE TYPE plant_icon AS ENUM ('leaf','sprout','flower','flower-2','tree-pine','tree-deciduous','trees','clover');
CREATE TABLE species (
  key text PRIMARY KEY CHECK (key ~ '^[a-z0-9-]{1,80}$'),
  name_en text NOT NULL CHECK (char_length(name_en) BETWEEN 1 AND 80),
  name_ru text NOT NULL CHECK (char_length(name_ru) BETWEEN 1 AND 80),
  latin_name text NOT NULL,
  icon plant_icon NOT NULL
);
