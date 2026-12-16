-- Apply this entire migration manually in the Supabase SQL Editor.
-- Keep email confirmation enabled in Supabase Auth. The admin policies require
-- a confirmed Auth account for tafartechlabs@gmail.com.

begin;

-- Remove the original shared-workspace policies and anonymous table access.
drop policy if exists folders_all on public.folders;
drop policy if exists playbooks_all on public.playbooks;
drop policy if exists folders_signed_in_read on public.folders;
drop policy if exists folders_admin_insert on public.folders;
drop policy if exists folders_admin_update on public.folders;
drop policy if exists folders_admin_delete on public.folders;
drop policy if exists playbooks_signed_in_read on public.playbooks;
drop policy if exists playbooks_admin_insert on public.playbooks;
drop policy if exists playbooks_admin_update on public.playbooks;
drop policy if exists playbooks_admin_delete on public.playbooks;

revoke all on table public.folders from anon, public;
revoke all on table public.playbooks from anon, public;
grant select, insert, update, delete on table public.folders to authenticated;
grant select, insert, update, delete on table public.playbooks to authenticated;

create or replace function public.is_playbook_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users as u
    where u.id = auth.uid()
      and lower(u.email) = 'tafartechlabs@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;

revoke all on function public.is_playbook_admin() from public, anon;
grant execute on function public.is_playbook_admin() to authenticated;

create policy folders_signed_in_read on public.folders
  for select to authenticated
  using (auth.uid() is not null);

create policy folders_admin_insert on public.folders
  for insert to authenticated
  with check (
    public.is_playbook_admin()
  );

create policy folders_admin_update on public.folders
  for update to authenticated
  using (
    public.is_playbook_admin()
  )
  with check (
    public.is_playbook_admin()
  );

create policy folders_admin_delete on public.folders
  for delete to authenticated
  using (
    public.is_playbook_admin()
  );

create policy playbooks_signed_in_read on public.playbooks
  for select to authenticated
  using (auth.uid() is not null);

create policy playbooks_admin_insert on public.playbooks
  for insert to authenticated
  with check (
    public.is_playbook_admin()
  );

create policy playbooks_admin_update on public.playbooks
  for update to authenticated
  using (
    public.is_playbook_admin()
  )
  with check (
    public.is_playbook_admin()
  );

create policy playbooks_admin_delete on public.playbooks
  for delete to authenticated
  using (
    public.is_playbook_admin()
  );

-- Keep chart images private and stream them through authenticated Storage reads.
update storage.buckets
set public = false
where id = 'chart-images';

drop policy if exists chart_images_select on storage.objects;
drop policy if exists chart_images_insert on storage.objects;
drop policy if exists chart_images_update on storage.objects;
drop policy if exists chart_images_delete on storage.objects;
drop policy if exists chart_images_signed_in_read on storage.objects;
drop policy if exists chart_images_admin_insert on storage.objects;
drop policy if exists chart_images_admin_update on storage.objects;
drop policy if exists chart_images_admin_delete on storage.objects;

grant select, insert, update, delete on table storage.objects to authenticated;

create policy chart_images_signed_in_read on storage.objects
  for select to authenticated
  using (bucket_id = 'chart-images' and auth.uid() is not null);

create policy chart_images_admin_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chart-images'
    and public.is_playbook_admin()
  );

create policy chart_images_admin_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'chart-images'
    and public.is_playbook_admin()
  )
  with check (
    bucket_id = 'chart-images'
    and public.is_playbook_admin()
  );

create policy chart_images_admin_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chart-images'
    and public.is_playbook_admin()
  );

-- keep_alive grants, policies, and the existing cron function/schedule are untouched.
commit;
