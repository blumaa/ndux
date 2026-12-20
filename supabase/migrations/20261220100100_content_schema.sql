-- Public site content. Localized text = jsonb {en, es}; en required, es optional (UI falls back to en).

create domain public.localized as jsonb
  check (value is null or coalesce(jsonb_typeof(value) = 'object' and jsonb_typeof(value -> 'en') = 'string', false));

-- Single row: business contact + footer facts.
create table public.site_settings (
  id                 int primary key default 1 check (id = 1),
  business_name      text not null default '',
  tagline            public.localized,
  phone              text not null default '',
  email              text not null default '',
  address_street     text not null default '',
  address_suite      text not null default '',
  address_city       text not null default '',
  address_region     text not null default '',
  address_postal     text not null default '',
  parking_note       public.localized,
  accessibility_note public.localized,
  language_note      public.localized,
  facebook_url       text not null default '',
  reviews_url        text not null default '',
  logo_path          text not null default '',
  credits            public.localized,
  footer_tagline     public.localized,
  timezone           text not null default 'America/Chicago',
  updated_at         timestamptz not null default now()
);
insert into public.site_settings (id) values (1);

-- Short UI copy overrides (hero lines, CTA labels). Overlaid on locale json at runtime.
create table public.site_copy (
  key        text not null,
  lang       text not null check (lang in ('en', 'es')),
  value      text not null,
  updated_at timestamptz not null default now(),
  primary key (key, lang)
);

create table public.pages (
  slug         text primary key check (slug ~ '^[a-z0-9-]+$'),
  sort         int not null default 0,
  show_in_nav  boolean not null default true,
  nav_label    public.localized not null,
  title        public.localized not null,
  description  public.localized not null,
  hero_path    text not null default '',
  hero_caption public.localized,
  updated_at   timestamptz not null default now()
);

-- Free-form text blocks per page. body = sanitized HTML per language.
create table public.page_sections (
  id         uuid primary key default gen_random_uuid(),
  page_slug  text not null references public.pages (slug) on update cascade on delete cascade,
  sort       int not null default 0,
  kind       text not null default 'text' check (kind in ('text', 'note', 'quote')),
  heading    public.localized,
  body       public.localized not null,
  image_path text not null default '',
  caption    public.localized,
  updated_at timestamptz not null default now()
);
create index page_sections_page_idx on public.page_sections (page_slug, sort);

create table public.services (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9-]+$'),
  sort       int not null default 0,
  active     boolean not null default true,
  featured   boolean not null default true,
  name       public.localized not null,
  summary    public.localized,
  body       public.localized,
  image_path text not null default '',
  updated_at timestamptz not null default now()
);

create table public.price_groups (
  id         uuid primary key default gen_random_uuid(),
  sort       int not null default 0,
  name       public.localized not null,
  note       public.localized,
  updated_at timestamptz not null default now()
);

create table public.price_items (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.price_groups (id) on delete cascade,
  sort        int not null default 0,
  label       public.localized not null,
  price_cents int not null check (price_cents >= 0),
  note        public.localized,
  updated_at  timestamptz not null default now()
);
create index price_items_group_idx on public.price_items (group_id, sort);

-- items: jsonb array of localized strings.
create table public.benefit_groups (
  id         uuid primary key default gen_random_uuid(),
  sort       int not null default 0,
  name       public.localized not null,
  items      jsonb not null default '[]' check (jsonb_typeof(items) = 'array'),
  updated_at timestamptz not null default now()
);

create table public.testimonials (
  id         uuid primary key default gen_random_uuid(),
  sort       int not null default 0,
  quote      public.localized not null,
  author     text not null,
  place      text not null default '',
  updated_at timestamptz not null default now()
);

create table public.faqs (
  id         uuid primary key default gen_random_uuid(),
  sort       int not null default 0,
  question   public.localized not null,
  answer     public.localized not null,
  updated_at timestamptz not null default now()
);

create table public.credentials (
  id         uuid primary key default gen_random_uuid(),
  sort       int not null default 0,
  period     text not null default '',
  title      public.localized not null,
  updated_at timestamptz not null default now()
);

create table public.classes (
  id         uuid primary key default gen_random_uuid(),
  sort       int not null default 0,
  active     boolean not null default true,
  title      public.localized not null,
  summary    public.localized,
  body       public.localized not null,
  updated_at timestamptz not null default now()
);

create table public.posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title        public.localized not null,
  excerpt      public.localized,
  body         public.localized not null,
  image_path   text not null default '',
  published_at timestamptz,
  updated_at   timestamptz not null default now()
);
create index posts_published_idx on public.posts (published_at desc);

do $$
declare t text;
begin
  foreach t in array array[
    'site_settings', 'site_copy', 'pages', 'page_sections', 'services', 'price_groups',
    'price_items', 'benefit_groups', 'testimonials', 'faqs', 'credentials', 'classes', 'posts'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;
