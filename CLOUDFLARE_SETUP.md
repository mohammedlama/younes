# Cloudflare Setup Guide (R2 + Stream + Turnstile)

## 1. Cloudflare R2 (Object Storage)
Used for profile portraits, video thumbnails, CV PDFs, certificates, diplomas, and other documents.

1. In Cloudflare Dashboard → **R2 Object Storage**, create a bucket (e.g. `younes-portfolio-assets`).
2. Create an **R2 API Token** with **Object Read & Write** permissions for that bucket.
3. Configure CORS on the bucket to allow `PUT` and `GET` from your local and production origins (`http://localhost:3000`, `https://younesmammeri.me`).
4. Optionally enable a public `r2.dev` or custom domain for public images (portraits/thumbnails) and set `R2_PUBLIC_BASE_URL`. Private documents (`documents/`) are always served via short-lived server-generated presigned URLs.

Environment variables:
- `CLOUDFLARE_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `R2_PUBLIC_BASE_URL`

## 2. Cloudflare Stream (Adaptive Video Delivery)
Used for 9:16 portfolio reels with HLS/DASH adaptive streaming and direct creator uploads.

1. Enable **Cloudflare Stream** in your Cloudflare account.
2. Create an API Token with **Stream:Edit** permission.
3. Note your **Customer Subdomain** (e.g. `customer-xxxxxxxx.cloudflarestream.com`).
4. (Optional for signed playback URLs) Create a Stream Signing Key via Cloudflare API and set `CLOUDFLARE_STREAM_SIGNING_KEY_ID` and `CLOUDFLARE_STREAM_SIGNING_KEY_PEM`.
5. Set `CLOUDFLARE_STREAM_ALLOWED_ORIGINS` (comma-separated domains) to restrict playback origins.

Environment variables:
- `CLOUDFLARE_STREAM_ACCOUNT_ID`
- `CLOUDFLARE_STREAM_API_TOKEN`
- `CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN`
- `CLOUDFLARE_STREAM_SIGNING_KEY_ID` (optional)
- `CLOUDFLARE_STREAM_SIGNING_KEY_PEM` (optional)
- `CLOUDFLARE_STREAM_ALLOWED_ORIGINS` (optional)

## 3. Cloudflare Turnstile (Bot Protection)
Used on both `/admin/login` and the public contact form (`/api/contact`).

1. In Cloudflare Dashboard → **Turnstile**, add your site domains (`localhost`, `younesmammeri.me`, `*.vercel.app`).
2. Copy the **Site Key** and **Secret Key**:
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
   - `TURNSTILE_SECRET_KEY`
