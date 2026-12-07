begin;
alter table public.feedback drop constraint feedback_media_path_key,
  add constraint feedback_submission_media_key unique (submission_id, media_path);

drop function public.save_coach_feedback(uuid,uuid[],text,text,text);
create function public.save_coach_feedback(p_request uuid,p_ids uuid[],p_kind text,p_body text,p_path text)
returns uuid[] language plpgsql security invoker set search_path='' as $$
declare
  actor uuid := auth.uid();
  targets uuid[];
  saved uuid[];
  saved_targets uuid[];
  same_payload boolean;
  changed integer;
begin
  if actor is null or not coalesce(public.is_coach(),false) or p_request is null
    or coalesce(cardinality(p_ids),0) not between 1 and 100 then raise exception 'Invalid feedback request'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text || p_request::text,0));
  select array_agg(id order by id) into targets from public.submissions
    where id=any(p_ids) having count(distinct trainee_id)=1;
  if cardinality(targets) is distinct from cardinality(p_ids) then raise exception 'Invalid submissions'; end if;
  if p_path is not null and split_part(p_path,'/',2)<>p_ids[1]::text then raise exception 'Invalid upload path'; end if;

  if not exists (select 1 from public.feedback where coach_id=actor and request_id=p_request) then
    insert into public.feedback(submission_id,coach_id,request_id,kind,body,media_path,batch_id)
      select id,actor,p_request,p_kind,p_body,p_path,case when cardinality(targets)>1 then p_request end
      from unnest(targets) as id on conflict do nothing;
    get diagnostics changed=row_count;
  else
    changed := 0;
  end if;
  select array_agg(id order by submission_id),array_agg(submission_id order by submission_id),
    bool_and(kind is not distinct from p_kind and body is not distinct from p_body and media_path is not distinct from p_path)
    into saved,saved_targets,same_payload from public.feedback where coach_id=actor and request_id=p_request;
  if saved_targets is distinct from targets or same_payload is not true then raise exception 'Conflicting feedback request'; end if;
  if changed>0 then
    update public.submissions set reviewed_at=case when status='pending' then now() else reviewed_at end,status='reviewed' where id=any(targets);
    get diagnostics changed=row_count;
    if changed<>cardinality(targets) then raise exception 'Review not saved'; end if;
  end if;
  return saved;
end $$;
revoke all on function public.save_coach_feedback(uuid,uuid[],text,text,text) from public,anon;
grant execute on function public.save_coach_feedback(uuid,uuid[],text,text,text) to authenticated;
commit;
