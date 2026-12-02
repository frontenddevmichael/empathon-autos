-- Additional home-page testimonials.
--
-- The home page renders up to six published testimonials with their star
-- rating; the table only had three rows. These three are PLACEHOLDER rows —
-- replace the quotes/names with client-approved copy before or shortly after
-- running this. Marked with sort_order so they sit alongside the existing
-- entries (sort_order 1, 4, 6).
--
-- Run in the Supabase SQL editor. Safe to run once; re-running would duplicate
-- rows (there is no unique key on name+quote).

INSERT INTO testimonials (name, company, rating, quote, is_published, sort_order, created_at) VALUES
(
  'Aisha Bello',
  'Ikoyi, Lagos',
  5,
  'They walked me through every step of the import and clearing process. The car matched the inspection report exactly — no surprises on delivery.',
  true,
  2,
  now()
),
(
  'Oluwaseun Adeyemi',
  'Accra, Ghana',
  4,
  'Smooth pre-order from start to finish. Communication could be a little faster, but the vehicle and paperwork were exactly as promised.',
  true,
  3,
  now()
),
(
  'Ngozi Okafor',
  'Abuja, FCT',
  5,
  'Third car I have bought from Empathon. Honest pricing, clear history on every unit, and they never push you into a decision.',
  true,
  5,
  now()
);
