ALTER TABLE invites ADD COLUMN id uuid UNIQUE NOT NULL DEFAULT gen_random_uuid();
