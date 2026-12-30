create table public.rooms (
  key text primary key check (key ~ '^[0-9a-f]{64}$'),
  version bigint not null default 1,
  data jsonb not null check (jsonb_typeof(data)='array' and jsonb_array_length(data)<=256)
);
alter table public.rooms enable row level security;
revoke all on public.rooms from public, anon, authenticated;
create function public.exchange(secret text, expected bigint, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  room_key text := encode(sha256(convert_to(secret,'UTF8')),'hex');
  result jsonb;
begin
  if secret is null or secret !~ '^[0-9a-f]{64}$' then raise exception 'invalid capability'; end if;
  if expected = 0 then
    insert into public.rooms(key,data) values(room_key,payload) on conflict do nothing;
  elsif expected > 0 then
    update public.rooms set data=payload, version=version+1 where key=room_key and version=expected and data<>payload;
  end if;
  select jsonb_build_object('version',version,'items',data) into result from public.rooms where key=room_key;
  return coalesce(result,'{"version":0,"items":[]}'::jsonb);
end $$;
revoke all on function public.exchange(text,bigint,jsonb) from public, authenticated;
grant execute on function public.exchange(text,bigint,jsonb) to anon;
