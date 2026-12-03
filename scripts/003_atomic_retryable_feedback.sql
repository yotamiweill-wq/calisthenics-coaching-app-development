alter table public.feedback add column request_id uuid;
create unique index feedback_request_submission on public.feedback(coach_id,request_id,submission_id);
create function public.save_coach_feedback(p_request uuid,p_ids uuid[],p_kind text,p_body text,p_path text) returns void language plpgsql security invoker set search_path='' as $$
declare targets uuid[]; trainee uuid; existing uuid[]; changed integer;
begin
 if not coalesce(public.is_coach(),false) or p_request is null or coalesce(cardinality(p_ids),0) not between 1 and 100 then raise exception 'Invalid feedback request'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || p_request::text,0));
 select array_agg(id order by id), (array_agg(trainee_id))[1] into targets, trainee from public.submissions where id=any(p_ids) having count(distinct trainee_id)=1;
 if cardinality(targets) is distinct from cardinality(p_ids) then raise exception 'Invalid submissions'; end if;
 select array_agg(submission_id order by submission_id) into existing from public.feedback where coach_id=auth.uid() and request_id=p_request;
 if existing is not null then
  if existing<>targets or exists(select 1 from public.feedback where coach_id=auth.uid() and request_id=p_request and (kind is distinct from p_kind or body is distinct from p_body or media_path is distinct from p_path)) then raise exception 'Request already used'; end if;
  return;
 end if;
 if p_path is not null and (split_part(p_path,'/',1)<>trainee::text or split_part(p_path,'/',2)<>p_ids[1]::text or split_part(split_part(p_path,'/',3),'.',1)<>p_request::text or not exists(select 1 from storage.objects where bucket_id='feedback' and name=p_path and created_at>now()-interval '23 hours')) then raise exception 'Invalid or expired upload'; end if;
 insert into public.feedback(submission_id,coach_id,request_id,kind,body,media_path,batch_id) select id,auth.uid(),p_request,p_kind,p_body,p_path,case when cardinality(targets)>1 then p_request end from unnest(targets) as id;
 update public.submissions set reviewed_at=case when status='pending' then now() else reviewed_at end,status='reviewed' where id=any(targets);
 get diagnostics changed=row_count;
 if changed<>cardinality(targets) then raise exception 'Review not saved'; end if;
end $$;
revoke all on function public.save_coach_feedback(uuid,uuid[],text,text,text) from public,anon;
grant execute on function public.save_coach_feedback(uuid,uuid[],text,text,text) to authenticated;
create function public.expired_feedback_uploads() returns table(path text) language sql security invoker set search_path='' as $$ select o.name from storage.objects o where o.bucket_id='feedback' and o.created_at<now()-interval '1 day' and not exists(select 1 from public.feedback f where f.media_path=o.name) order by o.created_at limit 100 $$;
revoke all on function public.expired_feedback_uploads() from public,anon,authenticated;
grant execute on function public.expired_feedback_uploads() to service_role;
