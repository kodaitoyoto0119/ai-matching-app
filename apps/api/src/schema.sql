-- Supabase-compatible Postgres schema for よりそう (Yorisou) MVP.
-- Apply on Supabase SQL editor or any Postgres 15+.
-- Local default uses PGlite (embedded Postgres) with this same file.

create table if not exists users (
  id text primary key,
  display_name text not null,
  age integer not null check (age >= 18),
  gender text not null check (gender in ('male', 'female', 'nonbinary')),
  seeking jsonb not null default '[]'::jsonb,
  area text not null default '渋谷',
  personality_id text not null default 'concierge',
  availability jsonb not null default '{"weekdays":[6,0],"timeBand":"evening"}'::jsonb,
  profile jsonb not null default '{"hobbies":[],"values":[],"extra":{}}'::jsonb,
  is_demo_seed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists photos (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists chat_messages (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists daily_proposals (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  candidate_id text not null references users(id) on delete cascade,
  for_date date not null,
  score integer not null default 0,
  reasons jsonb not null default '[]'::jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'interested', 'declined', 'blocked')),
  created_at timestamptz not null default now(),
  unique (user_id, candidate_id, for_date)
);

create table if not exists meetings (
  id text primary key,
  initiator_id text not null references users(id) on delete cascade,
  counterpart_id text not null references users(id) on delete cascade,
  slots jsonb not null default '[]'::jsonb,
  selected_slot jsonb,
  venue jsonb not null,
  status text not null default 'pending_approval'
    check (status in ('pending_approval', 'approved', 'declined', 'cancelled')),
  decline_message text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table if not exists blocks (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  target_id text not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, target_id)
);

create table if not exists reports (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  target_id text not null references users(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists photos_user_idx on photos(user_id);
create index if not exists chat_user_idx on chat_messages(user_id, created_at);
create index if not exists proposals_user_date_idx on daily_proposals(user_id, for_date);
create index if not exists meetings_parties_idx on meetings(initiator_id, counterpart_id);
