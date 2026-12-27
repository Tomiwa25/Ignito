-- 003_product_images.sql
-- Attach curated studio & albertsjewelers.com extracted photography to IGNITO catalog products.

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
SELECT p.id, v.url, v.alt_text, v.sort_order, v.is_primary
FROM (VALUES
  ('organic-hoop-pearl-earrings', '/images/ignito/organic-hoop-pearl-earrings.jpg', 'Organic Hoop Pearl Earrings in 18k gold and baroque pearl', 0, TRUE),
  ('liquid-gold-ear-climbers', '/images/ignito/liquid-gold-ear-climbers.jpg', 'Liquid Gold Ear Climbers on alabaster surface', 0, TRUE),
  ('mismatched-fluidity-studs', '/images/ignito/mismatched-fluidity-studs.jpg', 'Mismatched Fluidity Studs in 18k gold and black onyx', 0, TRUE),
  ('monolith-ear-cuff', '/images/ignito/monolith-ear-cuff.jpg', 'Monolith Ear Cuff brushed sterling silver monochrome study', 0, TRUE),
  ('baroque-pearl-open-ring-ii', '/images/ignito/baroque-pearl-open-ring-ii.jpg', 'Baroque Pearl Open Ring II in 18k yellow gold', 0, TRUE),
  ('baroque-pearl-open-ring-ii', '/images/ignito/664517_0_5b990101.jpg', 'Sculptural yellow gold open-band ring alternate profile', 1, FALSE),
  ('molten-signet-band', '/images/ignito/C01038520_1319713_02505860.jpg', 'Molten Signet Band in high-polished yellow gold', 0, TRUE),
  ('aura-wrap-sculptural-ring', '/images/ignito/C01038524_1319714_97ae0540.jpg', 'Aura Wrap Sculptural Ring in cool polished sterling silver', 0, TRUE),
  ('solis-drop-pendant', '/images/ignito/C01059958_1323640_81740424.png', 'Solis Drop Pendant Necklace front view', 0, TRUE),
  ('solis-drop-pendant', '/images/ignito/C01059958_1323641_cecd445d.png', 'Solis Drop Pendant Necklace angled view', 1, FALSE),
  ('flowing-collar-chain', '/images/ignito/C00398732_10000_22a75111.jpg', 'Flowing Collar Chain sculpted yellow gold links', 0, TRUE),
  ('flowing-collar-chain', '/images/ignito/117443_0_a02b6751.jpg', 'Flowing Collar Chain diamond-cut gold chain detail', 1, FALSE),
  ('baroque-strand-necklace', '/images/ignito/baroque-strand-necklace.jpg', 'Freshwater Baroque Strand necklace with 18k gold T-bar clasp', 0, TRUE),
  ('baroque-strand-necklace', '/images/ignito/117328_0_8f04a172.jpg', 'Companion 14k yellow gold layering box chain', 1, FALSE)
) AS v(slug, url, alt_text, sort_order, is_primary)
JOIN products p ON p.slug = v.slug
WHERE NOT EXISTS (
  SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.url = v.url
);
