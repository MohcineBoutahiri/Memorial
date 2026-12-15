-- Réutilise le journal administratif protégé. Aucune adresse e-mail n'y est enregistrée.
create function public.admin_reserve_invite(p_email text,p_probe boolean default false)
returns boolean language plpgsql security invoker set search_path='' as $$
declare target_key text;
begin
 perform pg_catalog.pg_advisory_xact_lock(714209313);
 if not memorial_private.is_admin() then raise exception 'Accès interdit' using errcode='42501';end if;
 if p_email is null or length(p_email)>254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Adresse invalide';end if;
 target_key='invitation:'||pg_catalog.md5(lower(trim(p_email)));
 if (select count(*) from public.activity where actor=auth.uid() and action='Réservation invitation' and created_at>now()-interval '1 hour')>=5
 or exists(select 1 from public.activity where action='Réservation invitation' and entity=target_key and created_at>now()-interval '10 minutes') then return false;end if;
 if not p_probe then insert into public.activity(actor,action,entity) values(auth.uid(),'Réservation invitation',target_key);end if;
 return true;
end $$;
revoke all on function public.admin_reserve_invite(text,boolean) from public,anon;
grant execute on function public.admin_reserve_invite(text,boolean) to authenticated;
create index if not exists activity_invite_quota_idx on public.activity(actor,created_at) where action='Réservation invitation';
