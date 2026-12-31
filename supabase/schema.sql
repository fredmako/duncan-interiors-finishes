-- Duncan Interiors & Finishes — initial schema
-- Run only after the dedicated Supabase project has been selected and created.

create extension if not exists pgcrypto;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text not null check (category in ('interiors','tiling','gypsum','painting','exterior','renovation')),
  summary text not null default '',
  description text not null default '',
  location text,
  completed_on date,
  cover_image text,
  gallery_images text[] not null default '{}',
  is_featured boolean not null default false,
  is_published boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 30),
  email text check (email is null or char_length(email) <= 160),
  service text not null,
  message text not null check (char_length(message) between 5 and 3000),
  status text not null default 'new' check (status in ('new','contacted','quoted','closed')),
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;
alter table public.enquiries enable row level security;

-- Visitors can only read published portfolio projects.
create policy "Public can read published projects"
on public.projects for select to anon, authenticated
using (is_published = true);

-- Admins are identified only by trusted app_metadata, never user_metadata.
create policy "Admins can manage projects"
on public.projects for all to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Public visitors may submit enquiries, but cannot read them.
create policy "Visitors can submit enquiries"
on public.enquiries for insert to anon, authenticated
with check (
  char_length(name) between 2 and 120
  and char_length(phone) between 7 and 30
  and char_length(message) between 5 and 3000
);

create policy "Admins can read and manage enquiries"
on public.enquiries for all to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

grant select on public.projects to anon, authenticated;
grant insert on public.enquiries to anon, authenticated;
grant select, update, delete on public.enquiries to authenticated;

-- Public image bucket. Admin-only writes; public read for published site imagery.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-images','portfolio-images',true,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "Public can view portfolio images"
on storage.objects for select to anon, authenticated
using (bucket_id = 'portfolio-images');

create policy "Admins can upload portfolio images"
on storage.objects for insert to authenticated
with check (bucket_id = 'portfolio-images' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can update portfolio images"
on storage.objects for update to authenticated
using (bucket_id = 'portfolio-images' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check (bucket_id = 'portfolio-images' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can delete portfolio images"
on storage.objects for delete to authenticated
using (bucket_id = 'portfolio-images' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
