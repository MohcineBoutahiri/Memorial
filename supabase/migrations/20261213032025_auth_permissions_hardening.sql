-- Les droits explicites par défaut doivent être révoqués en plus de PUBLIC.
revoke execute on function public.admin_set_role(uuid,text) from anon;
revoke execute on function public.admin_reorder_step(uuid,integer) from anon;
revoke execute on function public.admin_save_step(uuid,jsonb,jsonb,jsonb) from anon;
revoke execute on function public.merge_visitor_progress(uuid,jsonb) from anon;
