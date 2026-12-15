begin;
create table public.workout_notes (
 id uuid primary key default gen_random_uuid(), workout_anchor uuid not null references public.submissions(id) on delete cascade, submission_id uuid generated always as (null::uuid) stored, coach_id uuid not null default auth.uid() references public.profiles(id), request_id uuid not null, body text not null check (length(btrim(body)) between 1 and 2000 and length(body)<=2000), created_at timestamptz not null default now(), unique(coach_id,request_id)
);
create index workout_notes_anchor on public.workout_notes(workout_anchor);
alter table public.workout_notes enable row level security;
revoke all on public.workout_notes from anon,authenticated,public;
grant select on public.workout_notes to authenticated;
grant insert(workout_anchor,request_id,body) on public.workout_notes to authenticated;
create policy workout_notes_read on public.workout_notes for select to authenticated using (exists(select 1 from public.submissions s where s.id=workout_anchor and (s.trainee_id=auth.uid() or public.is_coach())));
create policy workout_notes_write on public.workout_notes for insert to authenticated with check (public.is_coach() and coach_id=auth.uid() and exists(select 1 from public.submissions s where s.id=workout_anchor));
commit;
