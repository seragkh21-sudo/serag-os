-- Skill evidence that follows the account instead of one browser.
-- One row per retained practice check. The client keeps a local copy and syncs here.
create table if not exists public.english_skill_evidence (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 client_event_id text not null check(char_length(client_event_id) between 8 and 80),
 skill text not null check(skill in ('recognition','recall','grammar','grammar-production','building','expression')),
 item_key text not null check(item_key ~ '^[a-f0-9]{1,8}$'),
 topic text not null default '' check(char_length(topic) <= 100),
 evidence_date date not null,
 correct boolean not null,
 assisted boolean not null,
 occurred_at timestamptz not null,
 created_at timestamptz not null default now(),
 unique(user_id, client_event_id),
 unique(user_id, skill, item_key, evidence_date)
);
create index if not exists english_skill_evidence_owner_time on public.english_skill_evidence(user_id, occurred_at desc);
alter table public.english_skill_evidence enable row level security;
revoke all on public.english_skill_evidence from anon,authenticated;
grant select,insert on public.english_skill_evidence to authenticated;
create policy english_skill_evidence_read on public.english_skill_evidence for select to authenticated using((select auth.uid())=user_id);
create policy english_skill_evidence_insert on public.english_skill_evidence for insert to authenticated with check((select auth.uid())=user_id);
