create function public.validate_feedback_write() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare uploaded_at timestamptz;
begin
  if auth.uid() is null or auth.uid() is distinct from new.coach_id or not coalesce(public.is_coach(), false) then
    raise exception 'Invalid feedback author';
  end if;
  if new.kind is null or new.kind not in ('text','voice','image','video') or length(new.body) > 2000 then
    raise exception 'Invalid feedback content';
  end if;
  if new.kind = 'text' then
    if new.media_path is not null or nullif(btrim(new.body), '') is null then raise exception 'Invalid text feedback'; end if;
    return new;
  end if;
  select o.created_at into uploaded_at
  from storage.objects o
  join public.submissions target on target.id = new.submission_id
  join public.submissions anchor on anchor.trainee_id = target.trainee_id and anchor.id::text = split_part(o.name, '/', 2)
  join (values ('image','image/jpeg','jpg'),('image','image/png','png'),('voice','audio/webm','webm'),('voice','audio/mp4','m4a'),('voice','audio/ogg','ogg'),('video','video/webm','webm'),('video','video/mp4','mp4')) as allowed(kind,mime,ext)
    on allowed.kind = new.kind and allowed.mime = o.metadata->>'mimetype'
  where o.bucket_id = 'feedback' and o.name = new.media_path and o.owner_id = auth.uid()::text
    and not o.is_delete_marker and o.archived_at is null
    and o.name = target.trainee_id::text || '/' || anchor.id::text || '/' || new.request_id::text || '.' || allowed.ext
    and (o.metadata->>'size')::numeric between 1 and 52428800;
  if uploaded_at is null then raise exception 'Invalid feedback upload'; end if;
  if uploaded_at <= clock_timestamp() - interval '23 hours' then
    raise exception using errcode = 'PF001', message = 'Feedback upload expired';
  end if;
  return new;
end $$;
revoke all on function public.validate_feedback_write() from public, anon, authenticated;
create trigger validate_feedback_write before insert or update of coach_id, submission_id, request_id, kind, body, media_path on public.feedback for each row execute function public.validate_feedback_write();

create or replace function public.save_coach_feedback(p_request uuid,p_ids uuid[],p_kind text,p_body text,p_path text) returns void language plpgsql security invoker set search_path='' as $$
declare targets uuid[]; existing uuid[]; changed integer;
begin
 if not coalesce(public.is_coach(),false) or p_request is null or coalesce(cardinality(p_ids),0) not between 1 and 100 then raise exception 'Invalid feedback request'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || p_request::text,0));
 select array_agg(id order by id) into targets from public.submissions where id=any(p_ids) having count(distinct trainee_id)=1;
 if cardinality(targets) is distinct from cardinality(p_ids) then raise exception 'Invalid submissions'; end if;
 select array_agg(submission_id order by submission_id) into existing from public.feedback where coach_id=auth.uid() and request_id=p_request;
 if existing is not null then
  if existing<>targets or exists(select 1 from public.feedback where coach_id=auth.uid() and request_id=p_request and (kind is distinct from p_kind or body is distinct from p_body or media_path is distinct from p_path)) then raise exception 'Request already used'; end if;
  return;
 end if;
 if p_path is not null and split_part(p_path,'/',2)<>p_ids[1]::text then raise exception 'Invalid upload path'; end if;
 insert into public.feedback(submission_id,coach_id,request_id,kind,body,media_path,batch_id) select id,auth.uid(),p_request,p_kind,p_body,p_path,case when cardinality(targets)>1 then p_request end from unnest(targets) as id;
 update public.submissions set reviewed_at=case when status='pending' then now() else reviewed_at end,status='reviewed' where id=any(targets);
 get diagnostics changed=row_count;
 if changed<>cardinality(targets) then raise exception 'Review not saved'; end if;
end $$;

create function public.set_coach_reviewed(p_ids uuid[], p_reviewed boolean) returns void language plpgsql security invoker set search_path='' as $$
declare changed integer;
begin
  if not coalesce(public.is_coach(),false) or p_reviewed is null or coalesce(cardinality(p_ids),0)=0 or array_position(p_ids,null::uuid) is not null then raise exception 'Invalid review request'; end if;
  update public.submissions set status=case when p_reviewed then 'reviewed' else 'pending' end,
    reviewed_at=case when p_reviewed then now() end where id=any(p_ids);
  get diagnostics changed=row_count;
  if changed<>(select count(distinct id) from unnest(p_ids) as id) then raise exception 'Review not saved'; end if;
end $$;
revoke all on function public.set_coach_reviewed(uuid[],boolean) from public,anon;
grant execute on function public.set_coach_reviewed(uuid[],boolean) to authenticated;
