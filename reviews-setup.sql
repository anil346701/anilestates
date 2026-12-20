-- Anil Estates: customer reviews with admin approval
-- Run once: Supabase dashboard > SQL Editor > New query > paste all > Run.

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 60),
  area text check (area is null or char_length(area) <= 60),
  project text check (project is null or char_length(project) <= 80),
  stars int not null default 5 check (stars between 1 and 5),
  text text not null check (char_length(text) between 10 and 600),
  phone text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),  -- private, for admin verification only
  approved boolean not null default false
);

alter table public.reviews enable row level security;

drop policy if exists "reviews public read approved" on public.reviews;
drop policy if exists "reviews public submit pending" on public.reviews;
drop policy if exists "reviews owner read all" on public.reviews;
drop policy if exists "reviews owner update" on public.reviews;
drop policy if exists "reviews owner delete" on public.reviews;

-- Visitors can read ONLY approved reviews
create policy "reviews public read approved" on public.reviews
  for select to anon, authenticated using (approved = true);

-- Visitors can submit, but only as "not approved"
create policy "reviews public submit pending" on public.reviews
  for insert to anon, authenticated with check (approved = false);

-- Only the owner email can see pending reviews, approve/edit, and delete
create policy "reviews owner read all" on public.reviews
  for select to authenticated using ((auth.jwt() ->> 'email') = 'abothulaanilkumar@gmail.com');
create policy "reviews owner update" on public.reviews
  for update to authenticated
  using ((auth.jwt() ->> 'email') = 'abothulaanilkumar@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'abothulaanilkumar@gmail.com');
create policy "reviews owner delete" on public.reviews
  for delete to authenticated using ((auth.jwt() ->> 'email') = 'abothulaanilkumar@gmail.com');

-- Visitors can never read the phone column
revoke all on public.reviews from anon;
grant insert on public.reviews to anon;
grant select (id, created_at, name, area, project, stars, text, approved) on public.reviews to anon;
grant select, insert, update, delete on public.reviews to authenticated;
