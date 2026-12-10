-- The public inventory is the Drive-photo collection. A vehicle belongs in it
-- only when it has a primary Drive-hosted photo; everything else is hidden
-- from the public list. Drafting is reversible, so the stock record is kept
-- and can be published again once photos are uploaded.
--
-- Commit c9cdd97 added the display filter; this makes the rule explicit in the
-- data so counts, pagination and any other consumer agree on the catalogue.

UPDATE public.vehicles v
SET status = 'draft',
    updated_at = now()
WHERE v.status NOT IN ('draft', 'sold')
  AND NOT EXISTS (
    SELECT 1
    FROM public.vehicle_media m
    WHERE m.vehicle_id = v.id
      AND m.is_primary = true
      AND m.url LIKE '%googleusercontent.com/d/%'
  );
