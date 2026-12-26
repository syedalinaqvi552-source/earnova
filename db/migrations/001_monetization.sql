-- Monetization: affiliate links, CPA offers, sponsorships, ad controls, ledger, commissions and fraud checks.
-- Applied once. See lib/migrate.ts.

-- Staff roles. "finance" handles money records, "marketing" handles links, offers and ads.
alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check check (role in ('user','marketing','finance','admin'));

alter table platforms add column cta text not null default 'Apply now' check (cta in ('Apply now','Visit website','Get started'));

create table affiliate_networks (
  id serial primary key,
  name text not null unique,
  website text not null default '',
  kind text not null default 'affiliate' check (kind in ('affiliate','cpa','both')),
  tracking_domains text[] not null default '{}',     -- links for this network must use one of these domains
  click_param text not null default 'subid',         -- query parameter that carries our click ID
  callback_enabled boolean not null default false,
  key_version int not null default 1,                -- raise it to replace the callback key
  allowed_ips text[] not null default '{}',
  require_signature boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table affiliate_links (
  id serial primary key,
  name text not null,
  platform_id int not null references platforms(id) on delete cascade,
  network_id int references affiliate_networks(id) on delete restrict,
  kind text not null default 'affiliate' check (kind in ('affiliate','referral')),
  url text not null,
  status text not null default 'pending' check (status in ('pending','active','paused')),
  countries text[] not null default '{}',
  priority int not null default 100,
  commission_type text not null default 'fixed' check (commission_type in ('fixed','percent')),
  commission_value numeric not null default 0,
  commission_currency text not null default 'USD',
  conditions text not null default '',
  downstream text not null default 'unknown' check (downstream in ('unknown','allowed','not_allowed')),
  starts_at date,
  ends_at date,
  created_at timestamptz not null default now()
);
create index affiliate_links_platform_idx on affiliate_links (platform_id, status);

create table cpa_offers (
  id serial primary key,
  name text not null,
  logo_url text not null default '',
  description text not null default '',
  offer_type text not null,
  required_action text not null default '',
  terms text not null default '',
  countries text[] not null default '{}',
  devices text[] not null default '{}',
  tracking_url text not null,
  network_id int not null references affiliate_networks(id) on delete restrict,
  platform_id int references platforms(id) on delete set null,
  commission numeric not null default 0,
  commission_currency text not null default 'USD',
  downstream text not null default 'unknown' check (downstream in ('unknown','allowed','not_allowed')),
  status text not null default 'inactive' check (status in ('active','inactive')),
  expires_at date,
  created_at timestamptz not null default now()
);

create table uploads (
  id text primary key,
  user_id int references users(id) on delete set null,
  mime text not null,
  bytes bytea not null,
  width int not null,
  height int not null,
  created_at timestamptz not null default now()
);

create table ad_packages (
  id serial primary key,
  name text not null,
  price numeric not null check (price >= 0),
  days int not null default 30 check (days > 0),
  features text[] not null default '{}',
  category_slot boolean not null default true,
  home_slot boolean not null default false,
  banner_slot boolean not null default false,
  report boolean not null default false,
  priority int not null default 10,
  active boolean not null default true,
  sort int not null default 100
);
insert into ad_packages (name, price, features, category_slot, home_slot, banner_slot, report, priority, sort) values
  ('Starter', 49, array['Sponsored category listing','Sponsored badge','Basic performance analytics'], true, false, false, false, 10, 10),
  ('Professional', 149, array['Featured homepage placement','Priority category placement','Sponsored badge','Performance analytics'], true, true, false, false, 20, 20),
  ('Enterprise', 299, array['Premium homepage placement','Dedicated promotional banner','Featured category placement','Campaign performance report'], true, true, true, true, 30, 30);

create table advertisers (
  id serial primary key,
  user_id int unique references users(id) on delete set null,
  company text not null,
  website text not null,
  contact_name text not null,
  email text not null,
  country text not null default '',
  address text not null default '',
  tax_id text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','suspended','rejected')),
  admin_note text not null default '',
  created_at timestamptz not null default now()
);

create table sponsor_campaigns (
  id serial primary key,
  advertiser_id int not null references advertisers(id) on delete restrict,
  package_id int references ad_packages(id) on delete set null,
  package_name text not null,
  price numeric not null,
  days int not null,
  category_slot boolean not null,
  home_slot boolean not null,
  banner_slot boolean not null,
  report boolean not null,
  priority int not null,
  name text not null,
  tagline text not null default '',
  target_url text not null,
  category_id int references categories(id) on delete set null,
  logo_id text references uploads(id) on delete set null,
  banner_id text references uploads(id) on delete set null,
  status text not null default 'submitted' check (status in ('submitted','approved','active','paused','rejected','expired','cancelled')),
  review_note text not null default '',
  starts_on date not null,
  ends_on date not null,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index sponsor_campaigns_live_idx on sponsor_campaigns (status, starts_on, ends_on);

create sequence invoice_seq;
create table invoices (
  id serial primary key,
  number text not null unique,
  token text not null unique,
  campaign_id int not null references sponsor_campaigns(id) on delete restrict,
  bill_to jsonb not null,
  description text not null,
  amount numeric not null check (amount >= 0),
  currency text not null default 'USD',
  status text not null default 'unpaid' check (status in ('unpaid','paid','void','refunded')),
  issued_on date not null default current_date,
  due_on date not null,
  paid_at timestamptz
);
create unique index invoices_open_idx on invoices (campaign_id) where status in ('unpaid','paid');

create table payments (
  id serial primary key,
  invoice_id int not null references invoices(id) on delete restrict,
  provider text not null check (provider in ('stripe','manual')),
  provider_ref text not null,
  amount numeric not null check (amount > 0),
  currency text not null,
  status text not null default 'submitted' check (status in ('submitted','confirmed','rejected','refunded')),
  refunded numeric not null default 0,
  intent text not null default '',
  note text not null default '',
  reviewed_by int references users(id) on delete set null,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unique (provider, provider_ref)
);
create table webhook_events (provider text not null, event_id text not null, created_at timestamptz not null default now(), primary key (provider, event_id));

-- Clicks carry a unique ID that partners send back with a conversion.
alter table outbound_clicks drop constraint if exists outbound_clicks_platform_id_fkey;
alter table outbound_clicks add constraint outbound_clicks_platform_id_fkey foreign key (platform_id) references platforms(id) on delete set null;
alter table outbound_clicks add column click_id text unique, add column link_id int references affiliate_links(id) on delete set null,
  add column network_id int references affiliate_networks(id) on delete set null, add column offer_id int references cpa_offers(id) on delete set null,
  add column influencer_id int references influencers(id) on delete set null, add column user_id int references users(id) on delete set null,
  add column device text not null default '', add column kind text not null default 'direct' check (kind in ('direct','affiliate','referral','cpa','sponsored'));
update outbound_clicks set kind = 'affiliate' where affiliate;
create index outbound_visitor_idx on outbound_clicks (visitor, created_at desc);
create index outbound_kind_idx on outbound_clicks (kind, created_at desc);

create table conversions (
  id serial primary key,
  network_id int not null references affiliate_networks(id) on delete restrict,
  external_id text not null,
  event text not null default '',
  click_id text not null references outbound_clicks(click_id) on delete restrict,
  source text not null check (source in ('affiliate','referral','cpa')),
  link_id int references affiliate_links(id) on delete set null,
  offer_id int references cpa_offers(id) on delete set null,
  platform_id int references platforms(id) on delete set null,
  country text not null default '',
  status text not null check (status in ('pending','confirmed','reversed')),
  amount numeric not null default 0 check (amount >= 0),
  currency text not null default 'USD',
  via text not null default 'postback' check (via in ('postback','manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (network_id, external_id)
);
-- A CPA offer pays once for each click and event.
create unique index conversions_offer_once_idx on conversions (click_id, event) where offer_id is not null;

-- The ledger. Rows are never deleted: a mistake is reversed, so the history stays complete.
create table ledger (
  id serial primary key,
  source text not null check (source in ('affiliate','referral','adsense','adsterra','monetag','cpa','sponsored','other')),
  status text not null check (status in ('estimated','pending','confirmed','reversed')),
  amount numeric not null,
  currency text not null default 'USD',
  amount_usd numeric,                                 -- null until an exchange rate exists
  occurred_on date not null,
  country text not null default '',
  platform_id int references platforms(id) on delete set null,
  dedupe_key text not null,
  method text not null check (method in ('postback','manual','csv','api','payment','adjustment')),
  conversion_id int unique references conversions(id) on delete restrict,
  payment_id int references payments(id) on delete restrict,
  note text not null default '',
  created_by int references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, dedupe_key)
);
create index ledger_day_idx on ledger (occurred_on, source, status);

create table integration_runs (id serial primary key, provider text not null, ok boolean not null, message text not null default '', rows int not null default 0, created_at timestamptz not null default now());

-- Influencer commissions: a share of confirmed, eligible revenue.
alter table influencers add column commission_percent numeric check (commission_percent between 0 and 100);
create unique index influencers_code_ci_idx on influencers (lower(code));
alter table withdrawals alter column influencer_id drop not null;
alter table withdrawals drop constraint withdrawals_influencer_id_fkey;
alter table withdrawals add constraint withdrawals_influencer_id_fkey foreign key (influencer_id) references influencers(id) on delete set null;
alter table withdrawals add column payout_method text not null default '', add column payout_details text not null default '', add column payee text not null default '';
update withdrawals w set payout_method = i.payout_method, payout_details = i.payout_details, payee = i.code from influencers i where i.id = w.influencer_id;
create table commissions (
  id serial primary key,
  influencer_id int references influencers(id) on delete set null,
  payee text not null,
  kind text not null check (kind in ('revenue','signup','adjustment')),
  ledger_id int references ledger(id) on delete restrict,
  signup_id int references referral_signups(id) on delete set null,
  base_usd numeric not null default 0,
  percent numeric not null default 0,
  amount numeric not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','paid')),
  reason text not null default '',
  withdrawal_id int references withdrawals(id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index commissions_revenue_idx on commissions (ledger_id) where kind = 'revenue';
create unique index commissions_signup_idx on commissions (signup_id) where kind = 'signup';
create index commissions_influencer_idx on commissions (influencer_id, status);
-- Carry over balances earned under the earlier per-signup rule.
insert into commissions (influencer_id, payee, kind, signup_id, amount, status, reason, decided_at)
  select r.influencer_id, i.code, 'signup', r.id, r.commission, 'approved', 'Carried over', r.reviewed_at from referral_signups r join influencers i on i.id = r.influencer_id where r.status = 'valid' and r.commission > 0;
insert into commissions (influencer_id, payee, kind, amount, status, reason, decided_at)
  select w.influencer_id, i.code, 'adjustment', -sum(w.amount), 'approved', 'Earlier withdrawals', now() from withdrawals w join influencers i on i.id = w.influencer_id where w.status <> 'rejected' group by 1, 2;

create table fraud_flags (
  id serial primary key,
  kind text not null,
  ref text not null,
  severity text not null default 'medium' check (severity in ('low','medium','high')),
  detail text not null default '',
  hits int not null default 1,
  status text not null default 'open' check (status in ('open','cleared','confirmed')),
  created_at timestamptz not null default now(),
  reviewed_by int references users(id) on delete set null,
  reviewed_at timestamptz,
  unique (kind, ref)
);

-- Advertising positions and rules.
create table ad_placements (
  key text primary key,
  label text not null,
  page text not null,
  enabled boolean not null default true,
  networks text[] not null default '{direct,adsense,adsterra,monetag}',  -- first match wins, the rest are fallbacks
  device text not null default 'all' check (device in ('all','desktop','mobile')),
  countries text[] not null default '{}',
  excluded_countries text[] not null default '{}',
  daily_cap int not null default 0,                    -- views per visitor per day, 0 = no limit
  min_height int not null default 120,
  sort int not null default 100
);
insert into ad_placements (key, label, page, min_height, sort) values
  ('home-middle','Between sections','Homepage',120,10), ('home-lower','Above the guides','Homepage',120,20),
  ('category-top','Above listings','Category pages',120,30), ('platform-side','Side column','Platform details',250,40),
  ('platform-lower','Below the details','Platform details',120,45), ('blog-body','After the article','Blog articles',120,50),
  ('directory-top','Above the results','Search results',120,60), ('directory-bottom','Below the results','Search results',120,70),
  ('sidebar','Under the filters','Sidebar',250,80), ('footer','Above the footer','Footer',120,90),
  ('campaigns-top','Above the campaigns','Clipping campaigns',120,100), ('newsletter','Beside the newsletter form','Footer',120,110);
update ad_placements set device = 'desktop' where key = 'sidebar';

-- Free-form scripts are no longer accepted. Third-party units are described by an ID, a format and a size.
alter table ads add column unit_id text not null default '', add column unit_format text not null default 'banner' check (unit_format in ('banner','native','inpage')),
  add column script_host text not null default '', add column width int not null default 300, add column device text not null default 'all' check (device in ('all','desktop','mobile')),
  add column countries text[] not null default '{}', add column daily_cap int not null default 0;
update ads set enabled = false where network in ('monetag','adsterra');
update ads set embed_code = '';

create table impressions (
  kind text not null check (kind in ('ad','sponsor')),
  ref_id int not null,
  day date not null default current_date,
  placement text not null default '',
  country text not null default '',
  device text not null default '',
  views int not null default 0,
  clicks int not null default 0,
  primary key (kind, ref_id, day, placement, country, device)
);
create table exposures (visitor text not null, ref text not null, day date not null default current_date, n int not null default 0, primary key (visitor, ref, day));

create table consent_log (id bigserial primary key, visitor text not null, choice text not null, region text not null default '', gpc boolean not null default false, policy text not null, created_at timestamptz not null default now());

-- Financial and audit records cannot be deleted, even by mistake.
create function refuse_delete() returns trigger language plpgsql as $f$ begin raise exception 'Records in % cannot be deleted', tg_table_name; end $f$;
create trigger keep_ledger before delete on ledger for each row execute function refuse_delete();
create trigger keep_payments before delete on payments for each row execute function refuse_delete();
create trigger keep_invoices before delete on invoices for each row execute function refuse_delete();
create trigger keep_commissions before delete on commissions for each row execute function refuse_delete();
create trigger keep_withdrawals before delete on withdrawals for each row execute function refuse_delete();
create trigger keep_audit before delete on audit_log for each row execute function refuse_delete();
alter table audit_log add column before jsonb, add column after jsonb;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop execute format('alter table %I enable row level security', t); end loop;
end $$;
