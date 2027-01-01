-- Só no Supabase (o servidor local tem as mesmas regras no código).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('documentos', 'documentos', false, 8388608, '{image/jpeg,image/png,image/webp,application/pdf}'),
 ('publico', 'publico', true, 3145728, '{image/jpeg,image/png,image/webp}') on conflict (id) do nothing;
create policy "vrau envia na própria pasta" on storage.objects for insert to authenticated with check (bucket_id in ('documentos','publico') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "vrau vê o que é seu ou é da equipe" on storage.objects for select to authenticated using (bucket_id = 'documentos' and public.pode_ver_arquivo(name));
