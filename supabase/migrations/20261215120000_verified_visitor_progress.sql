-- La progression historique reste dans snapshot; verified est recalculé par la base.
-- Migration additive : les notes, archives et réponses anciennes sont conservées.
create or replace function public.merge_visitor_progress(p_enquete_id uuid,p_snapshot jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare old jsonb; merged jsonb; field_name text; k text; v jsonb; previous text; incoming text;
begin
 if auth.uid() is null then raise exception 'Connexion requise' using errcode='42501'; end if;
 if not exists(select 1 from public.enquetes where id=p_enquete_id and statut='publie') then raise exception 'Enquête indisponible'; end if;
 if jsonb_typeof(p_snapshot->'unlocked') is distinct from 'array' or jsonb_typeof(p_snapshot->'answers') is distinct from 'object'
    or jsonb_typeof(p_snapshot->'notes') is distinct from 'object' or octet_length(p_snapshot::text)>150000 then raise exception 'Progression invalide'; end if;
 foreach field_name in array array['viewed','saved','clues'] loop
  if p_snapshot ? field_name and jsonb_typeof(p_snapshot->field_name) is distinct from 'array' then raise exception 'Progression invalide'; end if;
 end loop;
 insert into public.visitor_progress(user_id,enquete_id) values(auth.uid(),p_enquete_id) on conflict do nothing;
 select snapshot into old from public.visitor_progress where user_id=auth.uid() and enquete_id=p_enquete_id for update;
 merged=jsonb_build_object('legacy_done',coalesce(old->'legacy_done',old->'done','[]'::jsonb),'unlocked',coalesce(old->'unlocked','[]'::jsonb)||p_snapshot->'unlocked',
  'answers',coalesce(old->'answers','{}'::jsonb)||p_snapshot->'answers',
  'notes',coalesce(old->'notes','{}'::jsonb));
 foreach field_name in array array['viewed','saved','clues'] loop
  merged=jsonb_set(merged,array[field_name],(select coalesce(jsonb_agg(distinct items.value),'[]'::jsonb)
   from jsonb_array_elements(coalesce(old->field_name,'[]'::jsonb)||coalesce(p_snapshot->field_name,'[]'::jsonb)) as items(value)));
 end loop;
 for k,v in select * from jsonb_each(p_snapshot->'notes') loop
  incoming=v#>>'{}';previous=merged->'notes'->>k;
  if length(incoming)>10000 then raise exception 'Note trop longue'; end if;
  if previous is not null and length(previous)>0 and length(incoming)>0 and previous<>incoming and position(previous in incoming)=0 and position(incoming in previous)=0 then incoming=previous||E'\n\n— Autre version conservée —\n'||incoming; end if;
  if previous is null or length(incoming)>0 then merged=jsonb_set(merged,array['notes',k],to_jsonb(incoming)); end if;
 end loop;
 -- Les réponses anciennes sont vérifiables contre les réponses actuellement publiées.
 -- Une étape marquée done sans réponse vérifiable ne devient pas une réussite.
 merged=jsonb_set(merged,'{verified}',(select coalesce(jsonb_object_agg(q.public_id::text,true),'{}'::jsonb)
  from public.questions q join public.etapes e on e.id=q.etape_id
  join public.reponses r on r.question_id=q.id and r.correcte
  where e.enquete_id=p_enquete_id and e.statut='publie'
  and (coalesce(old->'verified','{}'::jsonb)->>q.public_id::text)='true'
   or (e.enquete_id=p_enquete_id and e.statut='publie' and r.code=coalesce(old->'answers'->>q.public_id::text,'')
       and (coalesce(old->'done','[]'::jsonb) @> to_jsonb(e.ordre)))));
 merged=jsonb_set(merged,'{done}',(select coalesce(jsonb_agg(e.ordre),'[]'::jsonb) from public.etapes e
  where e.enquete_id=p_enquete_id and e.statut='publie'
  and exists(select 1 from public.questions q where q.etape_id=e.id)
  and not exists(select 1 from public.questions q where q.etape_id=e.id
    and (merged->'verified'->>q.public_id::text) is distinct from 'true')));
 update public.visitor_progress set snapshot=merged,updated_at=now() where user_id=auth.uid() and enquete_id=p_enquete_id;
 return merged;
end $$;
revoke all on function public.merge_visitor_progress(uuid,jsonb) from public,anon;
grant execute on function public.merge_visitor_progress(uuid,jsonb) to authenticated;

create function public.validate_visitor_answer(p_enquete_id uuid,p_question_id integer,p_code text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare step_order integer; is_correct boolean; old jsonb; verified jsonb; completed jsonb;
begin
 if auth.uid() is null then raise exception 'Connexion requise' using errcode='42501'; end if;
 select e.ordre,r.correcte into step_order,is_correct from public.questions q
 join public.etapes e on e.id=q.etape_id join public.enquetes n on n.id=e.enquete_id
 join public.reponses r on r.question_id=q.id and r.code=p_code
 where q.public_id=p_question_id and e.enquete_id=p_enquete_id and e.statut='publie' and n.statut='publie';
 if step_order is null then raise exception 'Question ou réponse indisponible'; end if;
 insert into public.visitor_progress(user_id,enquete_id) values(auth.uid(),p_enquete_id) on conflict do nothing;
 select snapshot into old from public.visitor_progress where user_id=auth.uid() and enquete_id=p_enquete_id for update;
 verified=coalesce(old->'verified','{}'::jsonb);
 if coalesce(is_correct,false) then verified=jsonb_set(verified,array[p_question_id::text],'true'::jsonb); end if;
 completed=(select coalesce(jsonb_agg(e.ordre),'[]'::jsonb) from public.etapes e where e.enquete_id=p_enquete_id and e.statut='publie'
  and exists(select 1 from public.questions q where q.etape_id=e.id)
  and not exists(select 1 from public.questions q where q.etape_id=e.id and (verified->>q.public_id::text) is distinct from 'true'));
 update public.visitor_progress set snapshot=coalesce(old,'{}'::jsonb)||jsonb_build_object('verified',verified,'done',completed,'answers',coalesce(old->'answers','{}'::jsonb)||jsonb_build_object(p_question_id::text,p_code)),updated_at=now()
 where user_id=auth.uid() and enquete_id=p_enquete_id;
 return jsonb_build_object('correct',is_correct,'verified',verified,'done',completed,'step_complete',completed @> to_jsonb(step_order));
end $$;
revoke all on function public.validate_visitor_answer(uuid,integer,text) from public,anon;
grant execute on function public.validate_visitor_answer(uuid,integer,text) to authenticated;
