-- Split colour into exterior and interior.
--
-- `vehicles.colour` has always been the exterior colour (see data/README.md).
-- This adds the missing interior counterpart so the inventory page can offer
-- two distinct colour filters. Existing rows keep their exterior value;
-- interior starts empty and the filter appears once staff record values in
-- the admin vehicle form.
--
-- Run in the Supabase SQL editor. Safe to run more than once.

ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS interior_colour TEXT DEFAULT '';
