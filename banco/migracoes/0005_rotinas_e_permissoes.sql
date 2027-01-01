-- Vrau · rotina que roda a cada minuto e permissões.
create function tarefas_periodicas() returns jsonb language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare k config := cfg(); x record; t turnos; n_falta int := 0; n_auto int := 0; n_exp int := 0; n_lemb int := 0; begin
  if not pg_try_advisory_xact_lock(774411) then return '{"ocupado":true}'; end if;
  -- pedidos e convites sem resposta expiram no início do turno
  for x in update turnos set situacao = 'expirado', atualizado_em = now() where situacao in ('pedido','convite') and inicio <= now() returning id, trabalhador_id, inicio loop n_exp := n_exp + 1; perform notificar(x.trabalhador_id, 'turno', 'Pedido expirado', 'O turno de ' || dia_hora(x.inicio) || ' começou sem resposta.', 'turno', x.id::text); end loop;
  -- confirmado e sem aviso de chegada: falta. Com chegada e sem início até o fim: vai para análise, valor travado.
  for x in select id, empresa_id from turnos where situacao = 'confirmado' and ((chegada_em is null and inicio + make_interval(mins => k.minutos_falta) < now()) or (chegada_em is not null and fim < now())) order by empresa_id, id loop
    perform 1 from empresas where id = x.empresa_id for update; select * into t from turnos where id = x.id for update; continue when t.situacao <> 'confirmado';
    if t.chegada_em is null then update turnos set situacao = 'falta', atualizado_em = now() where id = t.id; perform liberar_reserva(t, 'Reserva devolvida: falta'); n_falta := n_falta + 1;
      perform notificar(t.trabalhador_id, 'turno', 'Falta registrada', 'Não houve aviso de chegada no turno de ' || dia_hora(t.inicio) || '. Se você compareceu, relate o problema em até 7 dias.', 'turno', t.id::text);
      perform notificar_empresa(t.empresa_id, null, 'turno', 'Profissional não chegou', 'O turno de ' || dia_hora(t.inicio) || ' ficou como falta e a diária voltou ao seu saldo.', 'turnos', t.id::text);
    else update turnos set situacao = 'em_analise', atualizado_em = now() where id = t.id; insert into ocorrencias (turno_id, aberta_por, caso, relato_t) values (t.id, 'T', 'fechado', 'Registro automático: o profissional avisou a chegada, mas o turno não foi iniciado pela empresa.') on conflict do nothing;
      perform notificar(t.trabalhador_id, 'ocorrencia', 'Turno em análise', 'Você chegou, mas a empresa não iniciou o turno. A equipe Vrau vai analisar.', 'ocorrencia', t.id::text);
      perform notificar_empresa(t.empresa_id, null, 'ocorrencia', 'Turno em análise', 'O profissional avisou a chegada e o turno não foi iniciado. Conte o seu lado.', 'ocorrencia', t.id::text); end if;
  end loop;
  -- empresa não confirmou no prazo: conclui e paga
  for x in select id from turnos where situacao = 'em_turno' and fim + make_interval(hours => k.horas_confirmar) < now() order by empresa_id, id loop
    begin perform concluir(x.id, true); n_auto := n_auto + 1; exception when others then raise warning 'turno % não concluído: %', x.id, sqlerrm; end; end loop; -- um caso com erro não para os demais
  -- lembretes: um na véspera (até 24 h antes) para quem deixou ligado
  for x in update turnos s set lembrete_em = now() from trabalhadores w where w.id = s.trabalhador_id and s.situacao = 'confirmado' and s.lembrete_em is null and s.inicio between now() + interval '1 hour' and now() + interval '24 hours' and s.atualizado_em < now() - interval '1 hour' and (w.notif->>'lembretes')::boolean returning s.id, s.trabalhador_id, s.inicio loop n_lemb := n_lemb + 1; perform notificar(x.trabalhador_id, 'lembrete', 'Seu turno está chegando', 'Começa em ' || dia_hora(x.inicio) || '. Confira o endereço.', 'turno', x.id::text); end loop;
  delete from notificacoes where criado_em < now() - interval '90 days'; delete from agenda where dia < local(now())::date - 7; delete from interno.retencao where apagar_em < current_date;
  return jsonb_build_object('faltas', n_falta, 'concluidos', n_auto, 'expirados', n_exp, 'lembretes', n_lemb); end $$;

-- Fila de avisos para o celular: entrega cada um uma vez só.
create function push_pendentes(p_max int default 100) returns jsonb language sql security definer set search_path = public, interno, pg_temp as $$
  with x as (update notificacoes set push_em = now() where id in (select id from notificacoes where push_em is null and criado_em > now() - interval '1 day' order by id limit p_max for update skip locked) returning *)
  select coalesce(jsonb_agg(jsonb_build_object('to', p.token, 'title', x.titulo, 'body', x.texto, 'data', jsonb_build_object('destino', x.destino, 'id', x.destino_id))), '[]') from x join push_tokens p on p.usuario_id = x.usuario_id $$;
create function push_token_invalido(p_token text) returns void language sql security definer set search_path = public, interno, pg_temp as $$ delete from push_tokens where token = p_token $$;
create function arquivos_vencidos() returns jsonb language sql stable security definer set search_path = public, interno, pg_temp as $$ select coalesce(jsonb_agg(path), '[]') from (select path from interno.arquivos_a_apagar where apagar_em < now() limit 100) x $$;
create function arquivos_apagados(p_paths text[]) returns void language sql security definer set search_path = public, interno, pg_temp as $$ delete from interno.arquivos_a_apagar where path = any (p_paths) $$;

-- Permissões: por padrão ninguém executa nada; o login libera as funções do app e do site; as de sistema, só service_role.
do $$ declare f record; sistema text[] := '{tarefas_periodicas,push_pendentes,push_token_invalido,arquivos_vencidos,arquivos_apagados,confirmar_deposito}'; begin
  for f in select p.oid::regprocedure::text sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prosecdef and p.proname ~ '^(publico_|minha|meus_|trab_|emp_|adm_|enviar_|banner_evento|avaliar|ocorrencia|chamado_|notificacoes_|push_|mensage|excluir_|pode_ver|tarefas_|arquivos_|confirmar_)' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname = any (sistema) then execute format('grant execute on function %s to service_role', f.sig); else execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
  grant execute on function public.publico_config() to anon;
end $$;
