-- Earnova.ai database schema (PostgreSQL 14+ / Supabase / embedded PGlite)
-- Safe to run repeatedly.

create table if not exists settings (key text primary key, value text not null default '');

create table if not exists categories (
  id serial primary key,
  slug text not null unique,
  name text not null,
  tagline text not null default '',
  description text not null default '',
  how_it_works text not null default '',
  typical_process text not null default '',
  icon text not null default 'Sparkles',
  image text not null default '',
  sort int not null default 100,
  seo_title text not null default '',
  seo_description text not null default '',
  active boolean not null default true
);

create table if not exists countries (
  id serial primary key,
  code text not null unique,
  slug text not null unique,
  name text not null,
  region text not null default '',
  currency text not null default '',
  blocked_methods text[] not null default '{}',   -- payout methods that cannot receive money here
  local_methods text not null default '',
  notes text not null default '',
  popular boolean not null default false
);

create table if not exists platforms (
  id serial primary key,
  slug text not null unique,
  name text not null,
  website_url text not null,
  domain text not null default '',
  logo_url text not null default '',
  summary text not null default '',
  description text not null default '',
  earning_method text not null default '',
  pay_text text not null default '',
  pay_min_hourly numeric,
  pay_max_hourly numeric,
  pay_confidence text not null default 'unverified' check (pay_confidence in ('verified','estimated','unverified')),
  country_scope text not null default 'unverified' check (country_scope in ('worldwide','selected','unverified')),
  supported_countries text[] not null default '{}',
  restricted_countries text[] not null default '{}',
  country_note text not null default '',
  country_confidence text not null default 'unverified' check (country_confidence in ('verified','estimated','unverified')),
  payment_methods text[] not null default '{}',
  payment_confidence text not null default 'unverified' check (payment_confidence in ('verified','estimated','unverified')),
  min_withdrawal text not null default '',
  min_withdrawal_confidence text not null default 'unverified' check (min_withdrawal_confidence in ('verified','estimated','unverified')),
  skills text[] not null default '{}',
  experience_level text not null default 'none' check (experience_level in ('none','some','professional')),
  experience_note text not null default '',
  registration_cost text not null default '',
  free_registration boolean not null default true,
  beginner_friendly boolean not null default false,
  mobile boolean not null default false,
  desktop boolean not null default true,
  budget_required numeric not null default 0,
  application_process text not null default '',
  pros text[] not null default '{}',
  cons text[] not null default '{}',
  sources text[] not null default '{}',
  status text not null default 'active' check (status in ('active','paused','inactive','closed','draft')),
  status_note text not null default '',
  last_verified_at date,
  featured boolean not null default false,
  trending boolean not null default false,
  sponsored boolean not null default false,
  sponsored_until date,
  affiliate_url text not null default '',
  link_status text not null default 'unchecked' check (link_status in ('unchecked','ok','blocked','broken')),
  link_http int,
  link_fails int not null default 0,
  link_checked_at timestamptz,
  search_text text not null default '',
  search_vec tsvector generated always as (to_tsvector('english'::regconfig, search_text)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists platforms_search_idx on platforms using gin (search_vec);
create index if not exists platforms_payment_idx on platforms using gin (payment_methods);
create index if not exists platforms_supported_idx on platforms using gin (supported_countries);
create index if not exists platforms_status_idx on platforms (status, created_at desc);
create index if not exists platforms_domain_idx on platforms (domain);

create table if not exists platform_categories (
  platform_id int not null references platforms(id) on delete cascade,
  category_id int not null references categories(id) on delete cascade,
  is_primary boolean not null default false,
  primary key (platform_id, category_id)
);
create index if not exists platform_categories_cat_idx on platform_categories (category_id);

create table if not exists campaigns (
  id serial primary key,
  title text not null,
  platform_id int references platforms(id) on delete set null,
  url text not null,
  description text not null default '',
  rate_text text not null default '',
  budget_text text not null default '',
  networks text[] not null default '{}',
  status text not null default 'active' check (status in ('active','paused','expired','draft')),
  sponsored boolean not null default false,
  source_note text not null default '',
  checked_at date,
  expires_at date,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id serial primary key,
  email text not null unique,
  name text not null default '',
  password_hash text not null,
  role text not null default 'user' check (role in ('user','admin')),
  status text not null default 'active' check (status in ('active','suspended')),
  email_verified boolean not null default false,
  country text not null default '',
  prefs jsonb not null default '{}',
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists sessions (
  token_hash text primary key,
  user_id int not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions (user_id);

create table if not exists tokens (
  token_hash text primary key,
  user_id int not null references users(id) on delete cascade,
  kind text not null check (kind in ('reset','verify')),
  expires_at timestamptz not null
);

create table if not exists saved_platforms (
  user_id int not null references users(id) on delete cascade,
  platform_id int not null references platforms(id) on delete cascade,
  kind text not null check (kind in ('saved','favourite')),
  created_at timestamptz not null default now(),
  primary key (user_id, platform_id, kind)
);

create table if not exists recent_views (
  user_id int not null references users(id) on delete cascade,
  platform_id int not null references platforms(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (user_id, platform_id)
);

create table if not exists applications (
  id serial primary key,
  user_id int not null references users(id) on delete cascade,
  platform_id int references platforms(id) on delete set null,
  title text not null,
  status text not null default 'planned' check (status in ('planned','applied','assessment','accepted','rejected','paused')),
  notes text not null default '',
  applied_on date,
  updated_at timestamptz not null default now()
);
create index if not exists applications_user_idx on applications (user_id);

create table if not exists earnings (
  id serial primary key,
  user_id int not null references users(id) on delete cascade,
  platform_id int references platforms(id) on delete set null,
  source text not null,
  amount numeric not null check (amount > 0),
  currency text not null default 'USD',
  earned_on date not null,
  note text not null default ''
);
create index if not exists earnings_user_idx on earnings (user_id, earned_on);

create table if not exists notifications (
  id serial primary key,
  user_id int not null references users(id) on delete cascade,
  title text not null,
  body text not null default '',
  href text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on notifications (user_id, created_at desc);

create table if not exists submissions (
  id serial primary key,
  kind text not null check (kind in ('new','update','report')),
  platform_id int references platforms(id) on delete cascade,
  name text not null default '',
  website_url text not null default '',
  category_slug text not null default '',
  details text not null default '',
  source_url text not null default '',
  submitter_email text not null default '',
  is_owner boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists submissions_status_idx on submissions (status, created_at desc);

create table if not exists outbound_clicks (
  id bigserial primary key,
  platform_id int references platforms(id) on delete cascade,
  campaign_id int references campaigns(id) on delete set null,
  visitor text not null default '',
  source_path text not null default '',
  affiliate boolean not null default false,
  country text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists outbound_time_idx on outbound_clicks (created_at desc);
create index if not exists outbound_platform_idx on outbound_clicks (platform_id, created_at desc);

create table if not exists page_views (
  id bigserial primary key,
  path text not null,
  visitor text not null default '',
  referrer text not null default '',
  country text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists page_views_time_idx on page_views (created_at desc);

create table if not exists ads (
  id serial primary key,
  name text not null,
  placement text not null,
  network text not null default 'direct' check (network in ('direct','adsense','monetag','adsterra')),
  enabled boolean not null default false,
  headline text not null default '',
  body text not null default '',
  image_url text not null default '',
  target_url text not null default '',
  cta text not null default 'Learn more',
  advertiser text not null default '',
  adsense_slot text not null default '',
  embed_code text not null default '',
  height int not null default 250,
  starts_at date,
  ends_at date,
  impressions int not null default 0,
  clicks int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists influencers (
  id serial primary key,
  user_id int not null unique references users(id) on delete cascade,
  code text not null unique,
  channel_url text not null default '',
  audience_note text not null default '',
  status text not null default 'pending' check (status in ('pending','active','suspended','rejected')),
  commission_per_signup numeric,             -- null = use the default in settings
  payout_method text not null default '',
  payout_details text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists referral_clicks (
  id bigserial primary key,
  influencer_id int not null references influencers(id) on delete cascade,
  visitor text not null default '',
  counted boolean not null default true,     -- false for repeat clicks and bots
  created_at timestamptz not null default now()
);
create index if not exists referral_clicks_idx on referral_clicks (influencer_id, created_at desc);

create table if not exists referral_signups (
  id serial primary key,
  influencer_id int not null references influencers(id) on delete cascade,
  user_id int not null unique references users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','valid','rejected')),
  flags text[] not null default '{}',
  visitor text not null default '',
  commission numeric not null default 0,     -- frozen when the signup becomes valid
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists withdrawals (
  id serial primary key,
  influencer_id int not null references influencers(id) on delete cascade,
  amount numeric not null check (amount > 0),
  status text not null default 'requested' check (status in ('requested','paid','rejected')),
  note text not null default '',
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create table if not exists posts (
  id serial primary key,
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  body text not null default '',
  cover text not null default '',
  topic text not null default '',
  author text not null default 'Earnova editorial',
  status text not null default 'draft' check (status in ('draft','published')),
  seo_title text not null default '',
  seo_description text not null default '',
  published_at date,
  updated_at timestamptz not null default now()
);

create table if not exists subscribers (
  id serial primary key,
  email text not null unique,
  status text not null default 'active' check (status in ('active','unsubscribed')),
  token text not null,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id serial primary key,
  name text not null,
  email text not null,
  topic text not null default 'general',
  body text not null,
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);

create table if not exists audit_log (
  id bigserial primary key,
  user_id int references users(id) on delete set null,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (key text primary key, count int not null, resets_at timestamptz not null);

-- Supabase exposes the public schema through its REST API. The app connects directly as the
-- database owner, so enabling RLS with no policies closes that API without affecting the site.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' and tablename in
    ('settings','categories','countries','platforms','platform_categories','campaigns','users','sessions','tokens',
     'saved_platforms','recent_views','applications','earnings','notifications','submissions','outbound_clicks','page_views',
     'ads','influencers','referral_clicks','referral_signups','withdrawals','posts','subscribers','messages','audit_log','rate_limits')
  loop execute format('alter table %I enable row level security', t); end loop;
end $$;
