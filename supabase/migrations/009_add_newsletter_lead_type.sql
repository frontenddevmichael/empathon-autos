-- Allow newsletter signups to be stored as their own lead type.
--
-- The footer newsletter form inserts into `leads` with type 'newsletter',
-- which the original CHECK constraint did not list, so every signup failed
-- with a constraint violation (the form also had to work around the NOT NULL
-- `phone` column — see Footer.tsx). Run this in the Supabase SQL editor.
--
-- Safe to run more than once.

ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_type_check;

ALTER TABLE leads ADD CONSTRAINT leads_type_check
  CHECK (type IN ('enquiry','test-drive','corporate-quote','pre-order','contact','ev-enquiry','newsletter'));
