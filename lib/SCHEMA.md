# Database schema

`schema.sql` is the source of truth. Apply it with `npm run db:migrate`, which also copies
`storefront/themes/*` into the `themes` table. Both steps are safe to rerun.

A **tenant** is one store (restaurant). Everything a store owns carries its `tenant_id`.

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ tenants : owns
  themes ||--o{ tenants : "chosen by"
  tenants ||--o{ store_roles : defines
  tenants ||--o{ store_staff : employs
  store_roles |o--o{ store_staff : "given to"
  tenants ||--|| store_settings : has
  tenants ||--o| theme_overrides : customises
  tenants ||--o{ branches : has
  branches ||--o{ branch_hours : opens
  tenants ||--o{ hero_banners : shows
  tenants ||--o{ categories : has
  categories |o--o{ products : groups
  products ||--o{ product_variants : "sizes"
  products ||--o{ product_option_groups : offers
  option_groups ||--o{ product_option_groups : "linked to"
  option_groups ||--o{ options : contains
  tenants ||--o{ customers : serves
  tenants ||--o{ promo_codes : issues
  tenants ||--o{ orders : receives
  customers |o--o{ orders : places
  branches |o--o{ orders : fulfils
  promo_codes |o--o{ orders : discounts
  orders ||--o{ order_items : contains
  products ||--o{ order_items : "sold as"
  order_items ||--o{ order_item_options : with
  orders ||--o{ order_status_history : tracks
  orders ||--o{ payments : "paid by"
  products ||--o{ reviews : rated
  tenants ||--o{ newsletter_subscribers : collects
```

## Loading a store's website

1. Find the tenant by `slug`.
2. Join `themes` on `tenants.theme_id` for the base `tokens` and `layout`.
3. Merge `theme_overrides` for that tenant on top (`lib/theme/mergeTheme.ts`).
4. Load `store_settings`, `branches`, `hero_banners`, `categories`, and `storefront_products`.

Until a store saves its menu (`store_settings.menu_saved_at` is NULL), the storefront shows the sample
dishes in `data/`.

## Connected to the app so far

Themes, store details (`store_settings`, the primary `branches` row) and the menu (`categories`,
`products`, including discounts). Checkout does not write `orders` yet, and no screen edits variants,
add-on groups, opening-hour rows, banners, promo codes or reviews.

## Rules to follow in application code

- Everything behind a dashboard panel checks access with `getStoreForPanel` (`lib/access/store.ts`): the owner
  passes, staff only when their role lists the panel. Things only the owner may do use `getTenantBySlugForUser`.
- Read menus from the `storefront_products` view: `final_price` already applies a running discount.
- To remove a product, set `archived_at`. A product that has been ordered cannot be deleted.
- Before deleting a category, move its products elsewhere or clear their `category_id`, archived ones included.
- Do not set `order_number`; a trigger assigns it per store. Status history is also automatic.
- Insert an order and its items in one transaction. Compute prices on the server, never trust the cart.
- `pg` returns `NUMERIC` columns as strings; convert before doing arithmetic.
- Increase `promo_codes.usage_count` in the same transaction as the order.

## Not modelled yet

POS terminals, kitchen stations, ingredient inventory, loyalty,
forecasting, and subscription billing. The app has no screens for these yet.
