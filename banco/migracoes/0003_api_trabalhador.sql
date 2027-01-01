-- Vrau · API do aplicativo e funções comuns. Todas recebem a identidade do login, nunca por parâmetro.
create function publico_config() returns jsonb language sql stable security definer set search_path = public, interno, pg_temp as $$
  select jsonb_build_object('taxa_pct', c.taxa_pct, 'taxa_pro_pct', c.taxa_pro_pct, 'adicional_pro', c.adicional_pro, 'pro_min_turnos', c.pro_min_turnos, 'pro_min_nota', c.pro_min_nota, 'pro_dias_sem_falta', c.pro_dias_sem_falta, 'valor_hora_min', c.valor_hora_min, 'limite_turnos_mes', c.limite_turnos_mes, 'horas_cancel_tardio', c.horas_cancel_tardio, 'minutos_falta', c.minutos_falta, 'duracao_max_min', c.duracao_max_min,
    'raio_checkin_m', c.raio_checkin_m, 'horas_confirmar', c.horas_confirmar, 'banner_pequeno_dia', c.banner_pequeno_dia, 'banner_grande_dia', c.banner_grande_dia, 'pagamentos_modo', c.pagamentos_modo, 'ambiente', c.ambiente,
    'categorias', (select jsonb_agg(to_jsonb(k) order by k.ordem) from categorias k where k.ativa),
    'casos', (select jsonb_agg(to_jsonb(o) order by o.lado, o.ordem) from casos_ocorrencia o)) from config c where id = 1 $$;

create function minha_sessao() returns jsonb language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); e text := meu_email(); begin
  update membros set usuario_id = u where email = e and usuario_id is null; -- convite aceito ao entrar com o e-mail convidado
  return jsonb_build_object('usuario_id', u, 'email', e, 'admin', eh_admin(),
    'trabalhador', (select to_jsonb(t) - 'excluido_em' || jsonb_build_object('nota', n.nota, 'avaliacoes', n.qtd, 'turnos', (select count(*) from turnos x where x.trabalhador_id = t.id and x.situacao in ('concluido','resolvido')),
        'documentos', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'tipo', d.tipo, 'situacao', d.situacao, 'motivo', d.motivo, 'enviado_em', d.enviado_em)), '[]') from documentos d where d.trabalhador_id = t.id))
      from trabalhadores t left join lateral nota_trab(t.id) n on true where t.id = u and t.excluido_em is null),
    'empresas', (select coalesce(jsonb_agg(jsonb_build_object('id', m.empresa_id, 'nome', x.nome_fantasia, 'papel', m.papel, 'loja_id', m.loja_id, 'situacao', x.situacao, 'motivo', x.motivo, 'logo_path', x.logo_path) order by m.criado_em), '[]')
      from membros m join empresas x on x.id = m.empresa_id where m.usuario_id = u and x.excluido_em is null),
    'nao_lidas', (select count(*) from notificacoes where usuario_id = u and lida_em is null)); end $$;

create function trab_salvar_cadastro(p jsonb) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); v_nome text := texto(p->>'nome', 80); v_cpf text := regexp_replace(coalesce(p->>'cpf', ''), '\D', '', 'g'); v_fone text := regexp_replace(coalesce(p->>'telefone', ''), '\D', '', 'g'); v_nasc date; s text; begin
  if v_nome !~ '\S+\s+\S+' then perform erro('Informe seu nome completo.'); end if;
  if not cpf_ok(v_cpf) then perform erro('CPF inválido. Confira os números.'); end if;
  if v_fone !~ '^\d{10,11}$' then perform erro('Informe o celular com DDD.'); end if;
  begin v_nasc := (p->>'nascimento')::date; exception when others then perform erro('Data de nascimento inválida.'); end;
  if v_nasc is null or v_nasc < '1920-01-01' then perform erro('Data de nascimento inválida.'); end if;
  if age(local(now())::date, v_nasc) < interval '18 years' then perform erro('O Vrau é só para maiores de 18 anos.'); end if;
  if exists (select 1 from trabalhadores where cpf = v_cpf and id <> u) then perform erro('Este CPF já tem cadastro. Fale com a Ajuda.'); end if;
  if exists (select 1 from interno.retencao where dados->>'cpf' = v_cpf and (dados->>'bloqueado')::boolean) then perform erro('Este CPF está bloqueado. Fale com a Ajuda.'); end if;
  select situacao into s from trabalhadores where id = u;
  if s in ('aprovado','em_analise','bloqueado') then perform erro('Para corrigir nome, CPF ou nascimento, fale com a Ajuda.'); end if;
  insert into trabalhadores (id, nome, cpf, nascimento, telefone) values (u, v_nome, v_cpf, v_nasc, v_fone)
  on conflict (id) do update set nome = excluded.nome, cpf = excluded.cpf, nascimento = excluded.nascimento, telefone = excluded.telefone;
end $$;

create function trab_salvar_perfil(p jsonb) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t trabalhadores := trab(); begin
  if p ? 'telefone' and regexp_replace(p->>'telefone', '\D', '', 'g') !~ '^\d{10,11}$' then perform erro('Informe o celular com DDD.'); end if;
  if p ? 'raio_km' and (p->>'raio_km')::int not between 1 and 50 then perform erro('O raio vai de 1 a 50 km.'); end if;
  if p ? 'foto_path' and (p->>'foto_path') not like t.id || '/%' then perform erro('Foto inválida.'); end if;
  if p ? 'base_lat' and ((p->>'base_lat')::float8 not between -34 and 6 or (p->>'base_lng')::float8 not between -74 and -28) then perform erro('Endereço fora do Brasil.'); end if;
  update trabalhadores set
    resumo = case when p ? 'resumo' then texto(p->>'resumo', 600) else resumo end, cursos = case when p ? 'cursos' then texto(p->>'cursos', 600) else cursos end,
    experiencias = case when p ? 'experiencias' then texto(p->>'experiencias', 1200) else experiencias end, chave_pix = case when p ? 'chave_pix' then texto(p->>'chave_pix', 100) else chave_pix end,
    telefone = case when p ? 'telefone' then regexp_replace(p->>'telefone', '\D', '', 'g') else telefone end, foto_path = case when p ? 'foto_path' then p->>'foto_path' else foto_path end,
    base_endereco = case when p ? 'base_endereco' then texto(p->>'base_endereco', 160) else base_endereco end,
    base_lat = case when p ? 'base_lat' then (p->>'base_lat')::float8 else base_lat end, base_lng = case when p ? 'base_lat' then (p->>'base_lng')::float8 else base_lng end,
    raio_km = case when p ? 'raio_km' then (p->>'raio_km')::int else raio_km end, so_meus_horarios = case when p ? 'so_meus_horarios' then (p->>'so_meus_horarios')::boolean else so_meus_horarios end,
    contato_nome = case when p ? 'contato_nome' then texto(p->>'contato_nome', 60) else contato_nome end, contato_fone = case when p ? 'contato_fone' then texto(p->>'contato_fone', 20) else contato_fone end,
    notif = case when jsonb_typeof(p->'notif') = 'object' then notif || jsonb_strip_nulls(jsonb_build_object('vagas', p#>'{notif,vagas}', 'favoritas', p#>'{notif,favoritas}', 'lembretes', p#>'{notif,lembretes}', 'ofertas', p#>'{notif,ofertas}')) else notif end
  where id = t.id; end $$;

-- Serve ao app (p_empresa nulo) e ao site (documentos da empresa).
create function enviar_documento(p_tipo text, p_path text, p_empresa uuid default null) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); antigo text; begin
  if p_path not like u || '/%' or p_path like '%..%' then perform erro('Arquivo inválido.'); end if;
  if p_empresa is null then perform trab();
    if p_tipo not in ('identidade','selfie','cnh','curso_motofrete') then perform erro('Tipo de documento inválido.'); end if;
    select path into antigo from documentos where trabalhador_id = u and tipo = p_tipo;
    insert into documentos (trabalhador_id, tipo, path) values (u, p_tipo, p_path) on conflict (trabalhador_id, tipo) where trabalhador_id is not null do update set path = excluded.path, situacao = 'em_analise', motivo = '', enviado_em = now();
  else perform membro(p_empresa, '{dono}');
    if p_tipo not in ('documento_responsavel','cartao_cnpj') then perform erro('Tipo de documento inválido.'); end if;
    select path into antigo from documentos where empresa_id = p_empresa and tipo = p_tipo;
    insert into documentos (empresa_id, tipo, path) values (p_empresa, p_tipo, p_path) on conflict (empresa_id, tipo) where empresa_id is not null do update set path = excluded.path, situacao = 'em_analise', motivo = '', enviado_em = now();
    -- empresa recusada que corrige um documento volta para a fila, se o CNPJ não foi cadastrado de novo
    update empresas e set situacao = 'em_analise' where e.id = p_empresa and e.situacao = 'recusada' and not exists (select 1 from empresas o where o.cnpj = e.cnpj and o.id <> e.id and o.situacao <> 'recusada' and o.excluido_em is null);
  end if;
  if antigo is not null and antigo <> p_path then insert into interno.arquivos_a_apagar values (antigo, now() + interval '30 days') on conflict do nothing; end if;
end $$;

create function trab_enviar_para_analise() returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t trabalhadores := trab(); begin
  if t.situacao not in ('incompleto','recusado') then return; end if;
  if (select count(*) from documentos where trabalhador_id = t.id and tipo in ('identidade','selfie') and situacao <> 'recusado') < 2 then perform erro('Envie o documento com foto e a selfie.'); end if;
  if t.chave_pix = '' then perform erro('Informe a chave Pix para receber.'); end if;
  update trabalhadores set situacao = 'em_analise', motivo = '' where id = t.id; end $$;

create function trab_vagas(p jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); t trabalhadores; la float8 := (p->>'lat')::float8; ln float8 := (p->>'lng')::float8; r float8; q text := sem_acento(texto(p->>'q', 60)); o text := coalesce(p->>'ordem', 'perto'); begin
  select * into t from trabalhadores where id = u;
  if la is null or ln is null then la := t.base_lat; ln := t.base_lng; end if;
  if la is null then return '[]'; end if;
  r := least(50, greatest(1, coalesce((p->>'raio_km')::float8, t.raio_km, 10)));
  return (select coalesce(jsonb_agg(x.j order by case o when 'valor' then -(x.j->>'liquido')::numeric when 'nota' then -coalesce((x.j->>'empresa_nota')::numeric, 0) when 'inicio' then extract(epoch from (x.j->>'inicio')::timestamptz) else x.d end, x.d), '[]')
    from (select vaga_json(v, la, ln, u) j, km(la, ln, l.lat, l.lng) d from vagas v join lojas l on l.id = v.loja_id join empresas e on e.id = v.empresa_id join categorias c on c.id = v.categoria_id
      where v.situacao = 'aberta' and v.inicio > now() and e.recebendo and e.situacao = 'aprovada' and c.ativa and l.ativa
        and l.lat between la - r / 110.0 and la + r / 110.0 and l.lng between ln - r / 80.0 and ln + r / 80.0 and km(la, ln, l.lat, l.lng) <= r
        and (q = '' or sem_acento(c.nome || ' ' || e.nome_fantasia || ' ' || l.bairro) like '%' || replace(replace(q, '%', ''), '_', '') || '%')
        and (coalesce(jsonb_array_length(p->'categorias'), 0) = 0 or p->'categorias' ? v.categoria_id)
        and (coalesce(jsonb_array_length(p->'periodos'), 0) = 0 or p->'periodos' ? periodo(v.inicio))
        and (p->>'empresa_id' is null or v.empresa_id = (p->>'empresa_id')::uuid)
        and (not v.so_pro or eh_pro(u))
        and liquido(v.valor, taxa_para(u, v.taxa_pct)) >= coalesce((p->>'valor_min')::int, 0)
        and (p->>'curriculo' is null or v.pede_curriculo = (p->>'curriculo')::boolean)
        and (not coalesce((p->>'favoritas')::boolean, false) or exists (select 1 from fav_vagas f where f.vaga_id = v.id and f.trabalhador_id = u))
        and (not coalesce((p->>'livres')::boolean, false) or exists (select 1 from agenda a where a.trabalhador_id = u and a.dia = local(v.inicio)::date and a.periodo = periodo(v.inicio)))
        and ocupadas(v.id) < v.total
      order by d limit 200) x); end $$;

create function trab_vaga(p_vaga uuid, p_lat float8 default null, p_lng float8 default null) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); t trabalhadores; v vagas; begin
  select * into v from vagas where id = p_vaga; if v.id is null then perform erro('Vaga não encontrada.'); end if;
  select * into t from trabalhadores where id = u;
  return vaga_json(v, coalesce(p_lat, t.base_lat), case when p_lat is null then t.base_lng else p_lng end, u) || jsonb_build_object('impedimento', case when t.id is null or t.excluido_em is not null then 'Complete seu cadastro para pedir vagas.' else impedimento(u, v.id) end,
    'usados_mes', usados_no_mes(u, v.empresa_id, v.inicio), 'exige_docs', (select to_jsonb(exige_docs) from categorias where id = v.categoria_id), 'idade_min', (select idade_min from categorias where id = v.categoria_id),
    'meu_turno', (select jsonb_build_object('id', x.id, 'situacao', x.situacao) from turnos x where x.vaga_id = v.id and x.trabalhador_id = u and x.situacao in ('pedido','convite','confirmado','em_turno','em_analise','concluido','resolvido') limit 1)); end $$;

create function trab_empresas_perto(p_lat float8, p_lng float8, p_raio int default 10) returns jsonb language sql stable security definer set search_path = public, interno, pg_temp as $$
  select coalesce(jsonb_agg(j order by d), '[]') from (select min(km(p_lat, p_lng, l.lat, l.lng)) d, jsonb_build_object('id', e.id, 'nome', e.nome_fantasia, 'segmento', e.segmento, 'logo_path', e.logo_path, 'nota', (select nota from nota_empresa(e.id)), 'dist_km', round(min(km(p_lat, p_lng, l.lat, l.lng))::numeric, 1)) j
    from empresas e join lojas l on l.empresa_id = e.id where eu() is not null and e.situacao = 'aprovada' and l.ativa and km(p_lat, p_lng, l.lat, l.lng) <= least(50, p_raio) group by e.id order by 1 limit 30) x $$;

create function trab_empresa(p_empresa uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); r jsonb; begin
  select jsonb_build_object('id', e.id, 'nome', e.nome_fantasia, 'segmento', e.segmento, 'apresentacao', e.apresentacao, 'logo_path', e.logo_path, 'nota', n.nota, 'avaliacoes', n.qtd,
    'favorita', exists (select 1 from fav_empresas f where f.empresa_id = e.id and f.trabalhador_id = u),
    'lojas', (select jsonb_agg(jsonb_build_object('id', l.id, 'nome', l.nome, 'endereco', l.endereco, 'bairro', l.bairro, 'cidade', l.cidade)) from lojas l where l.empresa_id = e.id and l.ativa),
    'comentarios', (select coalesce(jsonb_agg(jsonb_build_object('estrelas', a.estrelas, 'comentario', a.comentario, 'resposta', a.resposta, 'autor', split_part(t.nome, ' ', 1), 'criado_em', a.criado_em)), '[]') from (select * from avaliacoes where empresa_id = e.id and autor = 'T' and comentario <> '' order by criado_em desc limit 10) a join trabalhadores t on t.id = a.trabalhador_id))
  into r from empresas e left join lateral nota_empresa(e.id) n on true where e.id = p_empresa and e.situacao = 'aprovada';
  if r is null then perform erro('Empresa não encontrada.'); end if; return r; end $$;

create function trab_pedir_vaga(p_vaga uuid, p_recado text default '', p_lat float8 default null, p_lng float8 default null) returns jsonb language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t trabalhadores := trab(); v vagas; l lojas; x turnos; m text; d float8; auto_ok boolean := false; begin
  select * into v from vagas where id = p_vaga; if v.id is null then perform erro('Vaga não encontrada.'); end if;
  perform 1 from empresas where id = v.empresa_id for update; perform 1 from vagas where id = v.id for update; perform 1 from trabalhadores where id = t.id for update;
  select * into x from turnos where vaga_id = v.id and trabalhador_id = t.id and situacao in ('pedido','convite','confirmado','em_turno','em_analise','concluido','resolvido');
  if x.id is not null then return jsonb_build_object('id', x.id, 'situacao', x.situacao, 'repetido', true); end if; -- tocar duas vezes não cria dois pedidos
  m := impedimento(t.id, v.id); if m is not null then perform erro(m); end if;
  if v.pede_curriculo and t.resumo = '' and t.experiencias = '' then perform erro('Esta vaga analisa o currículo. Preencha o seu em Perfil › Meu currículo.'); end if;
  if (select count(*) from turnos where trabalhador_id = t.id and situacao = 'pedido') >= 20 then perform erro('Você tem muitos pedidos aguardando resposta. Espere ou cancele algum.'); end if;
  select * into l from lojas where id = v.loja_id;
  if p_lat is null or p_lng is null then p_lat := t.base_lat; p_lng := t.base_lng; end if;
  if p_lat is null then perform erro('Informe seu endereço ou permita a localização para pedir vagas.'); end if;
  d := km(p_lat, p_lng, l.lat, l.lng); if d > 50 then perform erro('Esta vaga está fora do seu raio de busca.'); end if;
  insert into turnos (vaga_id, empresa_id, trabalhador_id, inicio, fim, situacao, valor, taxa_pct, adicional, recado, dist_km) values (v.id, v.empresa_id, t.id, v.inicio, v.fim, 'pedido', v.valor, taxa_para(t.id, v.taxa_pct), v.adicional, texto(p_recado, 400), d) returning * into x;
  if v.modo = 'imediata' and not v.pede_curriculo then
    begin perform confirmar(x.id); auto_ok := true; exception when sqlstate 'P0001' then auto_ok := false; end; -- sem saldo: vira pedido comum
  end if;
  if auto_ok then
    perform notificar(t.id, 'turno', 'Turno confirmado', 'Sua vaga está garantida: ' || dia_hora(v.inicio) || '.', 'turno', x.id::text);
    perform notificar_empresa(v.empresa_id, v.loja_id, 'turno', 'Vaga preenchida', t.nome || ' confirmou o turno de ' || dia_hora(v.inicio) || '.', 'turnos', x.id::text);
  else perform notificar_empresa(v.empresa_id, v.loja_id, 'candidato', 'Novo candidato', t.nome || ' pediu a vaga de ' || dia_hora(v.inicio) || '.', 'candidatos', x.id::text); end if;
  return jsonb_build_object('id', x.id, 'situacao', case when auto_ok then 'confirmado' else 'pedido' end, 'repetido', false); end $$;

create function trab_turnos() returns jsonb language sql stable security definer set search_path = public, interno, pg_temp as $$
  select coalesce(jsonb_agg(turno_json(t, 'T') order by t.inicio desc), '[]') from (select * from turnos where trabalhador_id = eu() order by inicio desc limit 100) t $$;
create function trab_turno(p_turno uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare t turnos; begin select * into t from turnos where id = p_turno and trabalhador_id = eu(); if t.id is null then perform erro('Turno não encontrado.'); end if; return turno_json(t, 'T'); end $$;

create function trab_responder_convite(p_turno uuid, p_aceita boolean) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos; n text := (trab()).nome; begin
  select * into t from turnos where id = p_turno and trabalhador_id = eu(); if t.id is null or t.situacao <> 'convite' then perform erro('Este convite não está mais aberto.'); end if;
  if p_aceita then perform confirmar(t.id); else update turnos set situacao = 'recusado', atualizado_em = now() where id = t.id and situacao = 'convite'; end if;
  perform notificar_empresa(t.empresa_id, (select loja_id from vagas where id = t.vaga_id), 'turno', case when p_aceita then 'Convite aceito' else 'Convite recusado' end, n || case when p_aceita then ' confirmou' else ' não pode ir em' end || ' ' || dia_hora(t.inicio) || '.', 'turnos', t.id::text); end $$;

create function trab_cancelar(p_turno uuid, p_motivo text default '') returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos; era text; n text := (trab()).nome; begin
  select * into t from turnos where id = p_turno and trabalhador_id = eu(); if t.id is null then perform erro('Turno não encontrado.'); end if;
  perform 1 from empresas where id = t.empresa_id for update; select * into t from turnos where id = p_turno for update; era := t.situacao;
  if era not in ('pedido','confirmado') then perform erro('Este turno não pode mais ser cancelado.'); end if;
  if era = 'confirmado' and t.chegada_em is not null then perform erro('Você já avisou que chegou. Use "Tive um problema".'); end if;
  update turnos set situacao = 'cancelado_trabalhador', cancel_motivo = texto(p_motivo, 300), cancel_tardio = era = 'confirmado' and t.inicio - now() < make_interval(hours => (cfg()).horas_cancel_tardio), atualizado_em = now() where id = t.id;
  if era = 'confirmado' then perform liberar_reserva(t, 'Reserva devolvida: cancelado pelo profissional');
    perform notificar_empresa(t.empresa_id, (select loja_id from vagas where id = t.vaga_id), 'turno', 'Turno cancelado', n || ' cancelou o turno de ' || dia_hora(t.inicio) || '. A vaga voltou para o app.', 'turnos', t.id::text); end if; end $$;

create function trab_cheguei(p_turno uuid, p_lat float8, p_lng float8) returns jsonb language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos; l lojas; d int; begin
  select * into t from turnos where id = p_turno and trabalhador_id = eu() for update; if t.id is null or t.situacao <> 'confirmado' then perform erro('Este turno não está aguardando chegada.'); end if;
  if now() < t.inicio - interval '60 minutes' then perform erro('Você pode avisar a chegada a partir de 1 hora antes do início.'); end if;
  if now() > t.fim then perform erro('O horário deste turno já terminou. Use "Tive um problema".'); end if;
  if p_lat is null or p_lng is null then perform erro('Permita a localização para avisar que chegou.'); end if;
  select * into l from lojas where id = (select loja_id from vagas where id = t.vaga_id); d := round(km(p_lat, p_lng, l.lat, l.lng) * 1000);
  if d > (cfg()).raio_checkin_m then perform erro('Você está a ' || case when d >= 1000 then replace(round(d / 1000.0, 1)::text, '.', ',') || ' km' else d || ' m' end || ' do local. Chegue mais perto para avisar.'); end if;
  update turnos set chegada_em = coalesce(chegada_em, now()), chegada_dist_m = coalesce(chegada_dist_m, d), atualizado_em = now() where id = t.id; -- guarda só a distância, não a posição
  if t.chegada_em is null then perform notificar_empresa(t.empresa_id, l.id, 'chegada', 'Profissional chegou', (select nome from trabalhadores where id = t.trabalhador_id) || ' avisou que chegou. Confira o código para iniciar.', 'turnos', t.id::text); end if;
  return jsonb_build_object('distancia_m', d); end $$;

create function trab_saida(p_turno uuid) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos; begin
  select * into t from turnos where id = p_turno and trabalhador_id = eu() for update; if t.id is null or t.situacao <> 'em_turno' then perform erro('Este turno não está em andamento.'); end if;
  if t.saida_em is not null then return; end if;
  update turnos set saida_em = now(), atualizado_em = now() where id = t.id;
  perform notificar_empresa(t.empresa_id, (select loja_id from vagas where id = t.vaga_id), 'saida', 'Saída registrada', (select nome from trabalhadores where id = t.trabalhador_id) || ' registrou a saída. Conclua o turno para liberar o pagamento.', 'turnos', t.id::text); end $$;

create function trab_ganhos() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); begin return jsonb_build_object(
  'a_receber', (select coalesce(sum(liquido(valor, taxa_pct)), 0) from turnos where trabalhador_id = u and situacao in ('confirmado','em_turno','em_analise')) + (select coalesce(sum(liquido), 0) from repasses where trabalhador_id = u and situacao = 'pendente'),
  'recebido_mes', (select coalesce(sum(liquido), 0) from repasses where trabalhador_id = u and situacao = 'pago' and mes(pago_em) = mes(now())), 'recebido_total', (select coalesce(sum(liquido), 0) from repasses where trabalhador_id = u and situacao = 'pago'),
  'turnos_mes', (select count(*) from repasses where trabalhador_id = u and mes(criado_em) = mes(now())),
  'media_hora', (select round(sum(r.liquido) / nullif(sum(extract(epoch from t.fim - t.inicio) / 3600), 0))::int from repasses r join turnos t on t.id = r.turno_id where r.trabalhador_id = u),
  'meses', (select jsonb_agg(jsonb_build_object('mes', to_char(m, 'YYYY-MM'), 'valor', (select coalesce(sum(liquido), 0) from repasses r where r.trabalhador_id = u and mes(r.criado_em) = m::date)) order by m) from generate_series(mes(now()) - interval '5 months', mes(now()), interval '1 month') m),
  'extrato', (select coalesce(jsonb_agg(jsonb_build_object('turno_id', r.turno_id, 'categoria', c.nome, 'empresa', e.nome_fantasia, 'inicio', t.inicio, 'bruto', r.bruto, 'taxa', r.taxa, 'liquido', r.liquido, 'situacao', r.situacao, 'modo', r.modo, 'pago_em', r.pago_em, 'criado_em', r.criado_em) order by r.criado_em desc), '[]')
    from (select * from repasses where trabalhador_id = u order by criado_em desc limit 100) r join turnos t on t.id = r.turno_id join vagas v on v.id = t.vaga_id join categorias c on c.id = v.categoria_id join empresas e on e.id = t.empresa_id)); end $$;

-- O que falta para o selo Pro.
create function trab_pro() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare t trabalhadores := trab(); k config := cfg(); begin
  return jsonb_build_object('pro', eh_pro(t.id), 'min_turnos', k.pro_min_turnos, 'min_nota', k.pro_min_nota, 'dias_sem_falta', k.pro_dias_sem_falta, 'taxa_pct', k.taxa_pct, 'taxa_pro_pct', least(k.taxa_pct, k.taxa_pro_pct),
    'turnos', (select count(*) from turnos x where x.trabalhador_id = t.id and (x.situacao = 'concluido' or (x.situacao = 'resolvido' and exists (select 1 from repasses r where r.turno_id = x.id)))),
    'nota', (select nota from nota_trab(t.id)),
    'problema_recente', problema_recente(t.id, k.pro_dias_sem_falta),
    'falta_recente', exists (select 1 from turnos x where x.trabalhador_id = t.id and x.situacao = 'falta' and x.inicio > now() - make_interval(days => k.pro_dias_sem_falta) and not exists (select 1 from repasses r where r.turno_id = x.id))); end $$;

create function trab_agenda() returns jsonb language sql stable security definer set search_path = public, interno, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('dia', dia, 'periodo', periodo)), '[]') from agenda where trabalhador_id = eu() and dia >= local(now())::date $$;
create function trab_agenda_marcar(p_dia date, p_periodo text, p_livre boolean) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t trabalhadores := trab(); begin
  if p_periodo not in ('manha','tarde','noite') or p_dia < local(now())::date or p_dia > local(now())::date + 60 then perform erro('Escolha um dia nos próximos 60 dias.'); end if;
  if p_livre then insert into agenda values (t.id, p_dia, p_periodo) on conflict do nothing; else delete from agenda where trabalhador_id = t.id and dia = p_dia and periodo = p_periodo; end if; end $$;

create function trab_favoritar(p_tipo text, p_id uuid, p_on boolean) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t trabalhadores := trab(); begin
  if p_tipo = 'vaga' then if p_on then insert into fav_vagas values (t.id, p_id) on conflict do nothing; else delete from fav_vagas where trabalhador_id = t.id and vaga_id = p_id; end if;
  elsif p_tipo = 'empresa' then if p_on then insert into fav_empresas values (t.id, p_id) on conflict do nothing; else delete from fav_empresas where trabalhador_id = t.id and empresa_id = p_id; end if;
  else perform erro('Tipo inválido.'); end if; end $$;
create function trab_favoritos() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); t trabalhadores; begin select * into t from trabalhadores where id = u; return jsonb_build_object(
  'vagas', (select coalesce(jsonb_agg(vaga_json(v, t.base_lat, t.base_lng, u) order by v.inicio), '[]') from fav_vagas f join vagas v on v.id = f.vaga_id where f.trabalhador_id = u and v.inicio > now() and v.situacao = 'aberta'),
  'empresas', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'nome', e.nome_fantasia, 'segmento', e.segmento, 'logo_path', e.logo_path, 'nota', (select nota from nota_empresa(e.id))) order by e.nome_fantasia), '[]') from fav_empresas f join empresas e on e.id = f.empresa_id where f.trabalhador_id = u and e.situacao = 'aprovada')); end $$;

create function trab_ranking() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare n int; begin select count(*) into n from turnos where trabalhador_id = eu() and situacao in ('concluido','resolvido');
  return jsonb_build_object('turnos', n, 'nivel', case when n >= 50 then 'Diamante' when n >= 20 then 'Ouro' when n >= 5 then 'Prata' else 'Bronze' end, 'proximo', case when n >= 50 then null when n >= 20 then 'Diamante' when n >= 5 then 'Ouro' else 'Prata' end, 'meta', case when n >= 50 then n when n >= 20 then 50 when n >= 5 then 20 else 5 end,
    'empresas', (select coalesce(jsonb_agg(j), '[]') from (select jsonb_build_object('id', e.id, 'nome', e.nome_fantasia, 'segmento', e.segmento, 'logo_path', e.logo_path, 'nota', round(avg(a.estrelas), 1), 'avaliacoes', count(*)) j from avaliacoes a join empresas e on e.id = a.empresa_id where a.autor = 'T' and e.situacao = 'aprovada' group by e.id order by avg(a.estrelas) desc, count(*) desc limit 10) x)); end $$;

create function banner_evento(p_banner uuid, p_evento text) returns void language sql security definer set search_path = public, interno, pg_temp as $$
  update banners set vistas = vistas + (p_evento = 'vista')::int, toques = toques + (p_evento = 'toque')::int where id = p_banner and situacao = 'aprovado' and auth.uid() is not null $$;

-- ===== Comuns aos dois lados. p_lado: 'T' trabalhador, 'E' empresa =====
create function interno.meu_turno(p_turno uuid, p_lado text) returns public.turnos language plpgsql stable as $$
declare t public.turnos; begin select * into t from public.turnos where id = p_turno; if t.id is null then raise exception 'Turno não encontrado.' using errcode = 'P0001'; end if;
  if p_lado = 'T' then if t.trabalhador_id <> interno.eu() then raise exception 'Turno não encontrado.' using errcode = 'P0001'; end if;
  elsif p_lado = 'E' then perform interno.membro(t.empresa_id, '{dono,gerente}', (select loja_id from public.vagas where id = t.vaga_id));
  else raise exception 'Lado inválido.' using errcode = 'P0001'; end if; return t; end $$;

create function avaliar(p_turno uuid, p_lado text, p_estrelas int, p_tags text[] default '{}', p_comentario text default '') returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, p_lado); begin
  if t.situacao not in ('concluido','resolvido') then perform erro('A avaliação abre quando o turno termina.'); end if;
  if p_estrelas not between 1 and 5 then perform erro('Escolha de 1 a 5 estrelas.'); end if;
  insert into avaliacoes (turno_id, autor, trabalhador_id, empresa_id, estrelas, tags, comentario) values (t.id, p_lado, t.trabalhador_id, t.empresa_id, p_estrelas, coalesce(p_tags[1:8], '{}'), texto(p_comentario, 500));
  if p_lado = 'E' then perform notificar(t.trabalhador_id, 'avaliacao', 'Você recebeu uma avaliação', p_estrelas || ' estrela(s) da empresa.', 'turno', t.id::text);
  else perform notificar_empresa(t.empresa_id, null, 'avaliacao', 'Nova avaliação', 'Um profissional avaliou sua empresa com ' || p_estrelas || ' estrela(s).', 'avaliacoes', ''); end if;
exception when unique_violation then perform erro('Você já avaliou este turno.'); end $$;

create function ocorrencia(p_turno uuid, p_lado text) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, p_lado); o ocorrencias; c casos_ocorrencia; begin
  select * into o from ocorrencias where turno_id = t.id; if o.id is null then return null; end if;
  select * into c from casos_ocorrencia where lado = o.aberta_por and id = o.caso;
  return jsonb_build_object('id', o.id, 'aberta_por', o.aberta_por, 'caso', o.caso, 'titulo', c.titulo, 'grave', c.grave, 'orientacao', c.orientacao, 'situacao', o.situacao, 'acordo', o.acordo, 'pct', o.pct, 'decisao', o.decisao, 'prazo', o.prazo, 'criado_em', o.criado_em, 'resolvida_em', o.resolvida_em,
    'sugerido', c.sugerido, 'meu_relato', case p_lado when 'T' then o.relato_t else o.relato_e end, 'outro_respondeu', case p_lado when 'T' then o.relato_e <> '' else o.relato_t <> '' end, 'valor', t.valor, 'adicional', t.adicional, 'liquido', liquido(t.valor, t.taxa_pct), 'travado', t.situacao = 'em_analise', 'situacao_turno', t.situacao); end $$;

create function ocorrencia_abrir(p_turno uuid, p_lado text, p_caso text, p_relato text, p_prova text default null, p_bo text default '') returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, p_lado); c casos_ocorrencia; begin
  select * into c from casos_ocorrencia where lado = p_lado and id = p_caso; if c.id is null then perform erro('Escolha o problema.'); end if;
  if length(btrim(coalesce(p_relato, ''))) < 10 then perform erro('Conte o que aconteceu com um pouco mais de detalhe.'); end if;
  if p_prova is not null and p_prova not like eu() || '/%' then perform erro('Arquivo inválido.'); end if;
  perform 1 from empresas where id = t.empresa_id for update; select * into t from turnos where id = p_turno for update;
  if t.situacao not in ('confirmado','em_turno','concluido','falta','cancelado_empresa') then perform erro('Este turno não aceita ocorrência.'); end if;
  if t.cod_trab is null then perform erro('Este turno não chegou a ser confirmado.'); end if;
  if t.situacao = 'confirmado' and now() < t.inicio - interval '1 hour' then perform erro('O turno ainda não começou. Você pode cancelar, se precisar.'); end if;
  if now() > t.fim + interval '7 days' then perform erro('O prazo de 7 dias para relatar problemas terminou.'); end if;
  if exists (select 1 from ocorrencias where turno_id = t.id) then perform erro('Já existe uma ocorrência neste turno.'); end if;
  insert into ocorrencias (turno_id, aberta_por, caso, relato_t, relato_e, prova_t, prova_e, bo_t, bo_e) values (t.id, p_lado, p_caso, case p_lado when 'T' then texto(p_relato, 2000) else '' end, case p_lado when 'E' then texto(p_relato, 2000) else '' end,
    case p_lado when 'T' then p_prova end, case p_lado when 'E' then p_prova end, case p_lado when 'T' then texto(p_bo, 40) else '' end, case p_lado when 'E' then texto(p_bo, 40) else '' end);
  if t.situacao in ('confirmado','em_turno') then update turnos set situacao = 'em_analise', atualizado_em = now() where id = t.id; end if;
  if p_lado = 'E' then perform notificar(t.trabalhador_id, 'ocorrencia', 'A empresa relatou um problema', c.titulo || '. Conte o seu lado em até 24 horas.', 'ocorrencia', t.id::text);
  else perform notificar_empresa(t.empresa_id, (select loja_id from vagas where id = t.vaga_id), 'ocorrencia', 'O profissional relatou um problema', c.titulo || '. Responda em até 24 horas.', 'ocorrencia', t.id::text); end if; end $$;

create function ocorrencia_responder(p_turno uuid, p_lado text, p_relato text, p_prova text default null, p_bo text default '') returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, p_lado); o ocorrencias; begin
  select * into o from ocorrencias where turno_id = t.id for update; if o.id is null or o.situacao <> 'aberta' then perform erro('Esta ocorrência não está aberta.'); end if;
  if length(btrim(coalesce(p_relato, ''))) < 10 then perform erro('Conte o que aconteceu com um pouco mais de detalhe.'); end if;
  if p_prova is not null and p_prova not like eu() || '/%' then perform erro('Arquivo inválido.'); end if;
  if (p_lado = 'T' and o.relato_t <> '') or (p_lado = 'E' and o.relato_e <> '') then perform erro('Seu relato já foi enviado.'); end if;
  if p_lado = 'T' then update ocorrencias set relato_t = texto(p_relato, 2000), prova_t = p_prova, bo_t = texto(p_bo, 40) where id = o.id; else update ocorrencias set relato_e = texto(p_relato, 2000), prova_e = p_prova, bo_e = texto(p_bo, 40) where id = o.id; end if; end $$;

-- Quem recebeu a ocorrência concorda: aplica o percentual sugerido. Casos graves sempre passam por uma pessoa.
create function ocorrencia_concordar(p_turno uuid, p_lado text) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, p_lado); o ocorrencias; c casos_ocorrencia; begin
  select * into o from ocorrencias where turno_id = t.id; if o.id is null or o.situacao <> 'aberta' or o.aberta_por = p_lado then perform erro('Não há ocorrência para concordar.'); end if;
  select * into c from casos_ocorrencia where lado = o.aberta_por and id = o.caso; if c.grave then perform erro('Este caso precisa da análise da equipe Vrau.'); end if;
  perform resolver_ocorrencia(o.id, c.sugerido, case when t.situacao = 'concluido' then 'Acordo entre as partes. O pagamento já tinha sido feito e não muda.' else 'Acordo entre as partes: ' || c.sugerido || '% da diária para o profissional.' end, true); end $$;

create function chamado_criar(p_lado text, p_texto text, p_empresa uuid default null, p_tipo text default 'ajuda') returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); begin
  if p_lado not in ('T','E') or p_tipo not in ('ajuda','denuncia') then perform erro('Pedido inválido.'); end if;
  if p_lado = 'E' then perform membro(p_empresa, '{dono,gerente,financeiro}'); end if;
  if length(btrim(coalesce(p_texto, ''))) < 5 then perform erro('Escreva sua mensagem.'); end if;
  if (select count(*) from chamados where usuario_id = u and criado_em > now() - interval '1 hour') >= 10 then perform erro('Muitas mensagens em pouco tempo. Aguarde um pouco.'); end if;
  insert into chamados (usuario_id, lado, empresa_id, tipo, texto) values (u, p_lado, p_empresa, p_tipo, texto(p_texto, 2000)); end $$;
create function meus_chamados(p_lado text) returns jsonb language sql stable security definer set search_path = public, interno, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'tipo', tipo, 'texto', texto, 'resposta', resposta, 'resolveu', resolveu, 'criado_em', criado_em, 'respondido_em', respondido_em) order by criado_em), '[]') from chamados where usuario_id = eu() and lado = p_lado $$;
create function chamado_resolveu(p_id uuid, p_ok boolean) returns void language sql security definer set search_path = public, interno, pg_temp as $$ update chamados set resolveu = p_ok where id = p_id and usuario_id = eu() and resposta <> '' $$;

create function minhas_notificacoes() returns jsonb language sql stable security definer set search_path = public, interno, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'tipo', tipo, 'titulo', titulo, 'texto', texto, 'destino', destino, 'destino_id', destino_id, 'lida', lida_em is not null, 'criado_em', criado_em) order by id desc), '[]') from (select * from notificacoes where usuario_id = eu() order by id desc limit 60) n $$;
create function notificacoes_lidas() returns void language sql security definer set search_path = public, interno, pg_temp as $$ update notificacoes set lida_em = now() where usuario_id = eu() and lida_em is null $$;
create function push_registrar(p_token text, p_plataforma text) returns void language sql security definer set search_path = public, interno, pg_temp as $$
  insert into push_tokens (token, usuario_id, plataforma) select texto(p_token, 200), eu(), texto(p_plataforma, 20) on conflict (token) do update set usuario_id = excluded.usuario_id, atualizado_em = now() $$;
create function push_remover(p_token text) returns void language sql security definer set search_path = public, interno, pg_temp as $$ delete from push_tokens where token = p_token and usuario_id = eu() $$;

create function mensagens_do_turno(p_turno uuid, p_lado text) returns jsonb language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, p_lado); begin
  update mensagens set lida_em = now() where turno_id = t.id and autor <> p_lado and lida_em is null;
  return jsonb_build_object('aberta', t.situacao in ('confirmado','em_turno','em_analise') and now() < t.fim + interval '1 day', 'mensagens', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'minha', autor = p_lado, 'texto', texto, 'criado_em', criado_em, 'lida', lida_em is not null) order by id), '[]') from mensagens where turno_id = t.id)); end $$;
create function mensagem_enviar(p_turno uuid, p_lado text, p_texto text) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, p_lado); u uuid := eu(); x text := texto(p_texto, 1000); begin
  if x = '' then perform erro('Escreva a mensagem.'); end if;
  if t.situacao not in ('confirmado','em_turno','em_analise') or now() > t.fim + interval '1 day' then perform erro('A conversa deste turno está encerrada.'); end if;
  if (select count(*) from mensagens where usuario_id = u and criado_em > now() - interval '1 minute') >= 15 then perform erro('Muitas mensagens em pouco tempo. Aguarde um pouco.'); end if;
  insert into mensagens (turno_id, autor, usuario_id, texto) values (t.id, p_lado, u, x);
  if p_lado = 'E' then perform notificar(t.trabalhador_id, 'mensagem', 'Mensagem da empresa', left(x, 120), 'conversa', t.id::text);
  else perform notificar_empresa(t.empresa_id, (select loja_id from vagas where id = t.vaga_id), 'mensagem', 'Mensagem do profissional', left(x, 120), 'conversa', t.id::text); end if; end $$;

create function meus_dados() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); begin return jsonb_build_object('gerado_em', now(), 'email', meu_email(), 'cadastro', (select to_jsonb(t) from trabalhadores t where id = u), 'documentos', (select jsonb_agg(jsonb_build_object('tipo', tipo, 'situacao', situacao, 'enviado_em', enviado_em)) from documentos where trabalhador_id = u),
  'turnos', (select jsonb_agg(turno_json(t, 'T')) from turnos t where trabalhador_id = u), 'pagamentos', (select jsonb_agg(to_jsonb(r)) from repasses r where trabalhador_id = u), 'avaliacoes_feitas', (select jsonb_agg(to_jsonb(a)) from avaliacoes a where trabalhador_id = u and autor = 'T'),
  'mensagens', (select jsonb_agg(jsonb_build_object('texto', texto, 'criado_em', criado_em)) from mensagens where usuario_id = u), 'chamados', (select jsonb_agg(to_jsonb(c)) from chamados c where usuario_id = u), 'agenda', trab_agenda()); end $$;

create function excluir_conta(p_confirma text) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); t trabalhadores; m record; begin
  if upper(btrim(coalesce(p_confirma, ''))) <> 'EXCLUIR' then perform erro('Digite EXCLUIR para confirmar.'); end if;
  select * into t from trabalhadores where id = u and excluido_em is null;
  if t.id is not null then
    if exists (select 1 from turnos where trabalhador_id = u and situacao in ('confirmado','em_turno','em_analise')) then perform erro('Você tem turno confirmado ou em análise. Cancele ou espere terminar antes de excluir a conta.'); end if;
    if exists (select 1 from repasses where trabalhador_id = u and situacao = 'pendente') then perform erro('Você tem pagamento a receber. Espere ele cair antes de excluir a conta.'); end if;
    update turnos set situacao = 'cancelado_trabalhador', cancel_motivo = 'Conta excluída' where trabalhador_id = u and situacao in ('pedido','convite');
    insert into interno.retencao values (u, 'trabalhador', jsonb_build_object('nome', t.nome, 'cpf', t.cpf, 'email', meu_email(), 'bloqueado', t.situacao = 'bloqueado'), current_date + interval '5 years') on conflict do nothing;
    insert into interno.arquivos_a_apagar select path, now() + interval '30 days' from documentos where trabalhador_id = u on conflict do nothing;
    if t.foto_path is not null then insert into interno.arquivos_a_apagar values (t.foto_path, now()) on conflict do nothing; end if;
    delete from documentos where trabalhador_id = u; delete from fav_vagas where trabalhador_id = u; delete from fav_empresas where trabalhador_id = u; delete from fav_trabalhadores where trabalhador_id = u; delete from agenda where trabalhador_id = u;
    update trabalhadores set nome = 'Conta excluída', cpf = null, nascimento = '1900-01-01', telefone = '', foto_path = null, resumo = '', cursos = '', experiencias = '', chave_pix = '', base_endereco = '', base_lat = null, base_lng = null, contato_nome = '', contato_fone = '', situacao = 'bloqueado', excluido_em = now() where id = u;
  end if;
  for m in select * from membros where usuario_id = u loop
    if m.papel = 'dono' and not exists (select 1 from membros where empresa_id = m.empresa_id and papel = 'dono' and usuario_id is not null and usuario_id <> u) then
      if exists (select 1 from turnos where empresa_id = m.empresa_id and situacao in ('confirmado','em_turno','em_analise')) then perform erro('Sua empresa tem turnos confirmados ou em análise. Termine ou cancele antes de excluir a conta.'); end if;
      if (select disponivel + reservado from saldo(m.empresa_id)) > 0 then perform erro('Sua empresa ainda tem saldo na carteira. Peça a devolução pela Ajuda antes de excluir a conta.'); end if;
      insert into interno.retencao select e.id, 'empresa', jsonb_build_object('cnpj', e.cnpj, 'razao_social', e.razao_social, 'responsavel', e.responsavel, 'email', m.email), current_date + interval '5 years' from empresas e where e.id = m.empresa_id on conflict do nothing;
      insert into interno.arquivos_a_apagar select path, now() + interval '30 days' from documentos where empresa_id = m.empresa_id on conflict do nothing; delete from documentos where empresa_id = m.empresa_id;
      update vagas set situacao = 'cancelada' where empresa_id = m.empresa_id and inicio > now(); update turnos set situacao = 'cancelado_empresa' where empresa_id = m.empresa_id and situacao in ('pedido','convite');
      update empresas set excluido_em = now(), situacao = 'bloqueada', responsavel = '', telefone = '' where id = m.empresa_id;
      delete from membros where empresa_id = m.empresa_id;
    else delete from membros where id = m.id; end if;
  end loop;
  delete from push_tokens where usuario_id = u; delete from notificacoes where usuario_id = u; delete from chamados where usuario_id = u; update mensagens set texto = '(mensagem apagada)' where usuario_id = u;
  insert into auditoria (quem, acao, alvo) values ('titular', 'conta excluída', u::text);
  delete from auth.users where id = u; end $$;
