# Visual Gallery

A production-ready, Pinterest-inspired public image gallery website built with Next.js, TypeScript, Tailwind CSS, and Supabase.

## Features

- **Public gallery**: Masonry image grid (responsive 2–6 columns), image detail pages, categories, search, pagination (Load More)
- **Public downloads**: Download the original uploaded image (preserved quality, meaningful filename)
- **Admin panel**: Single-admin authentication, dashboard stats, single + bulk image upload with drag-and-drop, per-image metadata editing, publish/draft, delete, categories, tags, site settings
- **Image processing**: Browser-side image optimization; originals preserved; WebP variants (large, medium, thumbnail)
- **Database**: Supabase PostgreSQL with Row Level Storage, UUIDs, slugs, foreign keys, indexes
- **Storage**: Organized Supabase Storage bucket (`gallery/originals`, `gallery/optimized`, `gallery/thumbnails`, `gallery/site-assets/logos`)
- **Security**: RLS policies, server-side admin authorization, service-role key kept server-only, MIME + file size limits
- **SEO**: Server-rendered pages, unique titles/meta descriptions, canonical URLs, Open Graph, Twitter cards, JSON-LD (ImageObject, Breadcrumb, WebSite), XML sitemap, robots.txt, drafts excluded from public indexes
- **Performance**: Next.js Image optimization, lazy loading, priority above-fold images, efficient cursor pagination, loading skeletons

## Tech stack

- Next.js 16 (App Router), TypeScript, Tailwind CSS 4
- Supabase (Auth, PostgreSQL, Storage)
- Zod (validation), lucide-react (icons), clsx/tailwind-merge

## Project structure

```
src/
app/
  page.tsx                 # Homepage (masonry feed)
  explore/page.tsx         # Browse all published images
  image/[slug]/page.tsx    # Image detail page (+ SEO + structured data)
  category/[slug]/page.tsx # Category gallery
  search/page.tsx          # Search results
  about/page.tsx
  contact/page.tsx
  privacy/page.tsx
  sitemap.ts / robots.ts
  api/download/[...path]/route.ts   # Original image download
  api/auth/login/route.ts
  api/auth/logout/route.ts
  admin/
    layout.tsx             # Admin shell (sidebar)
    login/page.tsx         # Admin login
    dashboard/page.tsx     # Dashboard stats
    upload/page.tsx        # Single + bulk upload (drag-drop, progress, retry, cancel)
    images/page.tsx        # Manage images (publish/draft/delete)
    images/[id]/page.tsx   # Edit image metadata + SEO
    categories/page.tsx
    tags/page.tsx
    settings/seo/page.tsx
    settings/website/page.tsx
components/
  gallery/                 # Masonry grid, image card, load more, skeletons, view tracker
  layout/                  # Header, footer
  admin/                   # Login form
  ui/                      # Button, Input, Select, Textarea, Card, Badge, Progress, Toast
lib/
  actions/                 # Server Actions (images, categories, tags, settings, auth)
  supabase/                # Browser client, server client, admin client, URL helpers
  image-processing.ts      # Browser-side image optimization + validation
  format.ts, seo.ts, utils.ts, validation.ts
types/
  database.ts              # Supabase generated types (manual)
supabase/
  migrations/
    001_initial.sql        # Full schema + RLS + storage policies
.env.example               # Required environment variables
next.config.ts
tailwind.config.ts / globals.css
```

## Environment variables

Copy `.env.example` to `.env` and fill in your Supabase values:

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<public-anon-key>
NEXT_PUBLIC_SITE_URL=https://<site>.vercel.app
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>   # server-only, never in browser
```

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`: public Supabase client (browser-safe).
- `NEXT_PUBLIC_SITE_URL`: canonical site URL for sitemap/canonical tags/Open Graph.
- `SUPABASE_SERVICE_ROLE_KEY`: **server-only**. Used by Server Actions to bypass RLS for admin operations. Never expose in browser code or commit a real value.

## Database setup

1. Create a Supabase project (https://supabase.com).
2. Run the migration in the Supabase SQL Editor:

   ```sql
   -- contents of supabase/migrations/001_initial.sql
   ```

   This creates tables (`admin_users`, `images`, `categories`, `tags`, `image_tags`, `site_settings`, `image_views`), enables RLS, creates indexes, and sets up the `gallery` storage bucket with public read + authenticated write policies.

3. Create the storage bucket `gallery` (public) with folders:
   - `originals/`
   - `optimized/`
   - `thumbnails/`
   - `site-assets/logos/`

   The migration creates the bucket; folders are created implicitly on first upload.

## Creating the first admin account

1. Deploy (or run locally) and ensure the migration is applied.
2. In the Supabase Auth panel, create a user with email + password (email confirmations can be disabled for simplicity).
3. Run this SQL in the Supabase SQL Editor, replacing `<user-id>` with the new user's `auth.users.id`:

   ```sql
   INSERT INTO admin_users (user_id)
   VALUES ('<user-id>')
   ON CONFLICT (user_id) DO NOTHING;
   ```

   Only rows present in `admin_users` are authorized as administrators. RLS enforces this server-side; frontend-only checks are not used.

4. Sign in at `/admin/login`.

## Local development

```bash
# install dependencies
npm install

# copy env vars
cp .env.example .env
# edit .env with your Supabase credentials

# apply the database migration (supabase/migrations/001_initial.sql)
# then create the first admin account (see above)

# run dev server
npm run dev
```

Open http://localhost:3000. Admin at http://localhost:3000/admin/login.

## Production deployment (Vercel)

1. Push the code to a GitHub repository.
2. Import the project in Vercel (framework preset: Next.js).
3. Add the environment variables in Vercel project settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://your-app.vercel.app`)
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy. Apply the Supabase migration and create the admin account (see above).

## Storage bucket configuration

Bucket `gallery` must be **public**. Policies (from `001_initial.sql`):

- `Public read gallery objects`: `SELECT` for `public` on `bucket_id = 'gallery'`
- `Authenticated users can upload gallery objects`: `INSERT` restricted to `originals/`, `optimized/`, `thumbnails/`, `site-assets/logos/` prefixes, allowed MIME types (`image/jpeg`, `image/png`, `image/webp`, `image/avif`), max 15 MB
- `Authenticated users can update/delete gallery objects`

Admin authorization is re-verified server-side in every Server Action before any service-role storage call.

## Testing checklist

Public:
- [ ] Homepage loads and shows published images in masonry grid
- [ ] Draft images do not appear publicly
- [ ] Search and category pages work with pagination
- [ ] Image detail URLs (`/image/[slug]`) render with SEO tags
- [ ] Original image download works and preserves filename/quality
- [ ] Related images display

Admin:
- [ ] Login works; unauthorized access blocked
- [ ] Single upload creates image + variants + DB record
- [ ] Bulk upload with progress, retry, cancel, per-image metadata
- [ ] Publish/draft and delete remove image + variants
- [ ] Categories, tags, site settings editable

Responsive: mobile (2-col), tablet, desktop (4–6 col).

Security:
- [ ] Unauthenticated upload attempts fail
- [ ] Service-role key not exposed in browser bundles
- [ ] Storage policies enforced

## Known limitations

- Bulk upload concurrency is capped (3 concurrent) to avoid overloading serverless/browser resources.
- Image optimization runs in the browser; very large files may be constrained by client memory.
- Bulk publish is performed per-image after each upload completes.
- The admin panel supports a single administrator by design.

## License

MIT
