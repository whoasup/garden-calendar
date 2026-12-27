-- s08. A Wiki entry shares identity and version with its plant.
ALTER TABLE plants ADD COLUMN care_notes text NOT NULL DEFAULT ''
  CHECK (char_length(care_notes) <= 10000);
