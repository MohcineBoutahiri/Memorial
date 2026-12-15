-- Extension compatible des états ; aucune ligne existante n’est modifiée.
alter table public.enquetes drop constraint enquetes_statut_check;
alter table public.enquetes add constraint enquetes_statut_check check(statut in('brouillon','publie','archive'));
alter table public.etapes drop constraint etapes_statut_check;
alter table public.etapes add constraint etapes_statut_check check(statut in('brouillon','publie','archive'));
alter table public.archives drop constraint archives_statut_check;
alter table public.archives add constraint archives_statut_check check(statut in('brouillon','publie','archive'));
create or replace function public.admin_save_step(p_id uuid,p_values jsonb,p_question jsonb,p_options jsonb) returns uuid language plpgsql security invoker set search_path='' as $$
declare step_id uuid;question_id_value uuid;option_value jsonb;
begin
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 if length(trim(coalesce(p_values->>'titre','')))=0 or length(trim(coalesce(p_question->>'libelle','')))=0 or length(trim(coalesce(p_question->>'explication','')))=0 or jsonb_typeof(p_options) is distinct from 'array' or jsonb_array_length(p_options)<2 or not exists(select 1 from jsonb_array_elements(p_options)r where (r->>'correcte')::boolean) then raise exception 'Renseignez le titre, la question, son explication et au moins deux réponses dont une correcte.';end if;
 if p_id is null then
 insert into public.etapes(enquete_id,ordre,titre,contenu,qr_code,consigne,lieu_id,statut) values((p_values->>'enquete_id')::uuid,(p_values->>'ordre')::integer,p_values->>'titre',coalesce(p_values->>'contenu',p_values->>'consigne',''),gen_random_uuid()::text,coalesce(p_values->>'consigne',''),nullif(p_values->>'lieu_id','')::uuid,coalesce(p_values->>'statut','brouillon')) returning id into step_id;
 else
 step_id=p_id;
 update public.etapes set enquete_id=(p_values->>'enquete_id')::uuid,ordre=(p_values->>'ordre')::integer,titre=p_values->>'titre',consigne=coalesce(p_values->>'consigne',''),contenu=coalesce(p_values->>'contenu',contenu),lieu_id=nullif(p_values->>'lieu_id','')::uuid,statut=coalesce(p_values->>'statut','brouillon') where id=p_id;
 if not found then raise exception 'Étape introuvable';end if;
 end if;
 insert into public.questions(etape_id,libelle,explication) values(step_id,p_question->>'libelle',p_question->>'explication') on conflict(etape_id) do update set libelle=excluded.libelle,explication=excluded.explication returning id into question_id_value;
 for option_value in select * from jsonb_array_elements(p_options) loop
 if length(trim(coalesce(option_value->>'texte','')))=0 then raise exception 'Une réponse est vide';end if;
 insert into public.reponses(question_id,code,texte,correcte) values(question_id_value,option_value->>'id',option_value->>'texte',coalesce((option_value->>'correcte')::boolean,false)) on conflict(question_id,code) do update set texte=excluded.texte,correcte=excluded.correcte;
 end loop;
 delete from public.reponses where question_id=question_id_value and code not in(select r->>'id' from jsonb_array_elements(p_options)r);
 insert into public.qr_codes(etape_id,code) select id,public_id::text from public.etapes where id=step_id on conflict(etape_id) do nothing;
 if p_values ? 'indices' then
 if jsonb_typeof(p_values->'indices') is distinct from 'array' then raise exception 'Indices invalides';end if;
 update public.etapes set indices=p_values->'indices' where id=step_id;
 end if;
 insert into public.activity(action,entity) values('Enregistrement étape',step_id::text);
 return step_id;
end $$;
revoke all on function public.admin_save_step(uuid,jsonb,jsonb,jsonb) from public;
grant execute on function public.admin_save_step(uuid,jsonb,jsonb,jsonb) to authenticated;

revoke execute on function public.admin_save_step(uuid,jsonb,jsonb,jsonb) from anon;
create function public.admin_delete_empty_draft(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 perform 1 from public.enquetes where id=p_id and statut='brouillon' for update;
 if not found then raise exception 'Seul un brouillon peut être supprimé';end if;
 if exists(select 1 from public.etapes where enquete_id=p_id) or exists(select 1 from public.visitor_progress where enquete_id=p_id) then raise exception 'Ce brouillon possède des données associées';end if;
 delete from public.enquetes where id=p_id;
 insert into public.activity(action,entity) values('Suppression brouillon vide',p_id::text);
end $$;
revoke all on function public.admin_delete_empty_draft(uuid) from public,anon;
grant execute on function public.admin_delete_empty_draft(uuid) to authenticated;
