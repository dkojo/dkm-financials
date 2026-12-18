create sequence service_request_ref_seq start 1040;

create table service_requests (
  id         uuid primary key default gen_random_uuid(),
  ref        text not null unique default ('SR-' || nextval('service_request_ref_seq')),
  user_id    uuid not null references users(id) on delete cascade,
  policy_id  uuid references policies(id) on delete set null,
  type       text not null,
  status     text not null default 'needs_review'
             check (status in ('needs_review', 'in_progress', 'waiting_on_client', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index service_requests_status_idx on service_requests (status, created_at desc);

-- Append-only record of who did what. actor_id is null for system actions.
create table audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid references users(id) on delete set null,
  actor_label text not null,
  action     text not null,
  target     text,
  detail     text,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on audit_log (created_at desc);
