create function public.admin_directory_status()
returns table(id uuid,first_name text,last_name text,email text,role text,created_at timestamptz,display_name text,status text,last_sign_in_at timestamptz,avatar_url text)
language plpgsql security definer set search_path='' as $$
begin
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 return query select p.id,p.first_name,p.last_name,p.email,p.role,p.created_at,
 coalesce(nullif(trim(concat_ws(' ',p.first_name,p.last_name)),''),nullif(u.raw_user_meta_data->>'full_name',''),nullif(u.raw_user_meta_data->>'name',''),p.email),
 case when u.banned_until>now() then 'desactive' when u.email_confirmed_at is null then 'a_confirmer' else 'confirme' end,u.last_sign_in_at,
 case when coalesce(u.raw_user_meta_data->>'avatar_url','') ~ '^https://' then u.raw_user_meta_data->>'avatar_url' else null end
 from public.profiles p join auth.users u on u.id=p.id;
end $$;
revoke all on function public.admin_directory_status() from public,anon;
grant execute on function public.admin_directory_status() to authenticated;

create function public.admin_step_results()
returns table(enquete_id uuid,etape_id uuid,titre text,ordre integer,participants bigint,validated bigint)
language plpgsql security definer set search_path='' as $$
begin
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 return query select e.enquete_id,e.id,e.titre,e.ordre,
 (select count(*) from public.visitor_progress v join public.profiles p on p.id=v.user_id where v.enquete_id=e.enquete_id and p.role='visiteur'),
 (select count(*) from public.visitor_progress v join public.profiles p on p.id=v.user_id where v.enquete_id=e.enquete_id and p.role='visiteur'
 and exists(select 1 from public.questions q where q.etape_id=e.id)
 and not exists(select 1 from public.questions q where q.etape_id=e.id and (v.snapshot->'verified'->>q.public_id::text) is distinct from 'true'))
 from public.etapes e where e.statut='publie';
end $$;
revoke all on function public.admin_step_results() from public,anon;
grant execute on function public.admin_step_results() to authenticated;
