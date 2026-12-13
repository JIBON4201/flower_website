-- Visual Gallery AdSense readiness migration
-- Run this migration in the Supabase SQL Editor before enabling AdSense features.
--
-- Adds copyright/source tracking to images, a contact message store, and a
-- copyright takedown/complaint workflow. Original images remain untouched.

-- -----------------------------------------------------------------------------
-- Image copyright / source fields
-- -----------------------------------------------------------------------------
alter table images
  add column if not exists source_url text,
  add column if not exists copyright_owner text,
  add column if not exists license text,
  add column if not exists usage_permission text,
  add column if not exists copyright_status text not null default 'pending'
    check (copyright_status in ('pending', 'cleared', 'disputed', 'removed'));

create index if not exists idx_images_copyright_status on images (copyright_status);

-- -----------------------------------------------------------------------------
-- Contact messages (visitor inquiries via the public contact form)
-- -----------------------------------------------------------------------------
create table if not exists contact_messages (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz default now() not null,
  status text not null default 'new' check (status in ('new', 'read', 'replied', 'closed'))
);

create index if not exists idx_contact_messages_created_at on contact_messages (created_at desc);

-- -----------------------------------------------------------------------------
-- Copyright complaints / takedown requests
-- -----------------------------------------------------------------------------
create table if not exists copyright_complaints (
  id uuid default gen_random_uuid() primary key,
  image_id uuid references images on delete set null,
  complainant_name text not null,
  complainant_email text not null,
  complainant_company text,
  copyright_work text not null,
  infringing_url text not null,
  statement text not null,
  good_faith boolean not null default false,
  accuracy boolean not null default false,
  signature text not null,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'rejected')),
  admin_notes text,
  resolved_at timestamptz,
  created_at timestamptz default now() not null
);

create index if not exists idx_copyright_complaints_created_at on copyright_complaints (created_at desc);
create index if not exists idx_copyright_complaints_image_id on copyright_complaints (image_id);
create index if not exists idx_copyright_complaints_status on copyright_complaints (status);

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table contact_messages enable row level security;
alter table copyright_complaints enable row level security;

-- Public can insert contact messages; only admins can read them.
create policy "Anyone can insert contact messages"
  on contact_messages for insert
  with check (true);

create policy "Only admins can read contact messages"
  on contact_messages for select
  to authenticated
  using (is_admin());

-- Public can insert copyright complaints; only admins can read/update them.
create policy "Anyone can insert copyright complaints"
  on copyright_complaints for insert
  with check (true);

create policy "Only admins can read copyright complaints"
  on copyright_complaints for select
  to authenticated
  using (is_admin());

create policy "Only admins can update copyright complaints"
  on copyright_complaints for update
  to authenticated
  using (is_admin())
  with check (is_admin());

-- -----------------------------------------------------------------------------
-- Comments
-- -----------------------------------------------------------------------------
comment on table contact_messages is 'Visitor contact form submissions.';
comment on table copyright_complaints is 'Copyright takedown / infringement complaints.';
comment on column images.copyright_status is 'Copyright clearance status for the image (pending, cleared, disputed, removed).';
