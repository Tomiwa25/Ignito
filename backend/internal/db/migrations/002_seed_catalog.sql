-- 002_seed_catalog.sql
-- Idempotent seed of the IGNITO sculptural fine jewelry catalog (NGN kobo + USD cents).

INSERT INTO categories (slug, name, description, sort_order)
VALUES
  ('earrings', 'Earrings', 'Molten gold hoops, baroque pearl drops, and sculptural climbers designed to catch soft light.', 1),
  ('rings', 'Rings', 'Hand-carved open silhouettes, signet forms, and organic pearl bands forged in recycled 18k gold.', 2),
  ('necklaces', 'Necklaces', 'Chains, fluid collars, and heirloom pendants proportioned for effortless layering.', 3)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (
  slug, name, subtitle, description, material, care_notes, provenance_note,
  badge, artwork_key, base_price_ngn_kobo, base_price_usd_cents,
  is_featured, is_new_arrival, is_best_seller, status
)
VALUES
  (
    'organic-hoop-pearl-earrings',
    'Organic Hoop Pearl Earrings',
    'Sculptural molten hoop with suspended freshwater pearl',
    'Cast from hand-carved wax to preserve subtle wave irregularities, our signature hoop pairs warm 18k gold vermeil over sterling silver with a uniquely contoured freshwater pearl drop.',
    '18k Gold & Baroque Pearl',
    'Wipe gently with a dry lint-free cloth after wear. Store separately away from perfumes and moisture.',
    'Lost-wax cast in small studio editions of 40 pairs, finished and individually balanced by hand.',
    'Best Seller',
    'pearl-hoop',
    95000000, 75000,
    TRUE, TRUE, TRUE, 'active'
  ),
  (
    'liquid-gold-ear-climbers',
    'Liquid Gold Ear Climbers',
    'Sweeping sculptural contour tracing the natural ear curve',
    'Engineered with a feathered center-of-gravity pin, these fluid climbers mirror molten gold catching golden-hour light without tugging or heavy backing hardware.',
    '18k Recycled Gold',
    'Polish gently with a soft jeweler cloth. Avoid abrasive sprays and ultrasonic cleaners.',
    'Hand-forged from certified recycled gold billet and mirror-burnished over three stages.',
    'New',
    'ear-climber',
    82000000, 65000,
    TRUE, TRUE, FALSE, 'active'
  ),
  (
    'mismatched-fluidity-studs',
    'Mismatched Fluidity Studs',
    'Asymmetric sculptural studs with obsidian onyx cabochon',
    'Two quiet counterparts—one taut organic droplet, one dark-stone cabochon halo—crafted to bring intentional balance to everyday minimalism.',
    '18k Gold & Black Onyx',
    'Remove prior to bathing or sleeping. Keep cabochon faces protected in the suede pouch provided.',
    'Natural onyx stones hand-selected for deep satin luster and bezel-set for lifetime security.',
    'Best Seller',
    'fluidity-stud',
    69000000, 55000,
    TRUE, FALSE, TRUE, 'active'
  ),
  (
    'baroque-pearl-open-ring-ii',
    'Baroque Pearl Open Ring II',
    'Architectural open band cradling an irregular baroque pearl',
    'Our spotlight silhouette pairs a sweeping tapered gold ribbon with an luminous off-round baroque pearl—meant to float cleanly along the finger as a solitary statement.',
    '18k Gold & Baroque Pearl',
    'Avoid knocking the pearl against hard surfaces. Apply creams and fragrances before putting on.',
    'Each freshwater pearl is matched by nacre glow and natural silhouette; no two rings are identical.',
    'New',
    'pearl-ring',
    98000000, 78000,
    TRUE, TRUE, TRUE, 'active'
  ),
  (
    'molten-signet-band',
    'Molten Signet Band',
    'Softly undulating architectural band with satin interior',
    'Reimagining the classic signet without sharp corners, this weighted ring features a subtly rippled dome and comfort-fit satin inner chamber for seamless daily wear.',
    '18k Recycled Gold',
    'Clean in lukewarm water with mild soap and pat completely dry.',
    'Solidly cast with hallmarked interior stamp and individual edition serial number.',
    'Best Seller',
    'signet-ring',
    79000000, 62000,
    TRUE, FALSE, TRUE, 'active'
  ),
  (
    'aura-wrap-sculptural-ring',
    'Aura Wrap Sculptural Ring',
    'Intertwining cool sterling silver coil with mirror polish',
    'An airy double-wrap silhouette shaped to embrace the finger in cool rhodium-protected sterling silver with dramatic sculptural negative space.',
    'Sterling Silver',
    'Store in the airtight anti-tarnish pouch included with every IGNITO order.',
    'Hand-drawn sterling wire forged on steel mandrels and buffed to a liquid-chrome finish.',
    '',
    'wrap-ring',
    52000000, 42000,
    FALSE, TRUE, FALSE, 'active'
  ),
  (
    'solis-drop-pendant',
    'Solis Drop Pendant Necklace',
    'Elongated molten droplet suspended on a diamond-cut chain',
    'Weighted just enough to rest smoothly along the collarbone, the Solis pendant catches movement with every step while remaining effortlessly understated.',
    '18k Recycled Gold',
    'Fasten clasp before storing flat to prevent fine chain kinks.',
    'Diamond-cut cable chain soldered link by link to support the hand-cast pendant drop.',
    'Best Seller',
    'solis-pendant',
    86000000, 68000,
    TRUE, FALSE, TRUE, 'active'
  ),
  (
    'flowing-collar-chain',
    'Flowing Collar Chain',
    'Liquid herringbone ribbon crafted to drape like silk',
    'A low-profile architectural collar engineered with articulated flat links that catch uninterrupted light from collar to collarbone.',
    '18k Gold & Sterling Silver',
    'Always lay flat in its presentation box; never bend or fold the collar links.',
    'Articulated Italian-inspired link weave finished with a concealed sculptural box clasp.',
    'New',
    'collar-chain',
    112000000, 89000,
    TRUE, TRUE, FALSE, 'active'
  ),
  (
    'baroque-strand-necklace',
    'Freshwater Baroque Strand',
    'Hand-knotted organic pearl strand with toggle gold bar',
    'An editorial reinterpretation of the classic strand featuring luminous irregular freshwater pearls finished with a custom molten T-bar clasp meant to be worn front or back.',
    '18k Gold & Baroque Pearl',
    'Pearls benefit from skin contact; wipe with a damp soft cloth after evening wear.',
    'Individually knotted on double-spun silk cord with custom-cast 18k gold vermeil hardware.',
    '',
    'pearl-strand',
    108000000, 86000,
    FALSE, TRUE, TRUE, 'active'
  ),
  (
    'monolith-ear-cuff',
    'Monolith Ear Cuff',
    'Minimalist no-piercing sculptural cuff in brushed silver',
    'Featured in our monochrome studio study, the Monolith cuff wraps the helix securely with a smooth anatomical curve and subtle satin sheen.',
    'Sterling Silver',
    'Adjust gently once to fit; avoid repeated bending.',
    'CNC-refined wax core cast in recycled 925 sterling silver with hypoallergenic finish.',
    'New',
    'ear-cuff',
    44000000, 35000,
    TRUE, TRUE, FALSE, 'active'
  )
ON CONFLICT (slug) DO NOTHING;

-- Category mappings
INSERT INTO product_categories (product_id, category_id, sort_order)
SELECT p.id, c.id, m.sort_order
FROM (VALUES
  ('organic-hoop-pearl-earrings', 'earrings', 1),
  ('liquid-gold-ear-climbers', 'earrings', 2),
  ('mismatched-fluidity-studs', 'earrings', 3),
  ('monolith-ear-cuff', 'earrings', 4),
  ('baroque-pearl-open-ring-ii', 'rings', 1),
  ('molten-signet-band', 'rings', 2),
  ('aura-wrap-sculptural-ring', 'rings', 3),
  ('solis-drop-pendant', 'necklaces', 1),
  ('flowing-collar-chain', 'necklaces', 2),
  ('baroque-strand-necklace', 'necklaces', 3)
) AS m(product_slug, category_slug, sort_order)
JOIN products p ON p.slug = m.product_slug
JOIN categories c ON c.slug = m.category_slug
ON CONFLICT (product_id, category_id) DO NOTHING;

-- Variants (SKU-level inventory + dual currency prices)
INSERT INTO product_variants (product_id, sku, label, finish, size, price_ngn_kobo, price_usd_cents, stock_quantity)
SELECT p.id, v.sku, v.label, v.finish, v.size, v.price_ngn_kobo, v.price_usd_cents, v.stock_quantity
FROM (VALUES
  ('organic-hoop-pearl-earrings', 'IGN-ER-001-YG', '18k Gold Vermeil / Standard', '18k Gold', 'Standard', 95000000, 75000, 14),
  ('organic-hoop-pearl-earrings', 'IGN-ER-001-SS', 'Sterling Silver / Standard', 'Sterling Silver', 'Standard', 88000000, 69000, 9),
  ('liquid-gold-ear-climbers', 'IGN-ER-002-YG', '18k Recycled Gold / Pair', '18k Gold', 'Standard', 82000000, 65000, 12),
  ('mismatched-fluidity-studs', 'IGN-ER-003-YG', '18k Gold & Onyx / Pair', '18k Gold', 'Standard', 69000000, 55000, 18),
  ('mismatched-fluidity-studs', 'IGN-ER-003-SS', 'Sterling Silver & Onyx / Pair', 'Sterling Silver', 'Standard', 62000000, 49000, 11),
  ('baroque-pearl-open-ring-ii', 'IGN-RG-001-6', '18k Gold / Size 6', '18k Gold', '6', 98000000, 78000, 7),
  ('baroque-pearl-open-ring-ii', 'IGN-RG-001-7', '18k Gold / Size 7', '18k Gold', '7', 98000000, 78000, 10),
  ('baroque-pearl-open-ring-ii', 'IGN-RG-001-8', '18k Gold / Size 8', '18k Gold', '8', 98000000, 78000, 6),
  ('molten-signet-band', 'IGN-RG-002-6', '18k Recycled Gold / Size 6', '18k Gold', '6', 79000000, 62000, 9),
  ('molten-signet-band', 'IGN-RG-002-7', '18k Recycled Gold / Size 7', '18k Gold', '7', 79000000, 62000, 12),
  ('molten-signet-band', 'IGN-RG-002-9', '18k Recycled Gold / Size 9', '18k Gold', '9', 79000000, 62000, 8),
  ('aura-wrap-sculptural-ring', 'IGN-RG-003-6', 'Sterling Silver / Size 6', 'Sterling Silver', '6', 52000000, 42000, 15),
  ('aura-wrap-sculptural-ring', 'IGN-RG-003-7', 'Sterling Silver / Size 7', 'Sterling Silver', '7', 52000000, 42000, 15),
  ('solis-drop-pendant', 'IGN-NK-001-16', '18k Gold / 16 in', '18k Gold', '16 in', 86000000, 68000, 10),
  ('solis-drop-pendant', 'IGN-NK-001-18', '18k Gold / 18 in', '18k Gold', '18 in', 89000000, 71000, 8),
  ('flowing-collar-chain', 'IGN-NK-002-YG', '18k Gold Vermeil / 16 in', '18k Gold', '16 in', 112000000, 89000, 7),
  ('flowing-collar-chain', 'IGN-NK-002-SS', 'Sterling Silver / 16 in', 'Sterling Silver', '16 in', 98000000, 78000, 9),
  ('baroque-strand-necklace', 'IGN-NK-003-18', 'Baroque Pearl & Gold / 18 in', '18k Gold', '18 in', 108000000, 86000, 6),
  ('monolith-ear-cuff', 'IGN-ER-004-SS', 'Brushed Sterling Silver / Single', 'Sterling Silver', 'One Size', 44000000, 35000, 20),
  ('monolith-ear-cuff', 'IGN-ER-004-YG', '18k Gold Vermeil / Single', '18k Gold', 'One Size', 49000000, 39000, 14)
) AS v(product_slug, sku, label, finish, size, price_ngn_kobo, price_usd_cents, stock_quantity)
JOIN products p ON p.slug = v.product_slug
ON CONFLICT (sku) DO NOTHING;
