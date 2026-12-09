-- Client feedback: the Lexus GX460 showed a price where it should read
-- "Price on request". A stored price of 0 renders as "Price on request" in
-- src/lib/format.ts, so clear the figure rather than inventing a number.
UPDATE public.vehicles
SET price = 0
WHERE make = 'Lexus'
  AND model = 'GX460';
