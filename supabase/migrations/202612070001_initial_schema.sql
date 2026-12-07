create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  timezone text not null default 'America/Chicago',
  preferred_group_size text not null default '4-5' check (preferred_group_size in ('2-3', '4-5', '6+')),
  study_styles text[] not null default '{}',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  created_at timestamptz not null default now()
);

create table public.course_enrollments (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, course_id)
);

create table public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_minute smallint not null check (start_minute between 0 and 1439),
  end_minute smallint not null check (end_minute between 1 and 1440 and end_minute > start_minute),
  created_at timestamptz not null default now(),
  unique (profile_id, day_of_week, start_minute, end_minute)
);

create table public.study_groups (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  organizer_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  focus text not null check (focus in ('homework_help', 'exam_review', 'project_discussion')),
  description text not null default '',
  max_size smallint not null default 5 check (max_size between 2 and 12),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('organizer', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);

create table public.join_requests (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (group_id, requester_id)
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  meeting_url text,
  agenda text not null default '',
  created_at timestamptz not null default now()
);

create table public.session_rsvps (
  session_id uuid not null references public.sessions(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  response text not null check (response in ('going', 'maybe', 'cant_go')),
  updated_at timestamptz not null default now(),
  primary key (session_id, profile_id)
);

create table public.group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index availability_profile_day_idx on public.availability_slots(profile_id, day_of_week);
create index groups_course_idx on public.study_groups(course_id);
create index members_profile_idx on public.group_members(profile_id);
create index sessions_group_start_idx on public.sessions(group_id, starts_at);

create or replace function public.add_group_organizer()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.group_members(group_id, profile_id, role) values (new.id, new.organizer_id, 'organizer');
  return new;
end;
$$;

create trigger group_add_organizer after insert on public.study_groups
for each row execute function public.add_group_organizer();

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_enrollments enable row level security;
alter table public.availability_slots enable row level security;
alter table public.study_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.join_requests enable row level security;
alter table public.sessions enable row level security;
alter table public.session_rsvps enable row level security;
alter table public.group_posts enable row level security;

create policy "Authenticated users can read profiles" on public.profiles for select to authenticated using (true);
create policy "Users create their profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users update their profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "Authenticated users read courses" on public.courses for select to authenticated using (true);
create policy "Users read enrollments" on public.course_enrollments for select to authenticated using (true);
create policy "Users add own enrollments" on public.course_enrollments for insert to authenticated with check (profile_id = auth.uid());
create policy "Users remove own enrollments" on public.course_enrollments for delete to authenticated using (profile_id = auth.uid());
create policy "Users read own availability" on public.availability_slots for select to authenticated using (profile_id = auth.uid());
create policy "Users add own availability" on public.availability_slots for insert to authenticated with check (profile_id = auth.uid());
create policy "Users update own availability" on public.availability_slots for update to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "Users remove own availability" on public.availability_slots for delete to authenticated using (profile_id = auth.uid());
create policy "Authenticated users read groups" on public.study_groups for select to authenticated using (true);
create policy "Users create groups" on public.study_groups for insert to authenticated with check (organizer_id = auth.uid());
create policy "Organizers update groups" on public.study_groups for update to authenticated using (organizer_id = auth.uid()) with check (organizer_id = auth.uid());
create policy "Authenticated users read memberships" on public.group_members for select to authenticated using (true);
create policy "Users read relevant requests" on public.join_requests for select to authenticated using (requester_id = auth.uid() or exists (select 1 from public.study_groups g where g.id = group_id and g.organizer_id = auth.uid()));
create policy "Users request membership" on public.join_requests for insert to authenticated with check (requester_id = auth.uid());
create policy "Users cancel own requests" on public.join_requests for update to authenticated using (requester_id = auth.uid() or exists (select 1 from public.study_groups g where g.id = group_id and g.organizer_id = auth.uid()));
create policy "Members read sessions" on public.sessions for select to authenticated using (exists (select 1 from public.group_members gm where gm.group_id = group_id and gm.profile_id = auth.uid()));
create policy "Members create sessions" on public.sessions for insert to authenticated with check (created_by = auth.uid() and exists (select 1 from public.group_members gm where gm.group_id = group_id and gm.profile_id = auth.uid()));
create policy "Members read rsvps" on public.session_rsvps for select to authenticated using (exists (select 1 from public.sessions s join public.group_members gm on gm.group_id = s.group_id where s.id = session_id and gm.profile_id = auth.uid()));
create policy "Users manage own rsvp" on public.session_rsvps for all to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "Members read posts" on public.group_posts for select to authenticated using (exists (select 1 from public.group_members gm where gm.group_id = group_id and gm.profile_id = auth.uid()));
create policy "Members create posts" on public.group_posts for insert to authenticated with check (author_id = auth.uid() and exists (select 1 from public.group_members gm where gm.group_id = group_id and gm.profile_id = auth.uid()));

insert into public.courses(code, title) values
  ('CS 409', 'The Art of Web Programming'),
  ('CS 425', 'Distributed Systems'),
  ('CS 412', 'Introduction to Data Mining'),
  ('CS 498', 'Cloud Computing Applications')
on conflict (code) do nothing;
