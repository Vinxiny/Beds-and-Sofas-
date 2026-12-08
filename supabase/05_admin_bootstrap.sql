-- Allow authenticated users to insert their own profile row (bootstrap)
drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert
  with check (id = public.clerk_user_id());

-- First owner: if you prefer manual, run once in SQL (replace USER_ID):
-- insert into profiles (id, email, role) values ('user_xxx', 'owner@email.com', 'owner')
-- on conflict (id) do update set role = 'owner';
