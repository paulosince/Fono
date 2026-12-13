begin;
create table if not exists fono_editor.invite_codes(
  owner uuid primary key,
  code uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default clock_timestamp()
);
create table if not exists fono_editor.referrals(
  referred uuid primary key,
  referrer uuid not null,
  recorded_at timestamptz not null default clock_timestamp(),
  check(referred<>referrer)
);
create index if not exists fono_editor_referrals_referrer on fono_editor.referrals(referrer);
revoke all on fono_editor.invite_codes,fono_editor.referrals from public;
commit;
