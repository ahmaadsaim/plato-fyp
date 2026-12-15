-- Multi-tenant foundation schema
-- Users, tenants, and tenant theme overrides live in PostgreSQL.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  google_sub TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Google-only accounts do not have a local password. Apply safely to existing databases.
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL;

-- When the account's email was proven: by a one-time code, or by Google. NULL means the account
-- can't be used yet. Accounts that existed before this column count as verified: adding it with a
-- default fills them in once, then the default is dropped so new email signups start unverified.
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE users ALTER COLUMN email_verified_at DROP DEFAULT;

-- One-time email codes. Only hashes are stored: the code (salted) and the browser ticket that
-- ties the code screen to this row. A newer code for the same user replaces the older one.
CREATE TABLE IF NOT EXISTS email_verification_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ticket_hash CHAR(64) UNIQUE NOT NULL,
  code_salt TEXT NOT NULL,
  code_hash CHAR(64) NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  consumed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_email_verification_codes_user ON email_verification_codes(user_id);

-- Every code sent, for rate limits per address and per client IP.
CREATE TABLE IF NOT EXISTS email_code_sends (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  ip TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_email_code_sends_email ON email_code_sends(email, sent_at);
CREATE INDEX IF NOT EXISTS idx_email_code_sends_ip ON email_code_sends(ip, sent_at);

-- Opaque, revocable server-side application sessions. Only token hashes are persisted.
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash CHAR(64) UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_active_token ON sessions(token_hash, expires_at) WHERE revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  theme_id TEXT NOT NULL DEFAULT 'modern',
  theme_source TEXT NOT NULL DEFAULT 'LOCAL' CHECK (theme_source IN ('LOCAL', 'DATABASE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS theme_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  tokens_override JSONB NOT NULL DEFAULT '{}'::jsonb,
  layout_override JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Ensure core tenant metadata exists on older databases.
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS theme_id TEXT NOT NULL DEFAULT 'modern';
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS theme_source TEXT NOT NULL DEFAULT 'LOCAL';
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE tenants ALTER COLUMN theme_id SET DEFAULT 'modern';
ALTER TABLE tenants ALTER COLUMN theme_source SET DEFAULT 'LOCAL';
ALTER TABLE tenants ALTER COLUMN theme_source SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.tenants'::regclass
      AND conname = 'tenants_theme_source_check'
  ) THEN
    ALTER TABLE tenants
      ADD CONSTRAINT tenants_theme_source_check
      CHECK (theme_source IN ('LOCAL', 'DATABASE')) NOT VALID;
  END IF;
END $$;

ALTER TABLE theme_overrides
  ADD COLUMN IF NOT EXISTS tokens_override JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS layout_override JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Backfill missing values where rows were created before the theme fields existed.
UPDATE tenants SET theme_id = 'modern' WHERE theme_id IS NULL;
UPDATE tenants SET theme_source = 'LOCAL' WHERE theme_source IS NULL;

-- Indexes for fast tenant lookup and ownership checks.
CREATE INDEX IF NOT EXISTS idx_tenants_slug ON tenants(slug);
CREATE INDEX IF NOT EXISTS idx_tenants_user_id ON tenants(user_id);
CREATE INDEX IF NOT EXISTS idx_tenants_theme_id ON tenants(theme_id);
CREATE INDEX IF NOT EXISTS idx_tenants_theme_source ON tenants(theme_source);
CREATE INDEX IF NOT EXISTS idx_theme_overrides_tenant_id ON theme_overrides(tenant_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_tenant_updated_at ON tenants;
CREATE TRIGGER set_tenant_updated_at
BEFORE UPDATE ON tenants
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS set_theme_override_updated_at ON theme_overrides;
CREATE TRIGGER set_theme_override_updated_at
BEFORE UPDATE ON theme_overrides
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- Themes
-- The catalog an owner picks from when creating a store. `tokens` holds colours,
-- fonts, spacing; `layout` holds the pages and sections. Both match the shapes in
-- lib/theme/types.ts. Built-in rows are loaded by scripts/seed-themes.mjs.
-- ============================================================================

CREATE TABLE IF NOT EXISTS themes (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  version TEXT NOT NULL DEFAULT '1.0.0',
  category TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  preview_image_url TEXT,
  tokens JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(tokens) = 'object'),
  layout JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(layout) = 'object'),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- The default theme must always exist, and so must any theme a store already uses,
-- before tenants.theme_id can reference this table. The seed fills in the JSON.
INSERT INTO themes (id, name) VALUES ('modern', 'Plato Modern') ON CONFLICT (id) DO NOTHING;
INSERT INTO themes (id, name)
SELECT DISTINCT theme_id, theme_id FROM tenants
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.tenants'::regclass AND conname = 'tenants_theme_id_fkey'
  ) THEN
    ALTER TABLE tenants
      ADD CONSTRAINT tenants_theme_id_fkey
      FOREIGN KEY (theme_id) REFERENCES themes(id) ON UPDATE CASCADE;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- Who made a theme and who may use it.
--   visibility: 'public' themes are listed in "Explore themes" for every owner;
--               'private' ones can only be used by their creator.
--   origin:     'platform' (built in) or 'ai' (made from a reference image).
--   status:     'draft' while a theme is being reviewed, 'ready' once named and saved.
-- ----------------------------------------------------------------------------
ALTER TABLE themes ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE themes ADD COLUMN IF NOT EXISTS creator_name TEXT NOT NULL DEFAULT 'Plato';
ALTER TABLE themes ADD COLUMN IF NOT EXISTS visibility TEXT NOT NULL DEFAULT 'public';
ALTER TABLE themes ADD COLUMN IF NOT EXISTS origin TEXT NOT NULL DEFAULT 'platform';
ALTER TABLE themes ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'ready';
ALTER TABLE themes ADD COLUMN IF NOT EXISTS best_for TEXT NOT NULL DEFAULT '';
ALTER TABLE themes ADD COLUMN IF NOT EXISTS check_report JSONB;
ALTER TABLE themes ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.themes'::regclass AND conname = 'themes_visibility_check') THEN
    ALTER TABLE themes ADD CONSTRAINT themes_visibility_check CHECK (visibility IN ('public', 'private'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.themes'::regclass AND conname = 'themes_origin_check') THEN
    ALTER TABLE themes ADD CONSTRAINT themes_origin_check CHECK (origin IN ('platform', 'ai'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.themes'::regclass AND conname = 'themes_status_check') THEN
    ALTER TABLE themes ADD CONSTRAINT themes_status_check CHECK (status IN ('draft', 'ready'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS themes_library_idx ON themes (visibility, status, published_at DESC);

-- Themes an owner has added to their own list (their own and ones taken from "Explore themes").
CREATE TABLE IF NOT EXISTS user_themes (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  theme_id TEXT NOT NULL REFERENCES themes(id) ON DELETE CASCADE ON UPDATE CASCADE,
  added_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, theme_id)
);

-- One row per call to the AI, to cap how much each owner can spend and to see what it cost.
CREATE TABLE IF NOT EXISTS ai_theme_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  model TEXT NOT NULL DEFAULT '',
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  succeeded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE ai_theme_runs ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'theme';
CREATE INDEX IF NOT EXISTS ai_theme_runs_user_idx ON ai_theme_runs (user_id, created_at DESC);

-- ============================================================================
-- Store profile and locations
-- ============================================================================

-- One row per store (created automatically by a trigger below).
CREATE TABLE IF NOT EXISTS store_settings (
  tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  tagline TEXT,
  description TEXT,
  cuisine TEXT,
  logo_url TEXT,
  favicon_url TEXT,
  phone TEXT,
  email TEXT,
  whatsapp TEXT,
  currency_code CHAR(3) NOT NULL DEFAULT 'PKR',
  currency_symbol TEXT NOT NULL DEFAULT 'Rs.',
  currency_position TEXT NOT NULL DEFAULT 'before' CHECK (currency_position IN ('before', 'after')),
  timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
  delivery_fee NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  free_delivery_above NUMERIC(12,2) CHECK (free_delivery_above >= 0),
  min_order_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  delivery_time_min INTEGER CHECK (delivery_time_min >= 0),
  delivery_time_max INTEGER CHECK (delivery_time_max >= 0),
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (tax_rate BETWEEN 0 AND 100),
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(social_links) = 'object'),
  enable_call_to_order BOOLEAN NOT NULL DEFAULT TRUE,
  enable_branch_selector BOOLEAN NOT NULL DEFAULT FALSE,
  enable_order_notes BOOLEAN NOT NULL DEFAULT TRUE,
  enable_whatsapp_order BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (delivery_time_max >= delivery_time_min)
);

-- Opening hours as the owner types them; branch_hours holds the structured form.
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS hours_note TEXT;
-- NULL until the owner first saves a menu; until then the storefront shows sample dishes.
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS menu_saved_at TIMESTAMPTZ;

-- The store's image library. The files live in Cloudinary; dishes and the logo point here by ID.
CREATE TABLE IF NOT EXISTS media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  public_id TEXT NOT NULL UNIQUE,
  -- Delivery address without any resize options; those are added when the image is shown.
  url TEXT NOT NULL,
  name TEXT NOT NULL,
  format TEXT NOT NULL,
  width INTEGER NOT NULL CHECK (width > 0),
  height INTEGER NOT NULL CHECK (height > 0),
  bytes INTEGER NOT NULL CHECK (bytes > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS idx_media_assets_tenant ON media_assets(tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT,
  country TEXT,
  phone TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_branches_one_primary ON branches(tenant_id) WHERE is_primary;

-- day_of_week: 0 = Sunday. closes_at <= opens_at means it closes the next day.
CREATE TABLE IF NOT EXISTS branch_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  opens_at TIME NOT NULL,
  closes_at TIME NOT NULL,
  UNIQUE (branch_id, day_of_week, opens_at)
);

CREATE TABLE IF NOT EXISTS hero_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  title TEXT,
  subtitle TEXT,
  link_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_hero_banners_tenant ON hero_banners(tenant_id, sort_order);

-- ============================================================================
-- Menu
-- Composite (tenant_id, x_id) foreign keys stop one store referencing another
-- store's rows, even if application code gets it wrong. The ones marked DEFERRABLE
-- are checked at commit so that deleting a whole store can cascade in any order.
-- ============================================================================

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  image_url TEXT,
  banner_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, slug),
  UNIQUE (tenant_id, id)
);

-- Products that have been ordered cannot be hard-deleted: set archived_at instead.
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  category_id UUID,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  -- Optional discount: both columns set, or both empty. The window is optional.
  discount_type TEXT CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(12,2) CHECK (discount_value > 0),
  discount_starts_at TIMESTAMPTZ,
  discount_ends_at TIMESTAMPTZ,
  sku TEXT,
  badge TEXT,
  dietary_tags TEXT[] NOT NULL DEFAULT '{}',
  calories INTEGER CHECK (calories >= 0),
  prep_time_minutes INTEGER CHECK (prep_time_minutes >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  -- NULL = stock is not tracked for this product.
  stock_quantity INTEGER CHECK (stock_quantity >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, slug),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, category_id) REFERENCES categories(tenant_id, id) DEFERRABLE INITIALLY DEFERRED,
  CHECK ((discount_type IS NULL) = (discount_value IS NULL)),
  CHECK (discount_type IS DISTINCT FROM 'percentage' OR discount_value <= 100),
  CHECK (discount_type IS DISTINCT FROM 'fixed' OR discount_value <= price),
  CHECK (discount_ends_at > discount_starts_at)
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(tenant_id, category_id, sort_order);

-- Library images in use. image_url / logo_url keep a copy of the address so readers need no join.
-- The (tenant_id, ...) keys stop one store using another store's image.
ALTER TABLE products ADD COLUMN IF NOT EXISTS image_id UUID;
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS logo_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_image_fkey') THEN
    ALTER TABLE products ADD CONSTRAINT products_image_fkey
      FOREIGN KEY (tenant_id, image_id) REFERENCES media_assets(tenant_id, id) DEFERRABLE INITIALLY DEFERRED;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'store_settings_logo_fkey') THEN
    ALTER TABLE store_settings ADD CONSTRAINT store_settings_logo_fkey
      FOREIGN KEY (tenant_id, logo_id) REFERENCES media_assets(tenant_id, id) DEFERRABLE INITIALLY DEFERRED;
  END IF;
END $$;

-- Sizes or flavours. When a product has variants, the chosen variant's price applies.
CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (product_id, name)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_variants_one_default ON product_variants(product_id) WHERE is_default;

-- Add-ons (pick any) and meal options (pick one). applies_to_all = the store-wide
-- list used by products that have no group of the same kind linked to them.
CREATE TABLE IF NOT EXISTS option_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'addon' CHECK (kind IN ('addon', 'meal')),
  min_select INTEGER NOT NULL DEFAULT 0 CHECK (min_select >= 0),
  max_select INTEGER CHECK (max_select >= 1),
  applies_to_all BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, name),
  UNIQUE (tenant_id, id),
  CHECK (max_select >= min_select)
);

CREATE TABLE IF NOT EXISTS options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES option_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (group_id, name)
);

CREATE TABLE IF NOT EXISTS product_option_groups (
  tenant_id UUID NOT NULL,
  product_id UUID NOT NULL,
  group_id UUID NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, group_id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, group_id) REFERENCES option_groups(tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_product_option_groups_group ON product_option_groups(group_id);

-- ============================================================================
-- Customers, promo codes, orders and payments
-- The cart stays in the browser; an order is written at checkout.
-- ============================================================================

-- Storefront customers are per store and are not platform `users`.
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT,
  city TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, phone),
  UNIQUE (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS promo_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  code TEXT NOT NULL CHECK (code = UPPER(code)),
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),
  min_order_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  max_discount_amount NUMERIC(12,2) CHECK (max_discount_amount > 0),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  usage_limit INTEGER CHECK (usage_limit > 0),
  usage_count INTEGER NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, code),
  UNIQUE (tenant_id, id),
  CHECK (discount_type <> 'percentage' OR discount_value <= 100),
  CHECK (usage_count <= usage_limit),
  CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS order_counters (
  tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  last_number BIGINT NOT NULL
);

-- Customer details and prices are copied onto the order so history never changes.
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  order_number BIGINT NOT NULL, -- assigned per store by a trigger
  branch_id UUID,
  customer_id UUID,
  promo_code_id UUID,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  delivery_address TEXT,
  delivery_city TEXT,
  instructions TEXT,
  fulfilment_type TEXT NOT NULL DEFAULT 'delivery' CHECK (fulfilment_type IN ('delivery', 'pickup')),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cod', 'card', 'whatsapp')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'failed', 'refunded')),
  currency_code CHAR(3) NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0),
  discount_total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
  delivery_fee NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  tax_total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (tax_total >= 0),
  total NUMERIC(12,2) NOT NULL CHECK (total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, order_number),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, branch_id) REFERENCES branches(tenant_id, id) DEFERRABLE INITIALLY DEFERRED,
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers(tenant_id, id) DEFERRABLE INITIALLY DEFERRED,
  FOREIGN KEY (tenant_id, promo_code_id) REFERENCES promo_codes(tenant_id, id) DEFERRABLE INITIALLY DEFERRED,
  CHECK (total = subtotal - discount_total + delivery_fee + tax_total),
  CHECK (fulfilment_type <> 'delivery' OR delivery_address IS NOT NULL)
);
-- A long random address for the customer's tracking page and emails; knowing it is the only way in.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS track_token TEXT NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '');
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_track_token ON orders(track_token);
-- Where the order was taken: the online store, or the till (POS) in the restaurant.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'online';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.orders'::regclass AND conname = 'orders_source_check') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_source_check CHECK (source IN ('online', 'pos'));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_orders_recent ON orders(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(tenant_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  order_id UUID NOT NULL,
  product_id UUID NOT NULL,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  variant_name TEXT,
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0), -- after discount, with options
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(12,2) NOT NULL CHECK (line_total >= 0),
  instructions TEXT,
  FOREIGN KEY (tenant_id, order_id) REFERENCES orders(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id) DEFERRABLE INITIALLY DEFERRED,
  CHECK (line_total = unit_price * quantity)
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

CREATE TABLE IF NOT EXISTS order_item_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  option_id UUID REFERENCES options(id) ON DELETE SET NULL,
  group_name TEXT NOT NULL,
  option_name TEXT NOT NULL,
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0)
);
CREATE INDEX IF NOT EXISTS idx_order_item_options_item ON order_item_options(order_item_id);

-- Written by a trigger whenever an order is created or its status changes.
CREATE TABLE IF NOT EXISTS order_status_history (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON order_status_history(order_id);

-- One row per payment attempt. Never store card numbers here, only provider references.
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  provider_reference TEXT,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (provider, provider_reference)
);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

-- ============================================================================
-- Engagement
-- ============================================================================

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  product_id UUID NOT NULL,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id) WHERE is_published;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (email = LOWER(email)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, email)
);

-- ============================================================================
-- Functions, views and triggers
-- ============================================================================

-- Price after the product's discount, if the discount is currently running.
CREATE OR REPLACE FUNCTION discounted_price(
  base NUMERIC, kind TEXT, amount NUMERIC, starts TIMESTAMPTZ, ends TIMESTAMPTZ
) RETURNS NUMERIC AS $$
  SELECT CASE
    WHEN kind IS NULL
      OR (starts IS NOT NULL AND NOW() < starts)
      OR (ends IS NOT NULL AND NOW() >= ends) THEN base
    WHEN kind = 'percentage' THEN ROUND(base * (100 - amount) / 100, 2)
    ELSE GREATEST(base - amount, 0)
  END::NUMERIC(12,2)
$$ LANGUAGE sql STABLE;

-- Non-archived products with the price to charge and their published rating.
-- Dropped first: a view built on p.* cannot be replaced after products gains a column.
DROP VIEW IF EXISTS storefront_products;
CREATE OR REPLACE VIEW storefront_products AS
SELECT
  p.*,
  discounted_price(p.price, p.discount_type, p.discount_value, p.discount_starts_at, p.discount_ends_at) AS final_price,
  r.rating,
  COALESCE(r.review_count, 0) AS review_count
FROM products p
LEFT JOIN (
  SELECT product_id, ROUND(AVG(rating), 1) AS rating, COUNT(*) AS review_count
  FROM reviews WHERE is_published GROUP BY product_id
) r ON r.product_id = p.id
WHERE p.archived_at IS NULL;

CREATE OR REPLACE FUNCTION create_store_settings() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO store_settings (tenant_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS create_tenant_store_settings ON tenants;
CREATE TRIGGER create_tenant_store_settings
AFTER INSERT ON tenants FOR EACH ROW EXECUTE FUNCTION create_store_settings();

INSERT INTO store_settings (tenant_id) SELECT id FROM tenants ON CONFLICT DO NOTHING;

-- Concurrent checkouts for one store queue on the counter row, so numbers never clash.
CREATE OR REPLACE FUNCTION assign_order_number() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO order_counters AS c (tenant_id, last_number) VALUES (NEW.tenant_id, 1001)
  ON CONFLICT (tenant_id) DO UPDATE SET last_number = c.last_number + 1
  RETURNING last_number INTO NEW.order_number;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS assign_order_number ON orders;
CREATE TRIGGER assign_order_number
BEFORE INSERT ON orders FOR EACH ROW EXECUTE FUNCTION assign_order_number();

CREATE OR REPLACE FUNCTION record_order_status() RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO order_status_history (order_id, status) VALUES (NEW.id, NEW.status);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS record_order_status ON orders;
CREATE TRIGGER record_order_status
AFTER INSERT OR UPDATE OF status ON orders FOR EACH ROW EXECUTE FUNCTION record_order_status();

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'themes', 'store_settings', 'branches', 'hero_banners', 'categories', 'products',
    'product_variants', 'option_groups', 'options', 'customers', 'promo_codes', 'orders', 'payments'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON %I', t);
    EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END $$;

-- Each store can send its order emails from its own address. The login details are stored encrypted.
CREATE TABLE IF NOT EXISTS tenant_mail_connections (
  tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('gmail', 'smtp')),
  from_email TEXT NOT NULL,
  secret_enc TEXT NOT NULL,
  last_error TEXT,
  last_sent_at TIMESTAMPTZ,
  connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Storefront assistant: the chat helper customers see on a store's website.
-- No row means the defaults (on, "Plato Assistant").
-- ============================================================================
CREATE TABLE IF NOT EXISTS store_assistants (
  tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  name TEXT NOT NULL DEFAULT 'Plato Assistant',
  -- The owner's picture as a small data: URL. Empty means the default graphic.
  icon TEXT NOT NULL DEFAULT '',
  -- The text of the file the owner uploaded with their own facts and rules.
  instructions TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE store_assistants ALTER COLUMN icon SET DEFAULT '';
ALTER TABLE store_assistants ADD COLUMN IF NOT EXISTS instructions_file TEXT NOT NULL DEFAULT '';

-- One row per customer question, to cap spending and see what it cost. The visitor is a hash, never an address.
CREATE TABLE IF NOT EXISTS store_assistant_runs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  visitor_hash CHAR(64) NOT NULL,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_store_assistant_runs_recent ON store_assistant_runs(tenant_id, created_at DESC);

-- ============================================================================
-- Staff and roles. A store's owner is tenants.user_id and can open everything;
-- everyone else gets only the dashboard panels of their role (lib/access).
-- ============================================================================
CREATE TABLE IF NOT EXISTS store_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  -- Panel ids from lib/access/panels.ts.
  panels TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_store_roles_name ON store_roles(tenant_id, lower(name));

-- Staff are known by email, so the owner can add someone before they sign up. Access starts once an
-- account with that email exists and the email is verified. No role means no access.
CREATE TABLE IF NOT EXISTS store_staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL CHECK (email = LOWER(email)),
  role_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, email),
  FOREIGN KEY (tenant_id, role_id) REFERENCES store_roles(tenant_id, id) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX IF NOT EXISTS idx_store_staff_email ON store_staff(email);
