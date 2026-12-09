-- Restrict request transitions and session access to the intended group.
begin;
drop policy if exists "Users cancel own requests" on public.join_requests;
drop policy if exists "Users request membership" on public.join_requests;
create policy "Requesters create pending requests" on public.join_requests for insert to authenticated
with check (requester_id = auth.uid() and status = 'pending');
create policy "Requesters cancel pending requests" on public.join_requests for update to authenticated
using (requester_id = auth.uid() and status = 'pending')
with check (requester_id = auth.uid() and status = 'cancelled');
-- Approval is atomic and capacity checked; no direct membership grants.
create or replace function public.decide_study_request(p_request uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.join_requests%rowtype; g public.study_groups%rowtype;
begin
 select * into r from public.join_requests where id = p_request;
 if not found then raise exception 'Request not found'; end if;
 select * into g from public.study_groups where id = r.group_id for update;
 if not found or auth.uid() is null or g.organizer_id <> auth.uid() then raise exception 'Not authorized'; end if;
 select * into r from public.join_requests where id = p_request for update;
 if not found or r.status <> 'pending' then raise exception 'Request is not pending'; end if;
 if p_approve then
  if (select count(*) from public.group_members where group_id = g.id) >= g.max_size then raise exception 'Group is full'; end if;
  insert into public.group_members(group_id,profile_id) values(g.id,r.requester_id) on conflict do nothing;
 end if;
 update public.join_requests set status = case when p_approve then 'approved' else 'rejected' end, decided_at = now() where id = r.id;
end $$;
revoke all on function public.decide_study_request(uuid,boolean) from public, anon, authenticated;
grant execute on function public.decide_study_request(uuid,boolean) to authenticated;
drop policy if exists "Members read sessions" on public.sessions;
drop policy if exists "Members create sessions" on public.sessions;
create policy "Members read sessions" on public.sessions for select to authenticated using (exists (select 1 from public.group_members gm where gm.group_id = sessions.group_id and gm.profile_id = auth.uid()));
create policy "Members create sessions" on public.sessions for insert to authenticated with check (created_by = auth.uid() and exists (select 1 from public.group_members gm where gm.group_id = sessions.group_id and gm.profile_id = auth.uid()));
drop policy if exists "Users manage own rsvp" on public.session_rsvps;
create policy "Members manage own RSVP" on public.session_rsvps for all to authenticated using (profile_id = auth.uid() and exists (select 1 from public.sessions s join public.group_members gm on gm.group_id=s.group_id where s.id=session_rsvps.session_id and gm.profile_id=auth.uid())) with check (profile_id = auth.uid() and exists (select 1 from public.sessions s join public.group_members gm on gm.group_id=s.group_id where s.id=session_rsvps.session_id and gm.profile_id=auth.uid()));

-- Request transitions are checked server-side and remain safe across browsers.
drop policy if exists "Requesters create pending requests" on public.join_requests;
drop policy if exists "Requesters cancel pending requests" on public.join_requests;
create or replace function public.set_study_request(p_group uuid, p_cancel boolean)
returns void language plpgsql security definer set search_path = '' as $body$
declare g public.study_groups%rowtype; u uuid := auth.uid();
begin
 if u is null then raise exception 'Not authenticated'; end if;
 select * into g from public.study_groups where id=p_group for update;
 if not found then raise exception 'Group not found'; end if;
 if p_cancel then
  update public.join_requests set status='cancelled', decided_at=now() where group_id=p_group and requester_id=u and status='pending';
  return;
 end if;
 if exists(select 1 from public.group_members where group_id=p_group and profile_id=u) then raise exception 'Already a member'; end if;
 if not exists(select 1 from public.course_enrollments where profile_id=u and course_id=g.course_id) then raise exception 'Enroll in this course first'; end if;
 if (select count(*) from public.group_members where group_id=p_group) >= g.max_size then raise exception 'Group is full'; end if;
 insert into public.join_requests(group_id,requester_id) values(p_group,u)
 on conflict(group_id,requester_id) do update set status='pending',decided_at=null,created_at=now()
 where public.join_requests.status in ('cancelled','rejected');
end $body$;
revoke all on function public.set_study_request(uuid,boolean) from public, anon, authenticated;
grant execute on function public.set_study_request(uuid,boolean) to authenticated;

-- Return only aggregate shared times, not other students' individual availability.
create or replace function public.study_shared_times(p_group uuid)
returns table(starts_at timestamptz) language sql stable security definer set search_path = '' as $body$
 with eligible as (
  select g.id from public.study_groups g where g.id=p_group and auth.uid() is not null
  and (exists(select 1 from public.course_enrollments e where e.profile_id=auth.uid() and e.course_id=g.course_id)
   or exists(select 1 from public.group_members m where m.group_id=g.id and m.profile_id=auth.uid()))
 ), people as (
  select m.profile_id from public.group_members m join eligible g on m.group_id=g.id
  union select auth.uid() from eligible
 ), slots as (
  select p.profile_id, s.t as t
  from people p join public.profiles pr on pr.id=p.profile_id
  join public.availability_slots a on a.profile_id=p.profile_id
  cross join lateral generate_series(
   (date_trunc('week', now() at time zone pr.timezone) + make_interval(days=>a.day_of_week,mins=>a.start_minute)) at time zone pr.timezone,
   (date_trunc('week', now() at time zone pr.timezone) + make_interval(days=>a.day_of_week,mins=>a.end_minute-30)) at time zone pr.timezone,
   interval '30 minutes'
  ) s(t)
 )
 select t from slots group by t having count(distinct profile_id)=(select count(*) from people) order by t;
$body$;
revoke all on function public.study_shared_times(uuid) from public, anon, authenticated;
grant execute on function public.study_shared_times(uuid) to authenticated;
-- Replace weekly availability in a single transaction.
create or replace function public.replace_study_availability(p_slots jsonb)
returns void language plpgsql security invoker set search_path = '' as $body$
declare u uuid := auth.uid();
begin
 if u is null then raise exception 'Not authenticated'; end if;
 perform 1 from public.profiles where id=u for update;
 if not found then raise exception 'Complete onboarding first'; end if;
 if jsonb_typeof(p_slots) is distinct from 'array' or jsonb_array_length(p_slots)>98 then raise exception 'Invalid availability'; end if;
 delete from public.availability_slots where profile_id=u;
 insert into public.availability_slots(profile_id,day_of_week,start_minute,end_minute)
 select distinct u, day, hour*60,(hour+1)*60 from jsonb_to_recordset(p_slots) as r(day int,hour int)
 where day between 0 and 6 and hour between 9 and 22;
 update public.profiles set onboarding_completed=true where id=u;
end $body$;
revoke all on function public.replace_study_availability(jsonb) from public, anon, authenticated;
grant execute on function public.replace_study_availability(jsonb) to authenticated;

-- Remove ambiguous correlated group_id references from existing policies.
drop policy if exists "Members read posts" on public.group_posts;
drop policy if exists "Members create posts" on public.group_posts;
create policy "Members read posts" on public.group_posts for select to authenticated using (exists(select 1 from public.group_members gm where gm.group_id=group_posts.group_id and gm.profile_id=auth.uid()));
create policy "Members create posts" on public.group_posts for insert to authenticated with check (author_id=auth.uid() and exists(select 1 from public.group_members gm where gm.group_id=group_posts.group_id and gm.profile_id=auth.uid()));
drop policy if exists "Users create groups" on public.study_groups;
create policy "Enrolled users create groups" on public.study_groups for insert to authenticated with check (organizer_id=auth.uid() and exists(select 1 from public.course_enrollments e where e.profile_id=auth.uid() and e.course_id=study_groups.course_id));
revoke execute on function public.add_group_organizer() from public, anon, authenticated;
commit;
