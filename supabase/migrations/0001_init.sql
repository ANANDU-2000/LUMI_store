-- LUMI schema. Run in Supabase SQL editor or `supabase db push`.
create extension if not exists pgcrypto;

-- ───────── enums ─────────
create type app_role as enum ('owner','admin','editor','viewer');
create type product_status as enum ('research','draft','ready_for_review','approved','scheduled','published','hidden','archived','broken_affiliate_link','price_verification_required');
create type market as enum ('IN','US');
create type social_platform as enum ('instagram','facebook','pinterest');
create type social_status as enum ('draft','awaiting_approval','scheduled','publishing','published','failed','retry_required');

-- ───────── helpers ─────────
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ───────── profiles & roles ─────────
create table roles (
  role app_role primary key,
  description text not null
);
insert into roles values
 ('owner','Full system access'),
 ('admin','Products, categories, homepage, affiliate links, content, publishing, analytics'),
 ('editor','Research, edit products, images, descriptions, social content'),
 ('viewer','Read-only access');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role app_role not null default 'viewer',
  active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_u before update on profiles for each row execute function set_updated_at();

-- First user to sign up becomes owner; everyone after is an inactive viewer until the owner activates them.
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare is_first boolean;
begin
  select not exists(select 1 from profiles) into is_first;
  insert into profiles(id,email,full_name,role,active)
  values (new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name',''),
          case when is_first then 'owner'::app_role else 'viewer'::app_role end,
          is_first);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create or replace function current_role_name() returns app_role language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and active
$$;
create or replace function has_role(variadic allowed app_role[]) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(current_role_name() = any(allowed), false)
$$;

-- ───────── catalogue ─────────
create table categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  cover_image_url text,
  icon text,
  seo_title text,
  seo_description text,
  position int not null default 0,
  visible boolean not null default true,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index categories_parent_idx on categories(parent_id);
create trigger categories_u before update on categories for each row execute function set_updated_at();

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  short_description text,
  full_description text,
  main_image_url text,
  video_url text,
  category_id uuid references categories(id) on delete set null,
  subcategory_id uuid references categories(id) on delete set null,
  brand text,
  specifications jsonb not null default '{}'::jsonb,
  benefits text[] not null default '{}',
  limitations text[] not null default '{}',
  pros text[] not null default '{}',
  cons text[] not null default '{}',
  target_audience text,
  country_availability market[] not null default '{IN,US}',
  currency text,
  original_retailer text,
  retailer_product_url text,
  affiliate_disclosure text,
  last_verified_at timestamptz,
  price numeric(12,2),
  previous_price numeric(12,2),
  price_verified boolean not null default false,
  status product_status not null default 'draft',
  featured boolean not null default false,
  trending boolean not null default false,
  seo_title text,
  seo_description text,
  published_at timestamptz,
  scheduled_for timestamptz,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_status_idx on products(status);
create index products_category_idx on products(category_id);
create trigger products_u before update on products for each row execute function set_updated_at();

create table product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  url text not null,
  alt text,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on product_images(product_id, position);

create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  label text not null,
  attributes jsonb not null default '{}'::jsonb,
  position int not null default 0
);
create index product_variants_product_idx on product_variants(product_id);

create table articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  body text not null default '',
  cover_image_url text,
  kind text not null default 'article', -- article | gift_guide
  status text not null default 'draft', -- draft | published
  published_at timestamptz,
  seo_title text,
  seo_description text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger articles_u before update on articles for each row execute function set_updated_at();

-- ───────── affiliate ─────────
create table affiliate_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  network text not null,            -- amazon | flipkart | other | direct | custom
  market market,
  tracking_id text,                 -- supplied by the owner; never invented
  status text not null default 'pending', -- pending | applied | approved | rejected | manual
  api_status text not null default 'not_available', -- not_available | pending_credentials | configured
  registration_notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger affiliate_sources_u before update on affiliate_sources for each row execute function set_updated_at();

create table affiliate_links (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  source_id uuid references affiliate_sources(id) on delete set null,
  market market not null,
  destination_url text not null,
  tracking_identifier text,
  status text not null default 'untested', -- untested | ok | broken
  last_tested_at timestamptz,
  last_http_status int,
  final_url text,
  commission_info text,
  notes text,
  is_primary boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index affiliate_links_product_idx on affiliate_links(product_id);
create trigger affiliate_links_u before update on affiliate_links for each row execute function set_updated_at();

create table affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  link_id uuid references affiliate_links(id) on delete set null,
  product_id uuid references products(id) on delete set null,
  source_id uuid references affiliate_sources(id) on delete set null,
  market market,
  visitor_hash text,
  referrer text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index affiliate_clicks_created_idx on affiliate_clicks(created_at);
create index affiliate_clicks_product_idx on affiliate_clicks(product_id, created_at);

create table affiliate_reports (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references affiliate_sources(id) on delete set null,
  period_start date not null,
  period_end date not null,
  orders int not null default 0,
  approved_commission numeric(12,2) not null default 0,
  pending_commission numeric(12,2) not null default 0,
  rejected_commission numeric(12,2) not null default 0,
  paid_commission numeric(12,2) not null default 0,
  currency text not null,
  origin text not null default 'manual', -- manual | csv | api
  imported_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ───────── homepage ─────────
create table homepage_sections (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  title text not null,
  subtitle text,
  kind text not null, -- hero | categories | products | comparison | videos | editorial | newsletter
  enabled boolean not null default true,
  position int not null default 0,
  show_desktop boolean not null default true,
  show_mobile boolean not null default true,
  variant text not null default 'default', -- default | tinted | dark
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger homepage_sections_u before update on homepage_sections for each row execute function set_updated_at();

create table homepage_products (
  section_id uuid not null references homepage_sections(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  position int not null default 0,
  primary key (section_id, product_id)
);

-- ───────── social ─────────
create table campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_on date,
  ends_on date,
  notes text,
  created_at timestamptz not null default now()
);

create table social_accounts (
  id uuid primary key default gen_random_uuid(),
  platform social_platform not null,
  account_label text not null,
  connected boolean not null default false,       -- only true after real OAuth success
  api_status text not null default 'pending_credentials',
  token_ref text,                                  -- reference to a secret, never the raw token
  created_at timestamptz not null default now()
);

create table social_media_assets (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  kind text not null default 'image', -- image | video
  alt text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table social_posts (
  id uuid primary key default gen_random_uuid(),
  platform social_platform not null,
  content_type text not null, -- reel | short_video | static | carousel | pin | comparison | gift
  product_id uuid references products(id) on delete set null,
  campaign_id uuid references campaigns(id) on delete set null,
  caption text not null default '',
  hashtags text[] not null default '{}',
  asset_ids uuid[] not null default '{}',
  status social_status not null default 'draft',
  scheduled_at timestamptz,
  published_at timestamptz,
  platform_post_id text,
  platform_response jsonb,
  error_message text,
  attempts int not null default 0,
  approved_by uuid references profiles(id),
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index social_posts_sched_idx on social_posts(status, scheduled_at);
create trigger social_posts_u before update on social_posts for each row execute function set_updated_at();

-- ───────── AI ─────────
create table ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  model text not null,
  success boolean not null,
  prompt_tokens int,
  output_tokens int,
  error text,
  cached boolean not null default false,
  created_at timestamptz not null default now()
);
create index ai_usage_created_idx on ai_usage(created_at);

create table ai_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  product_id uuid references products(id) on delete set null,
  kind text not null,
  params jsonb not null default '{}'::jsonb,
  request_hash text not null,
  output text not null,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create index ai_generations_hash_idx on ai_generations(request_hash, created_at);

-- ───────── analytics / ops ─────────
create table analytics_events (
  id uuid primary key default gen_random_uuid(),
  event text not null,           -- page_view | product_view | search
  path text,
  product_id uuid references products(id) on delete set null,
  category_id uuid references categories(id) on delete set null,
  market market,
  visitor_hash text,
  referrer text,
  created_at timestamptz not null default now()
);
create index analytics_events_created_idx on analytics_events(created_at, event);
create index analytics_events_product_idx on analytics_events(product_id, created_at);

create table staff_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  action text not null,
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on audit_logs(created_at desc);

create table workflow_runs (
  id uuid primary key default gen_random_uuid(),
  workflow text not null,
  idempotency_key text not null,
  status text not null default 'running', -- running | succeeded | failed
  attempts int not null default 1,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  error text,
  unique (workflow, idempotency_key)
);

create table site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into site_settings(key,value) values
 ('ai_enabled','true'::jsonb),
 ('site',jsonb_build_object('name','LUMI','tagline','Find products actually worth buying.'));

-- ───────── Row Level Security ─────────
alter table profiles enable row level security;
alter table roles enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table product_images enable row level security;
alter table product_variants enable row level security;
alter table affiliate_sources enable row level security;
alter table affiliate_links enable row level security;
alter table affiliate_clicks enable row level security;
alter table affiliate_reports enable row level security;
alter table homepage_sections enable row level security;
alter table homepage_products enable row level security;
alter table campaigns enable row level security;
alter table social_accounts enable row level security;
alter table social_media_assets enable row level security;
alter table social_posts enable row level security;
alter table ai_usage enable row level security;
alter table ai_generations enable row level security;
alter table analytics_events enable row level security;
alter table staff_activity enable row level security;
alter table audit_logs enable row level security;
alter table workflow_runs enable row level security;
alter table articles enable row level security;
alter table site_settings enable row level security;

-- profiles: self read; owner manages all
create policy profiles_self_read on profiles for select using (id = auth.uid() or has_role('owner','admin'));
create policy profiles_owner_write on profiles for update using (has_role('owner')) with check (has_role('owner'));
create policy roles_read on roles for select using (auth.uid() is not null);

-- public read of visible catalogue
create policy categories_public on categories for select using (visible or has_role('owner','admin','editor','viewer'));
create policy categories_write on categories for all using (has_role('owner','admin')) with check (has_role('owner','admin'));

create policy products_public on products for select using (status = 'published' or has_role('owner','admin','editor','viewer'));
create policy products_insert on products for insert with check (has_role('owner','admin','editor'));
create policy products_update on products for update using (has_role('owner','admin','editor'))
  with check (
    has_role('owner','admin')
    or (has_role('editor') and status in ('research','draft','ready_for_review'))
  );
create policy products_delete on products for delete using (has_role('owner','admin'));

create policy product_images_public on product_images for select using (
  exists(select 1 from products p where p.id = product_id and (p.status='published' or has_role('owner','admin','editor','viewer'))));
create policy product_images_write on product_images for all using (has_role('owner','admin','editor')) with check (has_role('owner','admin','editor'));
create policy product_variants_public on product_variants for select using (true);
create policy product_variants_write on product_variants for all using (has_role('owner','admin','editor')) with check (has_role('owner','admin','editor'));

-- affiliate links: public may not read raw destinations; the /go endpoint uses the service role.
create policy affiliate_sources_read on affiliate_sources for select using (has_role('owner','admin','editor','viewer'));
create policy affiliate_sources_write on affiliate_sources for all using (has_role('owner')) with check (has_role('owner'));
create policy affiliate_links_read on affiliate_links for select using (has_role('owner','admin','editor','viewer'));
create policy affiliate_links_write on affiliate_links for all using (has_role('owner','admin')) with check (has_role('owner','admin'));
create policy affiliate_clicks_read on affiliate_clicks for select using (has_role('owner','admin','viewer'));
create policy affiliate_reports_read on affiliate_reports for select using (has_role('owner','admin'));
create policy affiliate_reports_write on affiliate_reports for all using (has_role('owner')) with check (has_role('owner'));

create policy homepage_sections_public on homepage_sections for select using (true);
create policy homepage_sections_write on homepage_sections for all using (has_role('owner','admin')) with check (has_role('owner','admin'));
create policy homepage_products_public on homepage_products for select using (true);
create policy homepage_products_write on homepage_products for all using (has_role('owner','admin')) with check (has_role('owner','admin'));

create policy campaigns_rw on campaigns for all using (has_role('owner','admin','editor')) with check (has_role('owner','admin','editor'));
create policy social_accounts_read on social_accounts for select using (has_role('owner','admin','editor','viewer'));
create policy social_accounts_write on social_accounts for all using (has_role('owner')) with check (has_role('owner'));
create policy social_assets_rw on social_media_assets for all using (has_role('owner','admin','editor')) with check (has_role('owner','admin','editor'));
create policy social_posts_read on social_posts for select using (has_role('owner','admin','editor','viewer'));
create policy social_posts_write on social_posts for all using (has_role('owner','admin','editor')) with check (has_role('owner','admin','editor'));

create policy ai_usage_read on ai_usage for select using (has_role('owner','admin'));
create policy ai_generations_rw on ai_generations for all using (has_role('owner','admin','editor')) with check (has_role('owner','admin','editor'));

create policy analytics_read on analytics_events for select using (has_role('owner','admin','viewer'));
create policy staff_activity_read on staff_activity for select using (has_role('owner'));
create policy audit_logs_read on audit_logs for select using (has_role('owner'));
create policy workflow_runs_read on workflow_runs for select using (has_role('owner','admin'));
create policy articles_public on articles for select using (status='published' or has_role('owner','admin','editor','viewer'));
create policy articles_write on articles for all using (has_role('owner','admin','editor')) with check (has_role('owner','admin','editor'));
create policy site_settings_public on site_settings for select using (true);
create policy site_settings_write on site_settings for all using (has_role('owner')) with check (has_role('owner'));
-- Inserts into analytics_events, affiliate_clicks, ai_usage, audit_logs, workflow_runs happen only
-- through the server using the service role (which bypasses RLS). No anonymous insert policies exist.

-- ───────── storage ─────────
insert into storage.buckets (id, name, public) values ('product-media','product-media',true) on conflict do nothing;
create policy "media public read" on storage.objects for select using (bucket_id = 'product-media');
create policy "media staff write" on storage.objects for insert with check (bucket_id = 'product-media' and has_role('owner','admin','editor'));
create policy "media staff update" on storage.objects for update using (bucket_id = 'product-media' and has_role('owner','admin','editor'));
create policy "media staff delete" on storage.objects for delete using (bucket_id = 'product-media' and has_role('owner','admin'));
