create table public.stage_invites (
 owner_hash text primary key references public.rooms(key),
 ticket_hash text unique not null,
 expires timestamptz not null
);
alter table public.stage_invites enable row level security;
revoke all on public.stage_invites from public,anon,authenticated;

create function public.manage_stage_invite(secret text,ticket text)
returns boolean language plpgsql security definer set search_path='' as $$
declare owner_key text:=encode(sha256(convert_to(secret,'UTF8')),'hex');
begin
 if secret is null or secret !~ '^[a-f0-9]{64}$' then return false; end if;
 if ticket is null then
   delete from public.stage_invites where owner_hash=owner_key;
   return true;
 end if;
 if ticket !~ '^i[a-f0-9]{64}$' then return false; end if;
 insert into public.stage_invites values(owner_key,encode(sha256(convert_to(ticket,'UTF8')),'hex'),now()+interval '24 hours')
 on conflict(owner_hash) do update set ticket_hash=excluded.ticket_hash,expires=excluded.expires;
 return true;
end $$;
create function public.guest_exchange(secret text, expected bigint,payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare room_key text; result jsonb;
begin
 select owner_hash into room_key from public.stage_invites where ticket_hash=encode(sha256(convert_to(secret,'UTF8')),'hex') and expires>clock_timestamp() for share;
 if room_key is null then return null; end if;
 if expected>0 then
 update public.rooms set data=payload,version=version+1 where key=room_key and version=expected and data<>payload;
 end if;
 select jsonb_build_object('version',version,'items',data) into result from public.rooms where key=room_key;
 return result;
end $$;
revoke all on function public.manage_stage_invite(text,text),public.guest_exchange(text,bigint,jsonb) from public,authenticated;
grant execute on function public.manage_stage_invite(text,text),public.guest_exchange(text,bigint,jsonb) to anon;
