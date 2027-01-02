ALTER TABLE instance ADD COLUMN account_limit integer CHECK (account_limit > 0);
