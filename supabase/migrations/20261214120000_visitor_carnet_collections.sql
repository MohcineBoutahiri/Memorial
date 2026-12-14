create or replace function public.merge_visitor_progress(p_enquete_id uuid,p_snapshot jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare old jsonb; merged jsonb; k text; note_value jsonb; previous text; incoming text; field_name text;
begin
 if auth.uid() is null then raise exception 'Connexion requise' using errcode='42501'; end if;
 if jsonb_typeof(p_snapshot->'unlocked') is distinct from 'array'
    or jsonb_typeof(p_snapshot->'done') is distinct from 'array'
    or jsonb_typeof(p_snapshot->'answers') is distinct from 'object'
    or jsonb_typeof(p_snapshot->'notes') is distinct from 'object'
    or octet_length(p_snapshot::text)>150000 then raise exception 'Progression invalide'; end if;
 foreach field_name in array array['viewed','saved','clues'] loop
  if p_snapshot ? field_name and jsonb_typeof(p_snapshot->field_name) is distinct from 'array' then raise exception 'Progression invalide'; end if;
 end loop;
 insert into public.visitor_progress(user_id,enquete_id) values(auth.uid(),p_enquete_id) on conflict do nothing;
 select snapshot into old from public.visitor_progress where user_id=auth.uid() and enquete_id=p_enquete_id for update;
 merged=jsonb_build_object(
  'unlocked',(select coalesce(jsonb_agg(distinct items.value),'[]') from jsonb_array_elements(coalesce(old->'unlocked','[]')||p_snapshot->'unlocked') as items(value)),
  'done',(select coalesce(jsonb_agg(distinct items.value),'[]') from jsonb_array_elements(coalesce(old->'done','[]')||p_snapshot->'done') as items(value)),
  'answers',coalesce(old->'answers','{}')||p_snapshot->'answers',
  'notes',coalesce(old->'notes','{}'));
 foreach field_name in array array['viewed','saved','clues'] loop
  merged=jsonb_set(merged,array[field_name],(select coalesce(jsonb_agg(distinct items.value),'[]') from jsonb_array_elements(coalesce(old->field_name,'[]')||coalesce(p_snapshot->field_name,'[]')) as items(value)));
 end loop;
 for k,note_value in select * from jsonb_each(p_snapshot->'notes') loop
  incoming=note_value#>>'{}';previous=merged->'notes'->>k;
  if length(incoming)>10000 then raise exception 'Note trop longue'; end if;
  if previous is not null and length(previous)>0 and length(incoming)>0 and previous<>incoming and position(previous in incoming)=0 and position(incoming in previous)=0 then incoming=previous||E'\n\n— Autre version conservée —\n'||incoming; end if;
  if previous is null or length(incoming)>0 then merged=jsonb_set(merged,array['notes',k],to_jsonb(incoming)); end if;
 end loop;
 update public.visitor_progress set snapshot=merged,updated_at=now() where user_id=auth.uid() and enquete_id=p_enquete_id;
 return merged;
end $$;
revoke all on function public.merge_visitor_progress(uuid,jsonb) from public;
grant execute on function public.merge_visitor_progress(uuid,jsonb) to authenticated;
revoke execute on function public.merge_visitor_progress(uuid,jsonb) from anon;
