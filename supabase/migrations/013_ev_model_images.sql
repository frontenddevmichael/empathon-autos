-- Client feedback: the EV page had no model pictures. The live `ev_models`
-- CMS row did not carry an `img` field, so every model card rendered empty.
-- Attach the local, bundled photos (public/ev/*) and normalise the Naira
-- symbol, which had been entered as a plain "N".
INSERT INTO public.content_blocks (page_key, title, body)
VALUES (
  'ev',
  'ev_models',
  $json$[{"name":"Mercedes-Benz EQS","range":"680 km","power":"516 hp","tag":"Luxury Sedan","price":"₦85M+","img":"/ev/mercedes-eqs.jpg"},{"name":"Mercedes-Benz EQE","range":"620 km","power":"288 hp","tag":"Executive Sedan","price":"₦65M+","img":"/ev/mercedes-eqe.jpg"},{"name":"BMW iX","range":"600 km","power":"516 hp","tag":"Luxury SUV","price":"₦75M+","img":"/ev/bmw-ix.jpg"},{"name":"Tesla Model S","range":"650 km","power":"670 hp","tag":"Performance Sedan","price":"₦80M+","img":"/ev/tesla-model-s.jpg"},{"name":"Mercedes-Benz EQB","range":"440 km","power":"215 hp","tag":"Family SUV","price":"₦55M+","img":"/ev/mercedes-eqb.jpg"},{"name":"BMW i4","range":"520 km","power":"335 hp","tag":"Sport Sedan","price":"₦60M+","img":"/ev/bmw-i4.jpg"}]$json$
)
ON CONFLICT (page_key, title) DO UPDATE
SET body = EXCLUDED.body;
