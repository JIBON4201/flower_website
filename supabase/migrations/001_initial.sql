-- Visual Gallery database schema
-- Run this migration in the Supabase SQL Editor before first use.
--
-- Tables:
--   admin_users        - single authorized administrator linked to auth.users
--   images             - gallery image metadata (files live in Supabase Storage)
--   categories         - image categories
--   tags               - image tags
--   image_tags         - many-to-many images <-> tags
--   site_settings      - singleton site-wide configuration
--   image_views        - view analytics for published images
--
-- Storage bucket: `gallery` (public)
--   gallery/originals/       - original uploaded images (preserved)
--   gallery/optimized/       - large & medium WebP variants
--   gallery/thumbnails/      - small WebP thumbnails
--   gallery/site-assets/logos/- site logo assets
-- Binary data is never stored in PostgreSQL.

-- -----------------------------------------------------------------------------
-- Extensions
-- -----------------------------------------------------------------------------
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type image_status as enum ('draft', 'published');

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------
create table admin_users (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null unique,
  created_at timestamptz default now() not null
);

create table categories (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamptz default now() not null
);

create table tags (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  slug text not null unique,
  created_at timestamptz default now() not null
);

create table images (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  slug text not null unique,
  description text,
  alt_text text,
  original_path text not null,
  optimized_path text,
  medium_path text,
  thumbnail_path text,
  original_filename text not null,
  mime_type text not null,
  file_size bigint not null,
  width integer not null,
  height integer not null,
  category_id uuid references categories on delete set null,
  status image_status not null default 'draft',
  seo_title text,
  seo_description text,
  views bigint default 0 not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  published_at timestamptz
);

create table image_tags (
  image_id uuid references images on delete cascade,
  tag_id uuid references tags on delete cascade,
  primary key (image_id, tag_id)
);

create table site_settings (
  id uuid default gen_random_uuid() primary key,
  site_name text not null default 'Visual Gallery',
  site_description text,
  logo_path text,
  default_seo_title text,
  default_seo_description text,
  updated_at timestamptz default now() not null
);

create table image_views (
  id uuid default gen_random_uuid() primary key,
  image_id uuid references images on delete cascade not null,
  viewed_at timestamptz default now() not null
);

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------
create index idx_images_status_created on images (status, created_at desc);
create index idx_images_slug on images (slug);
create index idx_images_category_status on images (category_id, status) where status = 'published';
create index idx_images_published_at on images (published_at) where status = 'published';
create index idx_image_tags_tag on image_tags (tag_id);
create index idx_image_tags_image on image_tags (image_id);
create index idx_image_views_image on image_views (image_id);
create index idx_image_views_viewed_at on image_views (viewed_at desc);
create index idx_images_title on images (title);
create index idx_images_description on images (description);

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table admin_users enable row level security;
alter table categories enable row level security;
alter table tags enable row level security;
alter table images enable row level security;
alter table image_tags enable row level security;
alter table site_settings enable row level security;
alter table image_views enable row level security;

-- Helper: is the current authenticated user the administrator?
create or replace function is_admin()
returns boolean
language plpgsql
stable
as $$
begin
  return exists (
    select 1 from admin_users where user_id = auth.uid()
  );
end;
$$;

-- admin_users: authenticated users can read (needed for admin status checks),
-- only admins can write.
create policy "Authenticated users can read admin_users"
  on admin_users for select
  to authenticated
  using (true);

create policy "Only admins can write admin_users"
  on admin_users for all
  to authenticated
  using (is_admin())
  with check (is_admin());

-- categories: public read, admin write
create policy "Public read categories"
  on categories for select
  using (true);

create policy "Only admins can write categories"
  on categories for all
  to authenticated
  using (is_admin())
  with check (is_admin());

-- tags: public read, admin write
create policy "Public read tags"
  on tags for select
  using (true);

create policy "Only admins can write tags"
  on tags for all
  to authenticated
  using (is_admin())
  with check (is_admin());

-- image_tags: public read, admin write
create policy "Public read image_tags"
  on image_tags for select
  using (true);

create policy "Only admins can write image_tags"
  on image_tags for all
  to authenticated
  using (is_admin())
  with check (is_admin());

-- images: public reads only published images; admins read/write all
create policy "Public read published images"
  on images for select
  using (status = 'published');

create policy "Admins can read all images"
  on images for select
  to authenticated
  using (is_admin());

create policy "Only admins can insert images"
  on images for insert
  to authenticated
  with check (is_admin());

create policy "Only admins can update images"
  on images for update
  to authenticated
  using (is_admin())
  with check (is_admin());

create policy "Only admins can delete images"
  on images for delete
  to authenticated
  using (is_admin());

-- site_settings: public read, admin write
create policy "Public read site_settings"
  on site_settings for select
  using (true);

create policy "Only admins can write site_settings"
  on site_settings for all
  to authenticated
  using (is_admin())
  with check (is_admin());

-- image_views: anyone can insert a view; only admins can read
create policy "Anyone can insert image_views"
  on image_views for insert
  with check (true);

create policy "Only admins can read image_views"
  on image_views for select
  to authenticated
  using (is_admin());

-- -----------------------------------------------------------------------------
-- Storage buckets
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do nothing;

-- Storage policies. Public read for published gallery images. Writes are
-- scoped to authenticated users; admin authorization is re-verified server-side
-- in Server Actions before any service-role storage call is made.
-- MIME type and file size limits are enforced in application code (client
-- validation + server actions) before any upload reaches storage.
create policy "Public read gallery objects"
  on storage.objects for select
  to public
  using (bucket_id = 'gallery');

create policy "Authenticated users can upload gallery objects"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'gallery');

create policy "Authenticated users can update gallery objects"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'gallery');

create policy "Authenticated users can delete gallery objects"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'gallery');

-- -----------------------------------------------------------------------------
-- Comments
-- -----------------------------------------------------------------------------
comment on table images is 'Gallery image metadata. Files stored in Supabase Storage, paths stored here.';
comment on table admin_users is 'Links the single authorized admin auth.users account.';
comment on table site_settings is 'Singleton site configuration table.';
