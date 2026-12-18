-- Users: clients and admins share one table, split by role.
create table users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique check (email = lower(email)),
  password_hash text not null,
  first_name    text not null,
  last_name     text not null,
  role          text not null default 'client' check (role in ('client', 'admin')),
  created_at    timestamptz not null default now()
);

create table policies (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references users(id) on delete cascade,
  product        text not null,
  policy_number  text not null unique,
  coverage_cents bigint not null check (coverage_cents > 0),
  premium_cents  integer not null check (premium_cents >= 0),
  next_due       date,
  status         text not null default 'active' check (status in ('pending', 'active', 'lapsed', 'cancelled')),
  created_at     timestamptz not null default now()
);
create index policies_user_id_idx on policies (user_id);

create table documents (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references users(id) on delete cascade,
  policy_id uuid references policies(id) on delete set null,
  title     text not null,
  posted_at timestamptz not null default now(),
  read_at   timestamptz
);
create index documents_user_posted_idx on documents (user_id, posted_at desc);
