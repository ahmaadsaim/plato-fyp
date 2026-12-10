# Image pipeline

Pictures are stored in Cloudinary. PostgreSQL keeps one `media_assets` row per picture, and
dishes (`products.image_id`) and the store logo (`store_settings.logo_id`) point at that ID.

## Setup

Put these in `.env` (see `.env.example`) and restart the server:

```
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

## Adding a picture

```
Browser                          Our server                    Cloudinary
  │ 1. check type and size
  │ 2. resize to ≤2000px, WebP 85%
  │ 3. ask to upload ──────────────▶ checks you own the store
  │ ◀──────── one-time signature ───  (secret never leaves)
  │ 4. send file directly ─────────────────────────────────────▶ 5. limit to 2000px, compress,
  │ ◀──────────────────────────────────────── signed reply ─────    drop camera metadata, store
  │ 6. pass reply on ──────────────▶ 7. verify signature and folder,
  │                                     insert media_assets row
```

- The file goes straight to Cloudinary, so our server spends no memory or bandwidth on it.
- Compression happens twice on purpose: in the browser to make the upload fast, and at
  Cloudinary because the server cannot trust what a browser sends.
- A signature allows one file name, under that store's folder (`plato/<store id>/`).

## Showing a picture

The database holds the address without any options. `imageUrl(url, width)` in `url.ts` adds them
when the picture is displayed:

```
…/image/upload/f_auto,q_auto,c_limit,w_640/v123/plato/<store>/<file>.webp
```

- `f_auto`: AVIF or WebP, whichever the browser supports.
- `q_auto`: the lowest quality that still looks right.
- `c_limit,w_N`: never bigger than needed, never enlarged.
- The website's `<MediaImage>` offers several widths, so phones download small files, and images
  below the fold load lazily.
- Each size is generated on first request, then served from Cloudinary's CDN. The `v123` part
  makes addresses safe to cache for a long time.

Dashboard thumbnails ask for 80–400px.

## Deleting

A picture in use cannot be deleted. Deleting removes the row, the file and its CDN copies.
Deleting a store removes its files too.

## Limits

- 20 MB per picture chosen, 10 MB after compression (Cloudinary's free plan limit).
- Sample pictures and pasted web addresses still work; they are not copied into the library.
- Logos uploaded while creating a store are moved into the library when Cloudinary is set up;
  logos saved before that stay as they are.
