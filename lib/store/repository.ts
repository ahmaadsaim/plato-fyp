import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import type { MenuItem, StoreDetails, StoreMenu } from "./types";
import { findImage, findImageByUrl, importDataUrl } from "@/lib/media/repository";

/**
 * Store profile and menu, in store_settings, branches, categories and products.
 * These use the pool directly: a failed write must reach the caller rather than
 * fall back to the in-memory store behind `query()`.
 */

export class StoreValidationError extends Error {}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function transaction<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

const slugify = (text: string) =>
  text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "item";

// ─── Store details ────────────────────────────────────────────────────────────

export interface StoreProfile extends StoreDetails {
  currencySymbol: string;
  currencyCode: string;
  deliveryFee: number;
  email?: string;
  whatsapp?: string;
  city?: string;
  country?: string;
}

export async function getStoreProfile(tenantId: string): Promise<StoreProfile | null> {
  try {
    const { rows } = await pool.query(
      `SELECT s.*, b.address, b.city, b.country
       FROM store_settings s
       LEFT JOIN branches b ON b.tenant_id = s.tenant_id AND b.is_primary
       WHERE s.tenant_id = $1`,
      [tenantId]
    );
    const row = rows[0];
    if (!row) return null;

    const code = row.currency_code.trim();
    const symbol = row.currency_symbol;
    return {
      logo: row.logo_url ?? undefined,
      logoId: row.logo_id ?? undefined,
      cuisine: row.cuisine ?? undefined,
      phone: row.phone ?? undefined,
      email: row.email ?? undefined,
      whatsapp: row.whatsapp ?? undefined,
      address: row.address || undefined,
      city: row.city ?? undefined,
      country: row.country ?? undefined,
      hours: row.hours_note ?? undefined,
      currency: symbol === code ? code : `${symbol} ${code}`,
      currencySymbol: symbol,
      currencyCode: code,
      deliveryFee: Number(row.delivery_fee),
    };
  } catch (error) {
    console.warn("[storeRepository] Could not load store profile:", (error as Error).message);
    return null;
  }
}

export async function saveStoreDetails(tenantId: string, details: StoreDetails): Promise<void> {
  const columns: Record<string, unknown> = {};
  const text = (value: string) => value.trim() || null;

  // A logo picked from the library is identified by ID; its address comes from our own record.
  if (details.logoId) {
    const image = await findImage(tenantId, details.logoId);
    if (!image) throw new StoreValidationError("That logo is no longer in your library.");
    columns.logo_url = image.url;
    columns.logo_id = image.id;
  } else if (details.logo !== undefined) {
    // A directly uploaded logo is moved into the library when Cloudinary is set up.
    const saved = await importDataUrl(tenantId, details.logo, "Store logo");
    const url = saved?.url ?? text(details.logo);
    columns.logo_url = url;
    columns.logo_id = saved?.id ?? (url ? (await findImageByUrl(tenantId, url))?.id : null) ?? null;
  }
  if (details.cuisine !== undefined) columns.cuisine = text(details.cuisine);
  if (details.phone !== undefined) columns.phone = text(details.phone);
  if (details.hours !== undefined) columns.hours_note = text(details.hours);
  if (details.currency?.trim()) {
    const [symbol, code = symbol] = details.currency.trim().split(/\s+/);
    if (!/^[A-Z]{3}$/.test(code)) throw new StoreValidationError("Unknown currency.");
    columns.currency_symbol = symbol;
    columns.currency_code = code;
  }
  if (details.deliveryFee !== undefined) {
    if (!(details.deliveryFee >= 0)) throw new StoreValidationError("Delivery fee cannot be negative.");
    columns.delivery_fee = details.deliveryFee;
  }

  await transaction(async (client) => {
    if (details.name?.trim()) {
      await client.query("UPDATE tenants SET name = $2 WHERE id = $1", [tenantId, details.name.trim()]);
    }

    const names = Object.keys(columns);
    if (names.length > 0) {
      await client.query(
        `INSERT INTO store_settings (tenant_id, ${names.join(", ")})
         VALUES ($1, ${names.map((_, i) => `$${i + 2}`).join(", ")})
         ON CONFLICT (tenant_id) DO UPDATE SET ${names.map((n) => `${n} = EXCLUDED.${n}`).join(", ")}`,
        [tenantId, ...Object.values(columns)]
      );
    }

    if (details.address !== undefined) {
      const address = details.address.trim();
      const updated = await client.query(
        "UPDATE branches SET address = $2 WHERE tenant_id = $1 AND is_primary",
        [tenantId, address]
      );
      if (updated.rowCount === 0 && address) {
        await client.query(
          "INSERT INTO branches (tenant_id, name, address, is_primary) VALUES ($1, 'Main', $2, TRUE)",
          [tenantId, address]
        );
      }
    }
  });
}

// ─── Menu ─────────────────────────────────────────────────────────────────────

export interface PublishedItem extends MenuItem {
  categoryId: string;
  /** Price after any running discount. `price` is the list price. */
  finalPrice: number;
  featured: boolean;
  rating?: number;
}

export interface PublishedMenu {
  items: PublishedItem[];
  categories: { id: string; slug: string; name: string; description: string; image?: string; icon?: string }[];
}

/** Returns null until the owner has saved a menu (or if the database is unreachable). */
export async function getStoreMenu(tenantId: string): Promise<PublishedMenu | null> {
  try {
    const saved = await pool.query(
      "SELECT 1 FROM store_settings WHERE tenant_id = $1 AND menu_saved_at IS NOT NULL",
      [tenantId]
    );
    if (saved.rowCount === 0) return null;

    const [categories, products] = await Promise.all([
      pool.query(
        `SELECT id, slug, name, description, image_url, icon FROM categories
         WHERE tenant_id = $1 AND is_active ORDER BY sort_order, name`,
        [tenantId]
      ),
      pool.query(
        `SELECT p.*, c.name AS category_name
         FROM storefront_products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.tenant_id = $1 ORDER BY p.sort_order, p.created_at`,
        [tenantId]
      ),
    ]);

    return {
      categories: categories.rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description ?? "",
        image: row.image_url ?? undefined,
        icon: row.icon ?? undefined,
      })),
      items: products.rows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        price: Number(row.price),
        finalPrice: Number(row.final_price),
        category: row.category_name ?? "",
        categoryId: row.category_id ?? "",
        image: row.image_url ?? "",
        imageId: row.image_id ?? undefined,
        isAvailable: row.is_available,
        featured: row.is_featured,
        badge: row.badge ?? undefined,
        dietary: row.dietary_tags,
        discountType: row.discount_type ?? undefined,
        discountValue: row.discount_value === null ? undefined : Number(row.discount_value),
        rating: row.rating === null ? undefined : Number(row.rating),
      })),
    };
  } catch (error) {
    console.warn("[storeRepository] Could not load menu:", (error as Error).message);
    return null;
  }
}

function validateItem(item: MenuItem): MenuItem {
  const name = item.name?.trim();
  if (!name) throw new StoreValidationError("Every dish needs a name.");
  if (!(item.price >= 0 && item.price < 1e10)) {
    throw new StoreValidationError(`"${name}" has an invalid price.`);
  }
  if (item.discountType) {
    const value = item.discountValue ?? 0;
    const limit = item.discountType === "percentage" ? 100 : item.price;
    if (!(value > 0 && value <= limit)) {
      throw new StoreValidationError(`The discount on "${name}" must be above 0 and at most ${limit}.`);
    }
  }
  const image = item.image?.trim() ?? "";
  if (image && !/^(https?:\/\/|\/|data:image\/)/i.test(image)) {
    throw new StoreValidationError(`"${name}" needs an image address starting with http:// or https://.`);
  }
  return { ...item, name, image };
}

/** Makes the stored menu match what the owner sees: the list sent is the whole menu. */
export async function saveStoreMenu(tenantId: string, menu: StoreMenu): Promise<void> {
  const items = menu.items.map(validateItem);
  const categoryNames = [
    ...new Set([...menu.categories, ...items.map((i) => i.category)].map((n) => n.trim()).filter(Boolean)),
  ];

  await transaction(async (client) => {
    // Also serialises two saves of the same store.
    await client.query(
      `INSERT INTO store_settings (tenant_id, menu_saved_at) VALUES ($1, NOW())
       ON CONFLICT (tenant_id) DO UPDATE SET menu_saved_at = NOW()`,
      [tenantId]
    );

    const existing = await client.query("SELECT id, name, slug FROM categories WHERE tenant_id = $1", [tenantId]);
    const categoryIds = new Map<string, string>(existing.rows.map((row) => [row.name, row.id]));
    const slugs = new Set<string>(existing.rows.map((row) => row.slug));

    for (const [order, name] of categoryNames.entries()) {
      const id = categoryIds.get(name);
      if (id) {
        await client.query("UPDATE categories SET sort_order = $2 WHERE id = $1", [id, order]);
        continue;
      }
      let slug = slugify(name);
      while (slugs.has(slug)) slug = `${slug}-2`;
      slugs.add(slug);
      const inserted = await client.query(
        "INSERT INTO categories (tenant_id, name, slug, sort_order) VALUES ($1, $2, $3, $4) RETURNING id",
        [tenantId, name, slug, order]
      );
      categoryIds.set(name, inserted.rows[0].id);
    }

    const kept: string[] = [];
    for (const [order, item] of items.entries()) {
      // For a library image the ID decides the address, never what the browser sent.
      const libraryImage = item.imageId ? await findImage(tenantId, item.imageId, client) : null;
      if (item.imageId && !libraryImage) {
        throw new StoreValidationError(`The picture on "${item.name}" is no longer in your library.`);
      }

      const values = [
        tenantId,
        categoryIds.get(item.category.trim()) ?? null,
        item.name,
        item.description?.trim() ?? "",
        libraryImage?.url ?? (item.image || null),
        item.price,
        item.discountType ?? null,
        item.discountType ? item.discountValue : null,
        item.badge?.trim() || null,
        item.dietary ?? [],
        item.isAvailable !== false,
        order,
        libraryImage?.id ?? null,
      ];

      if (UUID_PATTERN.test(item.id)) {
        // The tenant_id condition stops one store editing another store's dish.
        const updated = await client.query(
          `UPDATE products SET category_id = $2, name = $3, description = $4, image_url = $5, price = $6,
             discount_type = $7, discount_value = $8, badge = $9, dietary_tags = $10, is_available = $11,
             sort_order = $12, image_id = $13, archived_at = NULL
           WHERE tenant_id = $1 AND id = $14 RETURNING id`,
          [...values, item.id]
        );
        if (updated.rows[0]) {
          kept.push(updated.rows[0].id);
          continue;
        }
      }

      const inserted = await client.query(
        `INSERT INTO products (tenant_id, category_id, name, description, image_url, price, discount_type,
           discount_value, badge, dietary_tags, is_available, sort_order, image_id, slug)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING id`,
        [...values, `${slugify(item.name)}-${randomUUID().slice(0, 8)}`]
      );
      kept.push(inserted.rows[0].id);
    }

    // Removed dishes: keep the ones that appear on past orders, delete the rest.
    const removed = "tenant_id = $1 AND NOT (id = ANY($2::uuid[]))";
    const ordered = "EXISTS (SELECT 1 FROM order_items o WHERE o.product_id = products.id)";
    await client.query(`DELETE FROM products WHERE ${removed} AND NOT ${ordered}`, [tenantId, kept]);
    await client.query(`UPDATE products SET archived_at = NOW(), category_id = NULL WHERE ${removed}`, [tenantId, kept]);

    await client.query(
      "DELETE FROM categories WHERE tenant_id = $1 AND NOT (name = ANY($2::text[]))",
      [tenantId, categoryNames]
    );
  });
}
