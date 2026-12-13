-- Lecture administrative uniquement. Aucun rôle, compte ou paramètre Auth n’est modifié.
create function public.admin_profile_directory()
returns table(id uuid,first_name text,last_name text,email text,role text,created_at timestamptz,display_name text)
language plpgsql security definer set search_path='' as $$
begin
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 return query select p.id,p.first_name,p.last_name,p.email,p.role,p.created_at,
 coalesce(nullif(trim(concat_ws(' ',p.first_name,p.last_name)),''),nullif(u.raw_user_meta_data->>'full_name',''),nullif(u.raw_user_meta_data->>'name',''),p.email)
 from public.profiles p join auth.users u on u.id=p.id;
end $$;
revoke all on function public.admin_profile_directory() from public,anon;
grant execute on function public.admin_profile_directory() to authenticated;
