-- Lecture administrative minimale : aucune note, réponse choisie ou archive privée du carnet.
create function public.admin_progress_summary()
returns table(user_id uuid,enquete_id uuid,updated_at timestamptz,validated bigint,total bigint,correct_answers bigint)
language plpgsql security definer set search_path='' as $$
begin
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 return query select v.user_id,v.enquete_id,v.updated_at,
 (select count(*) from public.etapes e where e.enquete_id=v.enquete_id and e.statut='publie'
  and exists(select 1 from public.questions q where q.etape_id=e.id)
  and not exists(select 1 from public.questions q where q.etape_id=e.id and (v.snapshot->'verified'->>q.public_id::text) is distinct from 'true')),
 (select count(*) from public.etapes e where e.enquete_id=v.enquete_id and e.statut='publie'),
 (select count(*) from public.questions q join public.etapes e on e.id=q.etape_id where e.enquete_id=v.enquete_id and e.statut='publie' and v.snapshot->'verified'->>q.public_id::text='true')
 from public.visitor_progress v join public.profiles p on p.id=v.user_id where p.role='visiteur';
end $$;
revoke all on function public.admin_progress_summary() from public,anon;
grant execute on function public.admin_progress_summary() to authenticated;

create function public.admin_user_details(p_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 return (select jsonb_build_object('id',p.id,'first_name',p.first_name,'last_name',p.last_name,'email',p.email,'role',p.role,
 'created_at',p.created_at,'last_sign_in_at',u.last_sign_in_at,'provider',u.raw_app_meta_data->>'provider',
 'status',case when u.banned_until>now() then 'desactive' when u.email_confirmed_at is null then 'a_confirmer' else 'confirme' end,
 'avatar_url',case when coalesce(u.raw_user_meta_data->>'avatar_url','') ~ '^https://' then u.raw_user_meta_data->>'avatar_url' else null end)
 from public.profiles p join auth.users u on u.id=p.id where p.id=p_id);
end $$;
revoke all on function public.admin_user_details(uuid) from public,anon;
grant execute on function public.admin_user_details(uuid) to authenticated;

create function public.admin_update_profile(p_id uuid,p_first_name text,p_last_name text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 if length(p_first_name)>100 or length(p_last_name)>100 then raise exception 'Nom trop long';end if;
 update public.profiles set first_name=trim(p_first_name),last_name=trim(p_last_name) where id=p_id;
 if not found then raise exception 'Profil introuvable';end if;
 insert into public.activity(action,entity) values('Modification de profil',p_id::text);
end $$;
revoke all on function public.admin_update_profile(uuid,text,text) from public,anon;
grant execute on function public.admin_update_profile(uuid,text,text) to authenticated;

-- Verrou commun à tous les changements de rôle : deux rétrogradations concurrentes
-- ne peuvent pas retirer le dernier administrateur. Les comptes existants sont inchangés.
create or replace function public.admin_set_role(target_id uuid,new_role text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(714209312);
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 if new_role not in('admin','visiteur') then raise exception 'Rôle invalide';end if;
 if target_id=auth.uid() then raise exception 'Votre propre rôle ne peut pas être modifié ici';end if;
 if not exists(select 1 from auth.users where id=target_id and email_confirmed_at is not null and (banned_until is null or banned_until<=now())) then raise exception 'Compte non confirmé ou désactivé';end if;
 if new_role='visiteur' and exists(select 1 from public.profiles where id=target_id and role='admin')
 and (select count(*) from public.profiles where role='admin')<=1 then raise exception 'Le dernier administrateur doit être conservé';end if;
 update public.profiles set role=new_role where id=target_id;
 if not found then raise exception 'Profil introuvable';end if;
 insert into public.activity(action,entity) values('Modification de rôle',target_id::text);
end $$;
revoke all on function public.admin_set_role(uuid,text) from public,anon;
grant execute on function public.admin_set_role(uuid,text) to authenticated;
