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
 select * into r from public.join_requests where id = p_request for update;
 if not found or r.status <> 'pending' then raise exception 'Request is not pending'; end if;
 select * into g from public.study_groups where id = r.group_id for update;
 if not found or auth.uid() is null or g.organizer_id <> auth.uid() then raise exception 'Not authorized'; end if;
 if p_approve then
  if (select count(*) from public.group_members where group_id = g.id) >= g.max_size then raise exception 'Group is full'; end if;
  insert into public.group_members(group_id,profile_id) values(g.id,r.requester_id) on conflict do nothing;
 end if;
 update public.join_requests set status = case when p_approve then 'approved' else 'rejected' end, decided_at = now() where id = r.id;
end $$;
revoke all on function public.decide_study_request(uuid,boolean) from public;
grant execute on function public.decide_study_request(uuid,boolean) to authenticated;
drop policy if exists "Members read sessions" on public.sessions;
drop policy if exists "Members create sessions" on public.sessions;
create policy "Members read sessions" on public.sessions for select to authenticated using (exists (select 1 from public.group_members gm where gm.group_id = sessions.group_id and gm.profile_id = auth.uid()));
create policy "Members create sessions" on public.sessions for insert to authenticated with check (created_by = auth.uid() and exists (select 1 from public.group_members gm where gm.group_id = sessions.group_id and gm.profile_id = auth.uid()));
drop policy if exists "Users manage own rsvp" on public.session_rsvps;
create policy "Members manage own RSVP" on public.session_rsvps for all to authenticated using (profile_id = auth.uid() and exists (select 1 from public.sessions s join public.group_members gm on gm.group_id=s.group_id where s.id=session_rsvps.session_id and gm.profile_id=auth.uid())) with check (profile_id = auth.uid() and exists (select 1 from public.sessions s join public.group_members gm on gm.group_id=s.group_id where s.id=session_rsvps.session_id and gm.profile_id=auth.uid()));
commit;
