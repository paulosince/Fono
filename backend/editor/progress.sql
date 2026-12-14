begin;
create schema if not exists fono_progress;
revoke all on schema fono_progress from public;
create table if not exists fono_progress.records (
 owner uuid primary key references neon_auth."user"(id) on delete cascade,
 solved text[] not null default '{}',
 last_story text,
 revision bigint not null default 0
);
create table if not exists fono_progress.receipts (
 owner uuid not null references neon_auth."user"(id) on delete cascade,
 operation uuid not null,
 primary key(owner,operation)
);
revoke all on all tables in schema fono_progress from public;
commit;
