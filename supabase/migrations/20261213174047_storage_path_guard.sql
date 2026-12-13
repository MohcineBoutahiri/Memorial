-- Remplacer atomiquement la policy historique restrictive ; aucune donnée supprimée.
-- Les policies permissives limitent toujours écritures et lectures à leurs rôles.
drop policy memorial_medias_server_only on storage.objects;
create policy memorial_medias_path_guard on storage.objects as restrictive
 for all to anon,authenticated
 using(bucket_id <> 'memorial-medias' or name like 'memorial/%')
 with check(bucket_id <> 'memorial-medias' or name like 'memorial/%');
