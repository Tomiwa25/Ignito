-- 004_carousel_studio_images.sql
-- Promote unified warm-travertine studio shots as primary images for Solis Drop Pendant and Molten Signet Band.

UPDATE product_images pi
SET is_primary = FALSE,
    sort_order = pi.sort_order + 1
FROM products p
WHERE pi.product_id = p.id
  AND p.slug IN ('solis-drop-pendant', 'molten-signet-band')
  AND pi.url NOT IN (
    '/images/ignito/solis-drop-pendant.jpg',
    '/images/ignito/molten-signet-band.jpg'
  );

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
SELECT p.id, v.url, v.alt_text, 0, TRUE
FROM (VALUES
  ('solis-drop-pendant', '/images/ignito/solis-drop-pendant.jpg', 'Solis Drop Pendant Necklace on warm travertine stone'),
  ('molten-signet-band', '/images/ignito/molten-signet-band.jpg', 'Molten Signet Band in 18k yellow gold on warm travertine stone')
) AS v(slug, url, alt_text)
JOIN products p ON p.slug = v.slug
WHERE NOT EXISTS (
  SELECT 1 FROM product_images pi WHERE pi.product_id = p.id AND pi.url = v.url
);
