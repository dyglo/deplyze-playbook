create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net;

grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

create table public.folders (
  id text primary key,
  name text not null,
  is_open boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table public.playbooks (
  id text primary key,
  folder_id text not null references public.folders (id) on delete restrict,
  title text not null default '',
  blocks jsonb not null default '[]'::jsonb,
  starred boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint playbooks_blocks_is_array check (jsonb_typeof(blocks) = 'array')
);

create index playbooks_folder_id_idx on public.playbooks (folder_id);
create index playbooks_updated_at_idx on public.playbooks (updated_at desc);
create index folders_sort_order_idx on public.folders (sort_order);

create table public.keep_alive (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now()
);

alter table public.folders enable row level security;
alter table public.playbooks enable row level security;
alter table public.keep_alive enable row level security;

grant select, insert, update, delete on public.folders to anon, authenticated, service_role;
grant select, insert, update, delete on public.playbooks to anon, authenticated, service_role;
grant select on public.keep_alive to anon, authenticated, service_role;
grant insert, delete on public.keep_alive to service_role;
grant usage, select on sequence public.keep_alive_id_seq to service_role;

-- The app has no login. These policies match that: one shared workspace.
create policy folders_all on public.folders
  for all to anon, authenticated
  using (true)
  with check (true);

create policy playbooks_all on public.playbooks
  for all to anon, authenticated
  using (true)
  with check (true);

create policy keep_alive_read on public.keep_alive
  for select to anon, authenticated
  using (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chart-images',
  'chart-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
);

create policy chart_images_select on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'chart-images');

create policy chart_images_insert on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'chart-images');

create policy chart_images_update on storage.objects
  for update to anon, authenticated
  using (bucket_id = 'chart-images')
  with check (bucket_id = 'chart-images');

create policy chart_images_delete on storage.objects
  for delete to anon, authenticated
  using (bucket_id = 'chart-images');

create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon, authenticated;

create or replace function private.ping_keep_alive()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  project_url text;
  api_key text;
begin
  insert into public.keep_alive (ran_at) values (now());
  delete from public.keep_alive where ran_at < now() - interval '14 days';

  select decrypted_secret into project_url
  from vault.decrypted_secrets
  where name = 'project_url'
  limit 1;

  select decrypted_secret into api_key
  from vault.decrypted_secrets
  where name = 'publishable_key'
  limit 1;

  if project_url is null or api_key is null then
    return;
  end if;

  perform net.http_get(
    url := project_url || '/rest/v1/keep_alive?select=id&limit=1',
    headers := jsonb_build_object(
      'apikey', api_key,
      'Authorization', 'Bearer ' || api_key,
      'Accept', 'application/json'
    ),
    timeout_milliseconds := 5000
  );
end;
$$;

revoke all on function private.ping_keep_alive() from public;
revoke all on function private.ping_keep_alive() from anon, authenticated;

select cron.schedule(
  'playbook-keep-alive',
  '15 1,7,13,19 * * *',
  $$select private.ping_keep_alive()$$
);
