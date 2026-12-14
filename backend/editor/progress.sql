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
-- Selective erasure disables synchronization for this account until an explicit
-- future re-enrollment protocol exists. Keep only the account-level tombstone.
create table if not exists fono_progress.erased (
 owner uuid primary key references neon_auth."user"(id) on delete cascade
);
create or replace function fono_progress.erase_progress(target uuid)
returns void language plpgsql security invoker as $
begin
 perform pg_advisory_xact_lock(hashtextextended(target::text,0));
 insert into fono_progress.erased(owner) values(target) on conflict do nothing;
 delete from fono_progress.records where owner=target;
 delete from fono_progress.receipts where owner=target;
end;
$;
revoke all on function fono_progress.erase_progress(uuid) from public;
create or replace function fono_progress.merge_progress(target uuid, op uuid, completed text[], latest text)
returns boolean language plpgsql security invoker as $
begin
 perform pg_advisory_xact_lock(hashtextextended(target::text,0));
 if exists(select 1 from fono_progress.erased where owner=target) then return false; end if;
 insert into fono_progress.receipts(owner,operation) values(target,op) on conflict do nothing;
 if not found then return true; end if;
 insert into fono_progress.records(owner,solved,last_story,revision)
 values(target,array(select distinct unnest(completed)),latest,1)
 on conflict(owner) do update set solved=array(select distinct unnest(fono_progress.records.solved||excluded.solved)),
 last_story=coalesce(excluded.last_story,fono_progress.records.last_story),revision=fono_progress.records.revision+1;
 return true;
end;
$;
revoke all on function fono_progress.merge_progress(uuid,uuid,text[],text) from public;
revoke all on all tables in schema fono_progress from public;
commit;
