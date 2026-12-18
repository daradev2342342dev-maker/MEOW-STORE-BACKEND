-- ============================================================
-- MEOW STORE - INITIAL SEED DATA
-- ============================================================

-- Roles
INSERT INTO roles (name, description) VALUES
  ('SUPER_ADMIN', 'Full system access'),
  ('ADMIN', 'Store and catalog management'),
  ('STAFF', 'Order processing and customer support'),
  ('CUSTOMER', 'Standard customer account')
ON CONFLICT (name) DO NOTHING;

-- Categories
INSERT INTO game_categories (name, slug, display_order) VALUES
  ('MOBA', 'moba', 1),
  ('Battle Royale', 'battle-royale', 2),
  ('RPG & Open World', 'rpg', 3),
  ('Sandbox', 'sandbox', 4),
  ('Sports', 'sports', 5)
ON CONFLICT (slug) DO NOTHING;

-- Product Packages
INSERT INTO product_packages (name, slug, display_order) VALUES
  ('Popular', 'popular', 1),
  ('Diamonds', 'diamonds', 2),
  ('Membership', 'membership', 3),
  ('Weekly', 'weekly', 4),
  ('Monthly', 'monthly', 5),
  ('Special Packages', 'special', 6)
ON CONFLICT (slug) DO NOTHING;

-- Payment Methods
INSERT INTO payment_methods (code, name, description, is_active, display_order) VALUES
  ('ABA_KHQR', 'ABA KHQR', 'Instant QR scan with ABA Mobile or any Bakong KHQR app', TRUE, 1),
  ('ABA_PAYWAY', 'ABA PayWay', 'Pay securely via ABA PayWay Checkout', TRUE, 2)
ON CONFLICT (code) DO NOTHING;

-- Games (All 8 Popular Games)
INSERT INTO games (name, slug, publisher, description, image_url, is_featured, is_popular, is_active, display_order) VALUES
  ('Mobile Legends KH', 'mobile-legends', 'Moonton', 'Instant MLBB Diamonds & Weekly Diamond Pass.', '/images/mobile-legends.jpg', TRUE, TRUE, TRUE, 1),
  ('Magic Chess', 'magic-chess', 'Moonton', 'Instant Magic Chess: Go Go Diamonds & Passes.', '/images/magic-chess.jpg', TRUE, TRUE, TRUE, 2),
  ('Roblox Gift Card - Code', 'roblox-gift-card', 'Roblox Corp', 'Instant Roblox Digital Gift Card & Robux Codes.', '/images/roblox-gift-card.jpg', TRUE, TRUE, TRUE, 3),
  ('Free Fire', 'free-fire', 'Garena', 'Fast Free Fire Diamonds & Memberships.', '/images/free-fire.jpg', TRUE, TRUE, TRUE, 4),
  ('Genshin Impact', 'genshin-impact', 'HoYoverse', 'Genesis Crystals & Blessing of the Welkin Moon.', '/images/genshin-impact.jpg', TRUE, TRUE, TRUE, 5),
  ('Honor of Kings', 'honor-of-kings', 'Level Infinite', 'Instant Tokens for Honor of Kings.', '/images/honor-of-kings.jpg', TRUE, TRUE, TRUE, 6),
  ('Mobile Legends SG/MY', 'mobile-legends-sgmy', 'Moonton', 'Instant MLBB SG/MY Diamonds & Weekly Diamond Pass.', '/images/mobile-legends-sgmy.jpg', TRUE, TRUE, TRUE, 7),
  ('Mobile Legends PH', 'mobile-legends-ph', 'Moonton', 'Instant MLBB PH Diamonds & Weekly Diamond Pass.', '/images/mobile-legends-ph.jpg', TRUE, TRUE, TRUE, 8),
  ('Roblox SEND', 'roblox-send', 'Roblox Corp', 'Robux sent straight to your Roblox username.', '/images/roblox-send.jpg', TRUE, TRUE, TRUE, 9)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url,
  is_featured = EXCLUDED.is_featured,
  is_popular = EXCLUDED.is_popular,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;

-- Game Account Fields
INSERT INTO game_account_fields (game_id, field_key, field_label, field_type, placeholder, is_required, display_order)
SELECT id, 'player_id', 'Player ID (User ID)', 'text', 'e.g. 123456789', TRUE, 1 FROM games WHERE slug = 'mobile-legends'
ON CONFLICT DO NOTHING;

INSERT INTO game_account_fields (game_id, field_key, field_label, field_type, placeholder, is_required, display_order)
SELECT id, 'server_id', 'Server ID (Zone ID)', 'text', 'e.g. 1234', TRUE, 2 FROM games WHERE slug = 'mobile-legends'
ON CONFLICT DO NOTHING;

INSERT INTO game_account_fields (game_id, field_key, field_label, field_type, placeholder, is_required, display_order)
SELECT id, 'player_id', 'Roblox Username', 'text', 'e.g. Builderman', TRUE, 1 FROM games WHERE slug = 'roblox-send'
ON CONFLICT DO NOTHING;

INSERT INTO game_account_fields (game_id, field_key, field_label, field_type, placeholder, is_required, display_order)
SELECT id, 'player_id', 'Player ID', 'text', 'e.g. 9876543210', TRUE, 1 FROM games WHERE slug IN ('free-fire', 'pubg-mobile', 'honor-of-kings', 'efootball')
ON CONFLICT DO NOTHING;

INSERT INTO game_account_fields (game_id, field_key, field_label, field_type, placeholder, is_required, display_order)
SELECT id, 'player_id', 'UID', 'text', 'e.g. 800123456', TRUE, 1 FROM games WHERE slug = 'genshin-impact'
ON CONFLICT DO NOTHING;

INSERT INTO game_account_fields (game_id, field_key, field_label, field_type, placeholder, is_required, display_order)
SELECT id, 'server_id', 'Server', 'select', 'Select Server', TRUE, 2 FROM games WHERE slug = 'genshin-impact'
ON CONFLICT DO NOTHING;

-- Sample Products for Mobile Legends
INSERT INTO products (game_id, package_id, name, sku, currency_amount, cost_price, selling_price, original_price, discount_percent, is_best_seller, display_order)
SELECT g.id, p.id, '86 Diamonds', 'MLBB-86', '86 Diamonds', 1.20, 1.49, 1.75, 15, TRUE, 1
FROM games g, product_packages p WHERE g.slug = 'mobile-legends' AND p.slug = 'popular'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (game_id, package_id, name, sku, currency_amount, cost_price, selling_price, original_price, discount_percent, is_best_seller, display_order)
SELECT g.id, p.id, '172 Diamonds', 'MLBB-172', '172 Diamonds', 2.40, 2.89, 3.30, 12, TRUE, 2
FROM games g, product_packages p WHERE g.slug = 'mobile-legends' AND p.slug = 'diamonds'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (game_id, package_id, name, sku, currency_amount, cost_price, selling_price, original_price, discount_percent, is_best_seller, display_order)
SELECT g.id, p.id, 'Weekly Diamond Pass', 'MLBB-WDP', 'Weekly Pass', 1.50, 1.85, 2.10, 12, TRUE, 3
FROM games g, product_packages p WHERE g.slug = 'mobile-legends' AND p.slug = 'weekly'
ON CONFLICT (sku) DO NOTHING;

-- Sample Coupon
INSERT INTO coupons (code, discount_type, discount_value, min_purchase, max_discount, is_active)
VALUES ('MEOW10', 'PERCENTAGE', 10, 2.00, 5.00, TRUE)
ON CONFLICT (code) DO NOTHING;

-- Default Site Content
INSERT INTO site_content (section_key, content) VALUES
  ('hero', '{"headline": "Instant Game Top-Ups, Kawaii Prices!", "subheadline": "Play More, Pay Less! Fast, secure, 24/7 automated delivery via ABA PayWay & KHQR.", "ctaText": "Top Up Now"}'::jsonb),
  ('settings', '{"siteName": "MEOW STORE", "slogan": "Play More, Pay Less!", "currency": "USD", "supportEmail": "support@meowstore.gg", "telegram": "https://t.me/meowstore"}'::jsonb)
ON CONFLICT (section_key) DO NOTHING;
