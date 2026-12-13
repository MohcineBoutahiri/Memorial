create table public.site_settings(id integer primary key check(id=1), public_url text not null default '' check(public_url='' or public_url ~ '^https://[^/]+/?$'));
insert into public.site_settings(id) values(1);
alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon,authenticated;
grant select on public.site_settings to anon,authenticated;
grant update(public_url) on public.site_settings to authenticated;
create policy settings_public on public.site_settings for select to anon,authenticated using(true);
create policy settings_admin on public.site_settings for update to authenticated using((select memorial_private.is_admin())) with check((select memorial_private.is_admin()));
create function public.admin_reorder_step(p_id uuid,p_direction integer) returns void language plpgsql security invoker set search_path='' as $$
declare current_row public.etapes;other_row public.etapes;temp_order integer;
begin
 if not memorial_private.is_admin() or p_direction not in(-1,1) then raise exception 'Accès interdit' using errcode='42501';end if;
 select * into current_row from public.etapes where id=p_id;
 perform 1 from public.enquetes where id=current_row.enquete_id for update;
 select * into other_row from public.etapes where enquete_id=current_row.enquete_id and ordre=current_row.ordre+p_direction;
 if other_row.id is null then return;end if;
 select max(ordre)+10000 into temp_order from public.etapes where enquete_id=current_row.enquete_id;
 update public.etapes set ordre=temp_order where id=p_id;
 update public.etapes set ordre=current_row.ordre where id=other_row.id;
 update public.etapes set ordre=other_row.ordre where id=p_id;
end $$;
revoke all on function public.admin_reorder_step(uuid,integer) from public;
grant execute on function public.admin_reorder_step(uuid,integer) to authenticated;
create function public.admin_save_step(p_id uuid,p_values jsonb,p_question jsonb,p_options jsonb) returns uuid language plpgsql security invoker set search_path='' as $$
declare step_id uuid;question_id_value uuid;option_value jsonb;
begin
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 if length(trim(coalesce(p_values->>'titre','')))=0 or length(trim(coalesce(p_question->>'libelle','')))=0 or length(trim(coalesce(p_question->>'explication','')))=0 or jsonb_typeof(p_options) is distinct from 'array' or jsonb_array_length(p_options)<2 or not exists(select 1 from jsonb_array_elements(p_options)r where (r->>'correcte')::boolean) then raise exception 'Renseignez le titre, la question, son explication et au moins deux réponses dont une correcte.';end if;
 if p_id is null then
 insert into public.etapes(enquete_id,ordre,titre,contenu,qr_code,consigne,lieu_id,statut) values((p_values->>'enquete_id')::uuid,(p_values->>'ordre')::integer,p_values->>'titre',coalesce(p_values->>'consigne',''),gen_random_uuid()::text,coalesce(p_values->>'consigne',''),nullif(p_values->>'lieu_id','')::uuid,coalesce(p_values->>'statut','brouillon')) returning id into step_id;
 else
 step_id=p_id;
 update public.etapes set enquete_id=(p_values->>'enquete_id')::uuid,ordre=(p_values->>'ordre')::integer,titre=p_values->>'titre',consigne=coalesce(p_values->>'consigne',''),contenu=coalesce(p_values->>'consigne',''),lieu_id=nullif(p_values->>'lieu_id','')::uuid,statut=coalesce(p_values->>'statut','brouillon') where id=p_id;
 if not found then raise exception 'Étape introuvable';end if;
 end if;
 insert into public.questions(etape_id,libelle,explication) values(step_id,p_question->>'libelle',p_question->>'explication') on conflict(etape_id) do update set libelle=excluded.libelle,explication=excluded.explication returning id into question_id_value;
 for option_value in select * from jsonb_array_elements(p_options) loop
 if length(trim(coalesce(option_value->>'texte','')))=0 then raise exception 'Une réponse est vide';end if;
 insert into public.reponses(question_id,code,texte,correcte) values(question_id_value,option_value->>'id',option_value->>'texte',coalesce((option_value->>'correcte')::boolean,false)) on conflict(question_id,code) do update set texte=excluded.texte,correcte=excluded.correcte;
 end loop;
 delete from public.reponses where question_id=question_id_value and code not in(select r->>'id' from jsonb_array_elements(p_options)r);
 insert into public.qr_codes(etape_id,code) select id,public_id::text from public.etapes where id=step_id on conflict(etape_id) do nothing;
 insert into public.activity(action,entity) values('Enregistrement étape',step_id::text);
 return step_id;
end $$;
revoke all on function public.admin_save_step(uuid,jsonb,jsonb,jsonb) from public;
grant execute on function public.admin_save_step(uuid,jsonb,jsonb,jsonb) to authenticated;
