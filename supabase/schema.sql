-- ============================================================
--  POLLA WC 2026 — Supabase Database Schema
-- ============================================================
-- Run this in the Supabase SQL editor to set up your project.

-- ─── Extensions ──────────────────────────────────────────────
create extension if not exists "pgcrypto";

-- ─── Tournament config ────────────────────────────────────────
create table if not exists tournament_config (
  id                   int primary key default 1,
  predictions_locked   boolean not null default false,
  group_stage_start    timestamptz not null default '2026-06-11T18:00:00-05:00',
  registration_open    boolean not null default true,
  min_participants     int not null default 20,
  entry_fee_cop        int not null default 150000,
  bank_account         text not null default '1012-2350967',
  account_holder       text not null default 'William Marin',
  bank_name            text not null default 'Bancolombia',
  contact_email        text not null default 'wdmarin@hotmail.com',
  check (id = 1) -- singleton row
);

insert into tournament_config (id) values (1) on conflict do nothing;

-- ─── Participants ─────────────────────────────────────────────
create table if not exists participants (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  email               text not null,
  whatsapp            text not null,
  registration_token  text not null unique default encode(gen_random_bytes(16), 'hex'),
  payment_status      text not null default 'pending'
                        check (payment_status in ('pending', 'confirmed', 'rejected')),
  payment_reference   text,
  admin_notes         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists idx_participants_token on participants (registration_token);
create index if not exists idx_participants_email on participants (email);

-- ─── Matches ─────────────────────────────────────────────────
create table if not exists matches (
  id              text primary key,            -- e.g. "group-A-1"
  phase           text not null
                    check (phase in ('group','round_of_16','quarter_final',
                                     'semi_final','third_place','final')),
  match_group     text,                        -- "A".."L" for group stage
  match_number    int not null,
  home_team       text not null,
  away_team       text not null,
  home_team_code  text not null,
  away_team_code  text not null,
  scheduled_at    timestamptz not null,
  venue           text not null,
  city            text not null,
  home_goals      int,
  away_goals      int,
  result_locked   boolean not null default false,
  created_at      timestamptz not null default now()
);

-- ─── Prediction sets ─────────────────────────────────────────
create table if not exists prediction_sets (
  id              uuid primary key default gen_random_uuid(),
  participant_id  uuid not null references participants(id) on delete cascade,
  is_locked       boolean not null default false,
  submitted_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists idx_predsets_participant on prediction_sets (participant_id);

-- ─── Group predictions ────────────────────────────────────────
create table if not exists group_predictions (
  id              uuid primary key default gen_random_uuid(),
  prediction_set_id uuid not null references prediction_sets(id) on delete cascade,
  match_id        text not null references matches(id),
  home_goals      int not null check (home_goals >= 0),
  away_goals      int not null check (away_goals >= 0),
  unique (prediction_set_id, match_id)
);

create index if not exists idx_grouppred_set on group_predictions (prediction_set_id);

-- ─── Knockout predictions ─────────────────────────────────────
create table if not exists knockout_predictions (
  id              uuid primary key default gen_random_uuid(),
  prediction_set_id uuid not null references prediction_sets(id) on delete cascade,
  phase           text not null
                    check (phase in ('round_of_16','quarter_final',
                                     'semi_final','third_place','final')),
  slot            int not null,               -- position in bracket
  team            text not null,
  unique (prediction_set_id, phase, slot)
);

create index if not exists idx_knockpred_set on knockout_predictions (prediction_set_id);

-- ─── Special predictions ─────────────────────────────────────
create table if not exists special_predictions (
  id              uuid primary key default gen_random_uuid(),
  prediction_set_id uuid not null unique references prediction_sets(id) on delete cascade,
  champion        text not null,
  runner_up       text not null,
  third           text not null,
  fourth          text not null,
  top_scorer      text not null
);

-- ─── Actual tournament results (admin fills in) ───────────────
create table if not exists actual_results (
  id              int primary key default 1,
  champion        text,
  runner_up       text,
  third           text,
  fourth          text,
  top_scorer      text,
  check (id = 1)
);

insert into actual_results (id) values (1) on conflict do nothing;

-- ─── Leaderboard cache (recomputed by edge function) ──────────
create table if not exists leaderboard (
  participant_id   uuid primary key references participants(id) on delete cascade,
  name             text not null,
  group_exact      int not null default 0,
  group_result     int not null default 0,
  round_of_16      int not null default 0,
  quarter_final    int not null default 0,
  semi_final       int not null default 0,
  third_place      int not null default 0,
  final_teams      int not null default 0,
  fourth           int not null default 0,
  third            int not null default 0,
  runner_up        int not null default 0,
  champion         int not null default 0,
  top_scorer       int not null default 0,
  total            int not null default 0,
  updated_at       timestamptz not null default now()
);

-- ─── Row Level Security ───────────────────────────────────────

alter table tournament_config enable row level security;
alter table participants enable row level security;
alter table matches enable row level security;
alter table prediction_sets enable row level security;
alter table group_predictions enable row level security;
alter table knockout_predictions enable row level security;
alter table special_predictions enable row level security;
alter table actual_results enable row level security;
alter table leaderboard enable row level security;

-- Public read for matches, config, and leaderboard
create policy "public_read_matches" on matches for select using (true);
create policy "public_read_config" on tournament_config for select using (true);
create policy "public_read_leaderboard" on leaderboard for select using (true);
create policy "public_read_results" on actual_results for select using (true);

-- Participants: anyone can insert (register), only service role can read/update
create policy "anyone_can_register" on participants for insert with check (true);

-- Predictions: accessible via token (handled in API route with service role)
-- Full CRUD via service_role bypasses RLS automatically

-- ─── Updated_at trigger ───────────────────────────────────────
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger participants_updated_at before update on participants
  for each row execute function update_updated_at();

create trigger predsets_updated_at before update on prediction_sets
  for each row execute function update_updated_at();
