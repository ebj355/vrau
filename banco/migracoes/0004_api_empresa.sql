-- Vrau · API do site das empresas e do painel da equipe Vrau.
create function interno.gravar_loja(p_empresa uuid, p jsonb) returns uuid language plpgsql as $$
declare i uuid := nullif(p->>'id', '')::uuid; la float8 := (p->>'lat')::float8; ln float8 := (p->>'lng')::float8; begin
  if interno.texto(p->>'nome', 60) = '' or interno.texto(p->>'endereco', 160) = '' then raise exception 'Informe o nome e o endereço da loja.' using errcode = 'P0001'; end if;
  if la is null or ln is null or la not between -34 and 6 or ln not between -74 and -28 then raise exception 'Marque a loja no mapa.' using errcode = 'P0001'; end if;
  if i is null then
    if (select count(*) from public.lojas where empresa_id = p_empresa) >= 200 then raise exception 'Limite de lojas atingido.' using errcode = 'P0001'; end if;
    insert into public.lojas (empresa_id, nome, endereco, bairro, cidade, uf, cep, lat, lng, responsavel) values (p_empresa, interno.texto(p->>'nome', 60), interno.texto(p->>'endereco', 160), interno.texto(p->>'bairro', 60), interno.texto(p->>'cidade', 60), upper(interno.texto(p->>'uf', 2)), regexp_replace(coalesce(p->>'cep', ''), '\D', '', 'g'), la, ln, interno.texto(p->>'responsavel', 60)) returning id into i;
  else
    update public.lojas set nome = interno.texto(p->>'nome', 60), endereco = interno.texto(p->>'endereco', 160), bairro = interno.texto(p->>'bairro', 60), cidade = interno.texto(p->>'cidade', 60), uf = upper(interno.texto(p->>'uf', 2)), cep = regexp_replace(coalesce(p->>'cep', ''), '\D', '', 'g'), lat = la, lng = ln, responsavel = interno.texto(p->>'responsavel', 60), ativa = coalesce((p->>'ativa')::boolean, ativa) where id = i and empresa_id = p_empresa;
    if not found then raise exception 'Loja não encontrada.' using errcode = 'P0001'; end if;
  end if; return i; end $$;

create function emp_cadastrar(p jsonb) returns uuid language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare u uuid := eu(); c text := upper(regexp_replace(coalesce(p->>'cnpj', ''), '[^0-9A-Za-z]', '', 'g')); i uuid; begin
  if not cnpj_ok(c) then perform erro('CNPJ inválido. Confira os caracteres.'); end if;
  if texto(p->>'razao_social', 120) = '' or texto(p->>'nome_fantasia', 60) = '' or texto(p->>'responsavel', 80) = '' then perform erro('Preencha razão social, nome fantasia e responsável.'); end if;
  if regexp_replace(coalesce(p->>'telefone', ''), '\D', '', 'g') !~ '^\d{10,11}$' then perform erro('Informe o telefone com DDD.'); end if;
  if exists (select 1 from empresas where cnpj = c and situacao <> 'recusada' and excluido_em is null) then perform erro('Este CNPJ já tem cadastro. Peça um convite ao responsável ou fale com a Ajuda.'); end if;
  if (select count(*) from membros where usuario_id = u and papel = 'dono') >= 10 then perform erro('Limite de empresas por conta atingido.'); end if;
  insert into empresas (cnpj, razao_social, nome_fantasia, segmento, responsavel, telefone) values (c, texto(p->>'razao_social', 120), texto(p->>'nome_fantasia', 60), texto(p->>'segmento', 40), texto(p->>'responsavel', 80), regexp_replace(p->>'telefone', '\D', '', 'g')) returning id into i;
  insert into membros (empresa_id, usuario_id, email, nome, papel) values (i, u, meu_email(), texto(p->>'responsavel', 80), 'dono');
  perform gravar_loja(i, p->'loja'); perform audita('empresa cadastrada', i::text); return i; end $$;

create function emp_empresa(p_empresa uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare m membros := membro(p_empresa, '{dono,gerente,financeiro}'); begin
  return (select to_jsonb(e) - 'excluido_em' || jsonb_build_object('papel', m.papel, 'minha_loja', m.loja_id, 'nota', n.nota, 'avaliacoes', n.qtd,
    'lojas', (select coalesce(jsonb_agg(to_jsonb(l) order by l.criado_em), '[]') from lojas l where l.empresa_id = e.id and (m.loja_id is null or l.id = m.loja_id)),
    'membros', case when m.papel = 'dono' then (select jsonb_agg(jsonb_build_object('id', x.id, 'email', x.email, 'nome', x.nome, 'papel', x.papel, 'loja_id', x.loja_id, 'entrou', x.usuario_id is not null) order by x.criado_em) from membros x where x.empresa_id = e.id) else '[]' end,
    'documentos', case when m.papel = 'dono' then (select coalesce(jsonb_agg(jsonb_build_object('tipo', d.tipo, 'situacao', d.situacao, 'motivo', d.motivo)), '[]') from documentos d where d.empresa_id = e.id) else '[]' end)
  from empresas e left join lateral nota_empresa(e.id) n on true where e.id = p_empresa); end $$;

create function emp_salvar(p_empresa uuid, p jsonb) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$ begin
  perform membro(p_empresa, '{dono}');
  if p ? 'logo_path' and p->>'logo_path' not like eu() || '/%' then perform erro('Imagem inválida.'); end if;
  if p ? 'nome_fantasia' and texto(p->>'nome_fantasia', 60) = '' then perform erro('Informe o nome fantasia.'); end if;
  update empresas set nome_fantasia = case when p ? 'nome_fantasia' then texto(p->>'nome_fantasia', 60) else nome_fantasia end, segmento = case when p ? 'segmento' then texto(p->>'segmento', 40) else segmento end,
    apresentacao = case when p ? 'apresentacao' then texto(p->>'apresentacao', 600) else apresentacao end, telefone = case when p ? 'telefone' then regexp_replace(p->>'telefone', '\D', '', 'g') else telefone end,
    logo_path = case when p ? 'logo_path' then p->>'logo_path' else logo_path end, recebendo = case when p ? 'recebendo' then (p->>'recebendo')::boolean else recebendo end where id = p_empresa; end $$;
create function emp_loja_salvar(p_empresa uuid, p jsonb) returns uuid language plpgsql security definer set search_path = public, interno, pg_temp as $$ begin perform membro(p_empresa, '{dono}'); return gravar_loja(p_empresa, p); end $$;

create function emp_convidar_usuario(p_empresa uuid, p_email text, p_papel text, p_loja uuid default null, p_nome text default '') returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare e text := lower(btrim(coalesce(p_email, ''))); begin
  perform membro(p_empresa, '{dono}'); if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then perform erro('E-mail inválido.'); end if; if p_papel not in ('dono','gerente','financeiro') then perform erro('Papel inválido.'); end if;
  if p_loja is not null and not exists (select 1 from lojas where id = p_loja and empresa_id = p_empresa) then perform erro('Loja não encontrada.'); end if;
  insert into membros (empresa_id, email, nome, papel, loja_id) values (p_empresa, e, texto(p_nome, 80), p_papel, case when p_papel = 'gerente' then p_loja end); perform audita('usuário convidado', p_empresa::text, jsonb_build_object('email', e, 'papel', p_papel));
exception when unique_violation then perform erro('Esta pessoa já tem acesso.'); end $$;
create function emp_remover_usuario(p_empresa uuid, p_membro uuid) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$ begin
  perform membro(p_empresa, '{dono}'); perform 1 from empresas where id = p_empresa for update;
  if (select papel from membros where id = p_membro and empresa_id = p_empresa) = 'dono' and (select count(*) from membros where empresa_id = p_empresa and papel = 'dono' and usuario_id is not null and id <> p_membro) = 0 then perform erro('A conta precisa de pelo menos um dono.'); end if;
  delete from membros where id = p_membro and empresa_id = p_empresa; perform audita('usuário removido', p_empresa::text); end $$;

create function interno.criar_banner(v public.vagas, p_tamanho text, p_dias int) returns uuid language plpgsql as $$
declare k public.config := interno.cfg(); x int; i uuid := gen_random_uuid(); t text; begin
  if p_tamanho not in ('pequeno','grande') or p_dias not in (1,3,7) then raise exception 'Escolha o tamanho e os dias do banner.' using errcode = 'P0001'; end if;
  if v.situacao = 'cancelada' or v.inicio <= now() then raise exception 'Esta vaga não pode mais ser anunciada.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.banners where vaga_id = v.id and (situacao = 'em_analise' or (situacao = 'aprovado' and fim > now()))) then raise exception 'Esta vaga já tem um banner.' using errcode = 'P0001'; end if;
  x := p_dias * case p_tamanho when 'grande' then k.banner_grande_dia else k.banner_pequeno_dia end;
  select e.nome_fantasia || ' chama ' || lower(c.nome) into t from public.empresas e, public.categorias c where e.id = v.empresa_id and c.id = v.categoria_id;
  perform interno.mover(v.empresa_id, 'banner_reserva', -x, x, 'Banner ' || p_tamanho || ', ' || p_dias || ' dia(s), em análise', null, i);
  insert into public.banners (id, empresa_id, vaga_id, tamanho, titulo, dias, valor) values (i, v.empresa_id, v.id, p_tamanho, t, p_dias, x); return i; end $$;

create function emp_publicar_vaga(p_empresa uuid, p jsonb) returns uuid language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare lj uuid := nullif(p->>'loja_id', '')::uuid; e empresas; c categorias; k config := cfg(); v vagas; ini timestamptz; f timestamptz; dur int; interv int := coalesce((p->>'intervalo_min')::int, 60); val int := (p->>'valor')::int; n int := coalesce((p->>'total')::int, 1); begin
  perform membro(p_empresa, '{dono,gerente}', lj); select * into e from empresas where id = p_empresa;
  if e.situacao <> 'aprovada' then perform erro('Sua empresa ainda está em verificação. Você poderá publicar assim que for aprovada.'); end if;
  if not exists (select 1 from lojas where id = lj and empresa_id = p_empresa and ativa) then perform erro('Escolha a loja.'); end if;
  select * into c from categorias where id = p->>'categoria_id' and ativa; if c.id is null then perform erro('Escolha a função.'); end if;
  if (p->>'data') is null or (p->>'entrada') is null or (p->>'saida') is null then perform erro('Informe data, entrada e saída.'); end if;
  begin ini := ((p->>'data') || ' ' || (p->>'entrada'))::timestamp at time zone 'America/Sao_Paulo'; f := ((p->>'data') || ' ' || (p->>'saida'))::timestamp at time zone 'America/Sao_Paulo'; exception when others then perform erro('Data ou horário inválido.'); end;
  if f <= ini then f := f + interval '1 day'; end if; -- turno que passa da meia-noite
  dur := extract(epoch from f - ini) / 60;
  if ini < now() + interval '30 minutes' then perform erro('A vaga precisa começar daqui a pelo menos 30 minutos.'); end if;
  if ini > now() + interval '60 days' then perform erro('Publique vagas para os próximos 60 dias.'); end if;
  if dur < 120 then perform erro('O turno precisa ter pelo menos 2 horas.'); end if;
  if dur > k.duracao_max_min then perform erro('O turno pode ter no máximo ' || k.duracao_max_min / 60 || ' horas.'); end if;
  if interv not between 0 and 180 or interv >= dur then perform erro('Intervalo inválido.'); end if;
  if dur > 360 and interv < 60 then perform erro('Turnos com mais de 6 horas precisam de pelo menos 1 hora de intervalo.'); end if;
  if dur > 240 and interv < 15 then perform erro('Turnos com mais de 4 horas precisam de pelo menos 15 minutos de intervalo.'); end if;
  if n not between 1 and 50 then perform erro('Informe de 1 a 50 pessoas.'); end if;
  if val is null or val <= 0 or val > 500000 then perform erro('Informe o valor por pessoa.'); end if;
  if liquido(val, k.taxa_pct) < ceil(k.valor_hora_min * (dur - interv) / 60.0) then perform erro('Valor abaixo do mínimo. O profissional precisa receber pelo menos ' || reais(ceil(k.valor_hora_min * (dur - interv) / 60.0)::int) || ' neste turno.'); end if;
  insert into vagas (empresa_id, loja_id, categoria_id, inicio, fim, intervalo_min, valor, taxa_pct, total, requisitos, equipamentos, pede_curriculo, modo, criada_por, so_pro, adicional)
  values (p_empresa, lj, c.id, ini, f, interv, val, k.taxa_pct, n, texto(p->>'requisitos', 600), texto(p->>'equipamentos', 400), coalesce((p->>'pede_curriculo')::boolean, false), case when p->>'modo' = 'imediata' and not coalesce((p->>'pede_curriculo')::boolean, false) then 'imediata' else 'analise' end, eu(), coalesce((p->>'so_pro')::boolean, false), case when coalesce((p->>'so_pro')::boolean, false) then k.adicional_pro else 0 end) returning * into v;
  if coalesce(p->>'banner', '') <> '' then perform criar_banner(v, p->>'banner', coalesce((p->>'banner_dias')::int, 1)); end if;
  -- avisa quem está perto ou favoritou a empresa
  insert into notificacoes (usuario_id, tipo, titulo, texto, destino, destino_id)
  select t.id, 'vaga', case when fe.empresa_id is not null then e.nome_fantasia || ' publicou uma vaga' else 'Vaga nova perto de você' end, c.nome || ', ' || dia_hora(ini) || '. Você recebe ' || reais(liquido(val, taxa_para(t.id, k.taxa_pct))) || '.', 'vaga', v.id::text
  from trabalhadores t join lojas l on l.id = lj left join fav_empresas fe on fe.trabalhador_id = t.id and fe.empresa_id = p_empresa
  where t.situacao = 'aprovado' and t.excluido_em is null and t.base_lat is not null and (not v.so_pro or eh_pro(t.id)) and ((fe.empresa_id is not null and (t.notif->>'favoritas')::boolean) or ((t.notif->>'vagas')::boolean and km(t.base_lat, t.base_lng, l.lat, l.lng) <= t.raio_km))
    and (not t.so_meus_horarios or exists (select 1 from agenda a where a.trabalhador_id = t.id and a.dia = local(ini)::date and a.periodo = periodo(ini)))
  order by (fe.empresa_id is not null) desc, km(t.base_lat, t.base_lng, l.lat, l.lng) limit 300;
  perform audita('vaga publicada', v.id::text); return v.id; end $$;

create function emp_vagas(p_empresa uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare m membros := membro(p_empresa, '{dono,gerente,financeiro}'); begin
  return (select coalesce(jsonb_agg(vaga_json(v) || jsonb_build_object('pedidos', (select count(*) from turnos t where t.vaga_id = v.id and t.situacao = 'pedido'), 'criada_em', v.criada_em,
    'banner_situacao', (select b.situacao from banners b where b.vaga_id = v.id order by b.criado_em desc limit 1),
    'aba', case when v.situacao = 'cancelada' or v.inicio <= now() then 'encerrada' when ocupadas(v.id) >= v.total then 'preenchida' else 'aberta' end) order by v.inicio desc), '[]')
   from (select * from vagas where empresa_id = p_empresa and (m.loja_id is null or loja_id = m.loja_id) order by inicio desc limit 300) v); end $$;
create function emp_vaga_receber(p_vaga uuid, p_on boolean) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare v vagas; begin select * into v from vagas where id = p_vaga; perform membro(v.empresa_id, '{dono,gerente}', v.loja_id); update vagas set situacao = case when p_on then 'aberta' else 'pausada' end where id = p_vaga and situacao <> 'cancelada'; end $$;

create function interno.cancelar_turno_empresa(p_turno uuid, p_motivo text) returns void language plpgsql as $$
declare t public.turnos; begin
  select * into t from public.turnos where id = p_turno for update;
  if t.situacao not in ('pedido','convite','confirmado') then raise exception 'Este turno não pode mais ser cancelado.' using errcode = 'P0001'; end if;
  update public.turnos set situacao = case when t.situacao = 'pedido' then 'recusado' else 'cancelado_empresa' end, cancel_motivo = interno.texto(p_motivo, 300), cancel_tardio = t.situacao = 'confirmado' and t.inicio - now() < make_interval(hours => (interno.cfg()).horas_cancel_tardio), atualizado_em = now() where id = t.id;
  if t.situacao = 'confirmado' then perform interno.liberar_reserva(t, 'Reserva devolvida: cancelado pela empresa'); end if;
  perform interno.notificar(t.trabalhador_id, 'turno', 'Turno cancelado pela empresa', 'O turno de ' || interno.dia_hora(t.inicio) || ' foi cancelado.' || case when p_motivo <> '' then ' Motivo: ' || interno.texto(p_motivo, 200) else '' end, 'turno', t.id::text); end $$;
create function emp_cancelar_vaga(p_vaga uuid, p_motivo text default '') returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare v vagas; x uuid; begin
  select * into v from vagas where id = p_vaga; perform membro(v.empresa_id, '{dono,gerente}', v.loja_id); perform 1 from empresas where id = v.empresa_id for update; perform 1 from vagas where id = v.id for update;
  if v.inicio <= now() then perform erro('Esta vaga já começou. Cancele turno por turno, se precisar.'); end if;
  update vagas set situacao = 'cancelada' where id = v.id;
  for x in select id from turnos where vaga_id = v.id and situacao in ('pedido','convite','confirmado') order by id loop perform cancelar_turno_empresa(x, coalesce(p_motivo, '')); end loop;
  perform encerrar_banner(b) from banners b where b.vaga_id = v.id and b.situacao = 'em_analise'; perform audita('vaga cancelada', v.id::text); end $$;
create function interno.encerrar_banner(b public.banners) returns void language plpgsql as $$ begin
  update public.banners set situacao = 'recusado', motivo = 'Vaga cancelada' where id = b.id and situacao = 'em_analise';
  if found then perform interno.mover(b.empresa_id, 'banner_devolvido', b.valor, -b.valor, 'Banner não aprovado: valor devolvido', null, b.id); end if; end $$;

create function emp_turnos(p_empresa uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare m membros := membro(p_empresa, '{dono,gerente,financeiro}'); begin
  return (select coalesce(jsonb_agg(turno_json(t, 'E') order by t.inicio desc, t.criado_em), '[]') from (select t.* from turnos t join vagas v on v.id = t.vaga_id where t.empresa_id = p_empresa and (m.loja_id is null or v.loja_id = m.loja_id) order by t.inicio desc limit 400) t); end $$;
create function emp_decidir(p_turno uuid, p_aprova boolean) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, 'E'); begin
  if t.situacao <> 'pedido' then perform erro('Este pedido já foi respondido.'); end if;
  if p_aprova then perform confirmar(t.id); perform notificar(t.trabalhador_id, 'turno', 'Turno confirmado', 'Você foi aprovado para ' || dia_hora(t.inicio) || '.', 'turno', t.id::text);
  else update turnos set situacao = 'recusado', atualizado_em = now() where id = t.id and situacao = 'pedido'; perform notificar(t.trabalhador_id, 'turno', 'Pedido não aprovado', 'A empresa escolheu outra pessoa para ' || dia_hora(t.inicio) || '.', 'turno', t.id::text); end if; end $$;

-- Confere o código do profissional. Erro não desfaz a contagem de tentativas, por isso devolve ok=false.
create function emp_iniciar(p_turno uuid, p_codigo text) returns jsonb language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, 'E'); begin
  select * into t from turnos where id = p_turno for update; if t.situacao <> 'confirmado' then perform erro('Este turno não está aguardando início.'); end if;
  if now() < t.inicio - interval '1 hour' then perform erro('O turno pode ser iniciado a partir de 1 hora antes do horário.'); end if;
  if now() > t.fim then perform erro('O horário deste turno já terminou. Relate um problema.'); end if;
  if t.tentativas >= 5 and t.tentativa_em > now() - interval '15 minutes' then return jsonb_build_object('ok', false, 'mensagem', 'Muitas tentativas. Espere 15 minutos.'); end if;
  if btrim(coalesce(p_codigo, '')) <> t.cod_trab then
    update turnos set tentativas = case when tentativa_em < now() - interval '15 minutes' then 1 else tentativas + 1 end, tentativa_em = now() where id = t.id;
    return jsonb_build_object('ok', false, 'mensagem', 'Código não confere. Não libere a entrada.'); end if;
  update turnos set situacao = 'em_turno', inicio_em = now(), chegada_em = coalesce(chegada_em, now()), atualizado_em = now() where id = t.id;
  perform notificar(t.trabalhador_id, 'turno', 'Turno iniciado', 'Sua entrada foi registrada. Bom trabalho!', 'turno', t.id::text); return jsonb_build_object('ok', true); end $$;
create function emp_concluir(p_turno uuid) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, 'E'); begin perform concluir(t.id, false); perform audita('turno concluído', t.id::text); end $$;
create function emp_cancelar_turno(p_turno uuid, p_motivo text) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare t turnos := meu_turno(p_turno, 'E'); begin
  if btrim(coalesce(p_motivo, '')) = '' then perform erro('Conte o motivo do cancelamento.'); end if;
  if t.chegada_em is not null then perform erro('O profissional já chegou. Relate um problema para a equipe analisar.'); end if;
  if now() >= t.inicio then perform erro('O horário já começou. Relate um problema para a equipe analisar.'); end if;
  perform 1 from empresas where id = t.empresa_id for update; perform cancelar_turno_empresa(t.id, p_motivo); end $$;

create function emp_convidar(p_vaga uuid, p_trabalhador uuid) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare v vagas; m text; x uuid; ja boolean; begin
  select * into v from vagas where id = p_vaga; perform membro(v.empresa_id, '{dono,gerente}', v.loja_id);
  ja := exists (select 1 from turnos where empresa_id = v.empresa_id and trabalhador_id = p_trabalhador and situacao in ('concluido','resolvido'));
  if not ja and not pro_disponivel(p_trabalhador, v.id) then perform erro('Você só pode convidar quem já trabalhou com a sua empresa ou, em vaga só Pro, um profissional Pro da região.'); end if;
  if exists (select 1 from turnos where vaga_id = v.id and trabalhador_id = p_trabalhador and situacao in ('pedido','convite','confirmado','em_turno','em_analise','concluido','resolvido')) then perform erro('Esta pessoa já está nesta vaga.'); end if;
  if exists (select 1 from turnos where vaga_id = v.id and trabalhador_id = p_trabalhador and situacao = 'recusado') then perform erro('Esta pessoa não pode nesta data.'); end if;
  m := impedimento(p_trabalhador, v.id); if m is not null then perform erro(case when m like 'Você já atingiu%' then 'Esta pessoa já atingiu o limite do mês com a sua empresa.' when m like 'Você já tem%' then 'Esta pessoa já tem turno neste horário.' else m end); end if;
  insert into turnos (vaga_id, empresa_id, trabalhador_id, inicio, fim, situacao, valor, taxa_pct, adicional) values (v.id, v.empresa_id, p_trabalhador, v.inicio, v.fim, 'convite', v.valor, taxa_para(p_trabalhador, v.taxa_pct), v.adicional) returning id into x;
  perform notificar(p_trabalhador, 'convite', case when ja then 'A empresa chamou você de novo' else 'Uma empresa chamou você por ser Pro' end, (select nome_fantasia from empresas where id = v.empresa_id) || ' quer você em ' || dia_hora(v.inicio) || '.', 'turno', x::text); end $$;
-- Profissionais Pro da região para uma vaga só Pro: só o primeiro nome, foto, nota e número de turnos.
create function emp_pro_perto(p_vaga uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare v vagas; begin
  select * into v from vagas where id = p_vaga; perform membro(v.empresa_id, '{dono,gerente}', v.loja_id);
  if not v.so_pro then perform erro('Esta lista vale apenas para vagas só Pro.'); end if;
  return (select coalesce(jsonb_agg(j), '[]') from (select jsonb_build_object('id', t.id, 'nome', split_part(t.nome, ' ', 1), 'foto_path', t.foto_path, 'nota', n.nota, 'avaliacoes', n.qtd,
      'turnos', (select count(*) from turnos x where x.trabalhador_id = t.id and x.situacao in ('concluido','resolvido'))) j
    from trabalhadores t join lojas l on l.id = v.loja_id left join lateral nota_trab(t.id) n on true
    where t.situacao = 'aprovado' and pro_disponivel(t.id, v.id) and not exists (select 1 from turnos x where x.vaga_id = v.id and x.trabalhador_id = t.id and x.situacao <> 'expirado')
    order by km(t.base_lat, t.base_lng, l.lat, l.lng) limit 30) y); end $$;

create function emp_favoritar(p_empresa uuid, p_trabalhador uuid, p_on boolean) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$ begin
  perform membro(p_empresa, '{dono,gerente}'); if p_on then if not exists (select 1 from turnos where empresa_id = p_empresa and trabalhador_id = p_trabalhador) then perform erro('Profissional não encontrado.'); end if; insert into fav_trabalhadores values (p_empresa, p_trabalhador) on conflict do nothing; else delete from fav_trabalhadores where empresa_id = p_empresa and trabalhador_id = p_trabalhador; end if; end $$;
-- Quem já trabalhou aqui (favoritos primeiro)
create function emp_equipe(p_empresa uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform membro(p_empresa, '{dono,gerente}');
  return (select coalesce(jsonb_agg(j order by (j->>'favorito')::boolean desc, j->>'nome'), '[]') from (select trab_publico(x.trabalhador_id, p_empresa) || jsonb_build_object('turnos_aqui', x.n, 'ultimo', x.u, 'funcoes', x.f) j
    from (select t.trabalhador_id, count(*) n, max(t.inicio) u, (select jsonb_agg(distinct c.nome) from turnos y join vagas v on v.id = y.vaga_id join categorias c on c.id = v.categoria_id where y.trabalhador_id = t.trabalhador_id and y.empresa_id = p_empresa and y.situacao in ('concluido','resolvido')) f
      from turnos t join trabalhadores w on w.id = t.trabalhador_id where t.empresa_id = p_empresa and t.situacao in ('concluido','resolvido') and w.excluido_em is null group by t.trabalhador_id) x) z); end $$;

create function emp_financeiro(p_empresa uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform membro(p_empresa, '{dono,financeiro}');
  return (select jsonb_build_object('disponivel', s.disponivel, 'reservado', s.reservado, 'modo', (cfg()).pagamentos_modo,
    'pago_profissionais', (select coalesce(sum(r.liquido), 0) from repasses r join turnos t on t.id = r.turno_id where t.empresa_id = p_empresa), 'taxas', (select coalesce(sum(r.taxa), 0) from repasses r join turnos t on t.id = r.turno_id where t.empresa_id = p_empresa), 'banners', (select coalesce(-sum(reservado), 0) from carteira_mov where empresa_id = p_empresa and tipo = 'banner'), 'adicionais', (select coalesce(-sum(reservado), 0) from carteira_mov where empresa_id = p_empresa and tipo = 'adicional_pro'),
    'depositos_pendentes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'valor', valor, 'modo', modo, 'pix_copia_cola', pix_copia_cola, 'criado_em', criado_em) order by criado_em desc), '[]') from depositos where empresa_id = p_empresa and situacao = 'pendente'),
    'extrato', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'descricao', m.descricao, 'disponivel', m.disponivel, 'reservado', m.reservado, 'criado_em', m.criado_em, 'turno_id', m.turno_id, 'profissional', w.nome, 'categoria', c.nome, 'taxa', case when m.tipo = 'pagamento' then r.taxa end, 'liquido', case when m.tipo = 'pagamento' then r.liquido end) order by m.id desc), '[]')
      from (select * from carteira_mov where empresa_id = p_empresa order by id desc limit 200) m left join turnos t on t.id = m.turno_id left join trabalhadores w on w.id = t.trabalhador_id left join vagas v on v.id = t.vaga_id left join categorias c on c.id = v.categoria_id left join repasses r on r.turno_id = m.turno_id)) from saldo(p_empresa) s); end $$;
create function emp_saldo(p_empresa uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform membro(p_empresa, '{dono,gerente,financeiro}'); return (select to_jsonb(s) from saldo(p_empresa) s); end $$;

create function emp_depositar(p_empresa uuid, p_valor int) returns uuid language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare md text := (cfg()).pagamentos_modo; i uuid; begin perform membro(p_empresa, '{dono,financeiro}');
  if md = 'desligado' then perform erro('Os depósitos ainda não foram ativados nesta plataforma.'); end if;
  if p_valor is null or p_valor not between 1000 and 5000000 then perform erro('Deposite de R$ 10,00 a R$ 50.000,00.'); end if;
  if (select count(*) from depositos where empresa_id = p_empresa and situacao = 'pendente') >= 5 then perform erro('Você já tem depósitos aguardando pagamento.'); end if;
  insert into depositos (empresa_id, valor, modo, criado_por) values (p_empresa, p_valor, md, eu()) returning id into i; return i; end $$;
-- Chamada pelo aviso da instituição de pagamento (service_role). Repetir o aviso não credita duas vezes.
create function confirmar_deposito(p_deposito uuid, p_referencia text default null) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare d depositos; begin select * into d from depositos where id = p_deposito for update; if d.id is null then perform erro('Depósito não encontrado.'); end if; if d.situacao = 'confirmado' then return; end if; if d.situacao = 'cancelado' then perform erro('Depósito cancelado.'); end if;
  update depositos set situacao = 'confirmado', confirmado_em = now(), referencia = coalesce(p_referencia, referencia) where id = d.id; perform mover(d.empresa_id, 'deposito', d.valor, 0, case when d.modo = 'simulado' then 'Depósito simulado' else 'Depósito via Pix' end); end $$;
create function emp_deposito_simular(p_deposito uuid) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare d depositos; begin select * into d from depositos where id = p_deposito; perform membro(d.empresa_id, '{dono,financeiro}'); if (cfg()).pagamentos_modo <> 'simulado' or d.modo <> 'simulado' then perform erro('Só depósitos simulados podem ser confirmados aqui.'); end if; perform confirmar_deposito(d.id); end $$;
create function emp_deposito_cancelar(p_deposito uuid) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare d depositos; begin select * into d from depositos where id = p_deposito; perform membro(d.empresa_id, '{dono,financeiro}'); if d.modo = 'real' then perform erro('Um Pix já gerado expira sozinho.'); end if; update depositos set situacao = 'cancelado' where id = d.id and situacao = 'pendente'; end $$;

create function emp_banners(p_empresa uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform membro(p_empresa, '{dono,gerente,financeiro}');
  return (select coalesce(jsonb_agg(to_jsonb(b) || jsonb_build_object('categoria', c.nome, 'categoria_id', c.id, 'vaga_inicio', v.inicio, 'no_ar', b.situacao = 'aprovado' and now() between b.inicio and b.fim and v.situacao = 'aberta' and v.inicio > now()) order by b.criado_em desc), '[]') from banners b join vagas v on v.id = b.vaga_id join categorias c on c.id = v.categoria_id where b.empresa_id = p_empresa); end $$;
create function emp_criar_banner(p_vaga uuid, p_tamanho text, p_dias int) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare v vagas; begin select * into v from vagas where id = p_vaga; perform membro(v.empresa_id, '{dono,gerente}', v.loja_id); perform 1 from empresas where id = v.empresa_id for update; perform criar_banner(v, p_tamanho, p_dias); end $$;

create function emp_avaliacoes(p_empresa uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform membro(p_empresa, '{dono,gerente,financeiro}'); return jsonb_build_object(
  'nota', (select nota from nota_empresa(p_empresa)), 'total', (select qtd from nota_empresa(p_empresa)), 'distribuicao', (select jsonb_object_agg(e, (select count(*) from avaliacoes where empresa_id = p_empresa and autor = 'T' and estrelas = e)) from generate_series(1, 5) e),
  'tags_boas', (select coalesce(jsonb_object_agg(x, n), '{}') from (select x, count(*) n from avaliacoes a, unnest(a.tags) x where a.empresa_id = p_empresa and a.autor = 'T' and a.estrelas >= 4 group by x) z), 'tags_ruins', (select coalesce(jsonb_object_agg(x, n), '{}') from (select x, count(*) n from avaliacoes a, unnest(a.tags) x where a.empresa_id = p_empresa and a.autor = 'T' and a.estrelas < 4 group by x) z),
  'recebidas', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nome', split_part(t.nome, ' ', 1), 'estrelas', a.estrelas, 'tags', a.tags, 'comentario', a.comentario, 'resposta', a.resposta, 'criado_em', a.criado_em) order by a.criado_em desc), '[]') from avaliacoes a join trabalhadores t on t.id = a.trabalhador_id where a.empresa_id = p_empresa and a.autor = 'T'),
  'feitas', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nome', t.nome, 'estrelas', a.estrelas, 'comentario', a.comentario, 'criado_em', a.criado_em) order by a.criado_em desc), '[]') from avaliacoes a join trabalhadores t on t.id = a.trabalhador_id where a.empresa_id = p_empresa and a.autor = 'E')); end $$;
create function emp_responder_avaliacao(p_id uuid, p_texto text) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare a avaliacoes; begin select * into a from avaliacoes where id = p_id and autor = 'T'; perform membro(a.empresa_id, '{dono,gerente}'); update avaliacoes set resposta = texto(p_texto, 500) where id = a.id; end $$;

create function emp_desempenho(p_empresa uuid) returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$
declare m membros := membro(p_empresa, '{dono,gerente,financeiro}'); de timestamptz := now() - interval '56 days'; begin return (with v as (select * from vagas where empresa_id = p_empresa and (m.loja_id is null or loja_id = m.loja_id)), t as (select t.*, v.loja_id, v.categoria_id from turnos t join v on v.id = t.vaga_id),
   feitos as (select * from t where situacao in ('concluido','resolvido')) select jsonb_build_object(
  'preenchidos', (select count(*) from feitos where inicio > de), 'postos', (select coalesce(sum(total), 0) from v where inicio between de and now() and situacao <> 'cancelada'), 'ocupados', (select count(*) from t where inicio between de and now() and situacao in ('concluido','resolvido','em_turno','em_analise','confirmado')),
  'faltas', (select count(*) from t where inicio > de and situacao = 'falta'), 'custo_medio', (select round(avg(valor))::int from feitos where inicio > de), 'resposta_min', (select round(avg(extract(epoch from atualizado_em - criado_em) / 60))::int from t where situacao = 'recusado' and criado_em > de),
  'pedidos', (select count(*) from t where criado_em > de and situacao <> 'convite'), 'aprovados', (select count(*) from t where criado_em > de and cod_trab is not null), 'compareceram', (select count(*) from t where criado_em > de and inicio_em is not null),
  'semanas', (select jsonb_agg(jsonb_build_object('inicio', s::date, 'turnos', (select count(*) from feitos where local(inicio) >= s and local(inicio) < s + interval '7 days'), 'anterior', (select count(*) from feitos where local(inicio) >= s - interval '56 days' and local(inicio) < s - interval '49 days')) order by s) from generate_series(date_trunc('week', local(now())) - interval '49 days', date_trunc('week', local(now())), interval '7 days') s),
  'dias', (select jsonb_agg((select count(*) from feitos where extract(isodow from local(inicio)) = d and inicio > de) order by d) from generate_series(1, 7) d),
  'funcoes', (select coalesce(jsonb_agg(jsonb_build_object('nome', c.nome, 'n', x.n) order by x.n desc), '[]') from (select categoria_id, count(*) n from feitos where inicio > de group by 1) x join categorias c on c.id = x.categoria_id),
  'lojas', (select coalesce(jsonb_agg(jsonb_build_object('nome', l.nome, 'n', x.n, 'horas', x.h) order by x.n desc), '[]') from (select loja_id, count(*) n, round(sum(extract(epoch from fim - inicio) / 3600)) h from feitos where inicio > de group by 1) x join lojas l on l.id = x.loja_id))); end $$;

-- ===== Equipe Vrau =====
create function adm_painel() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform exige_admin(); return jsonb_build_object(
  'trabalhadores_analise', (select count(*) from trabalhadores where situacao = 'em_analise'), 'empresas_analise', (select count(*) from empresas where situacao = 'em_analise'), 'documentos_analise', (select count(*) from documentos d join trabalhadores t on t.id = d.trabalhador_id where d.situacao = 'em_analise' and t.situacao = 'aprovado'),
  'banners_analise', (select count(*) from banners where situacao = 'em_analise'), 'ocorrencias', (select count(*) from ocorrencias where situacao = 'aberta'), 'chamados', (select count(*) from chamados where resposta = '' or resolveu = false),
  'trabalhadores', (select count(*) from trabalhadores where situacao = 'aprovado'), 'empresas', (select count(*) from empresas where situacao = 'aprovada'), 'vagas_abertas', (select count(*) from vagas where situacao = 'aberta' and inicio > now()), 'turnos_mes', (select count(*) from turnos where situacao in ('concluido','resolvido') and mes(inicio) = mes(now())), 'taxas_mes', (select coalesce(sum(taxa), 0) from repasses where mes(criado_em) = mes(now())), 'adicionais_mes', (select coalesce(-sum(reservado), 0) from carteira_mov where tipo = 'adicional_pro' and mes(criado_em) = mes(now()))); end $$;
create function adm_cadastros(p_tipo text, p_situacao text default null, p_q text default '') returns jsonb language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare q text := '%' || sem_acento(texto(p_q, 60)) || '%'; begin perform exige_admin(); perform audita('consultou cadastros', p_tipo, jsonb_build_object('busca', p_q));
  if p_tipo = 'trabalhador' then return (select coalesce(jsonb_agg(to_jsonb(t) - 'chave_pix' - 'contato_nome' - 'contato_fone' - 'base_lat' - 'base_lng' || jsonb_build_object('nota', (select nota from nota_trab(t.id)), 'email', (select email from auth.users a where a.id = t.id), 'documentos', (select coalesce(jsonb_agg(to_jsonb(d)), '[]') from documentos d where d.trabalhador_id = t.id)) order by t.criado_em), '[]') from (select * from trabalhadores where excluido_em is null and (p_situacao is null or situacao = p_situacao or (p_situacao = 'em_analise' and situacao = 'aprovado' and exists (select 1 from documentos d where d.trabalhador_id = trabalhadores.id and d.situacao = 'em_analise'))) and sem_acento(nome || ' ' || coalesce(cpf, '')) like q limit 200) t); end if;
  return (select coalesce(jsonb_agg(to_jsonb(e) || jsonb_build_object('nota', (select nota from nota_empresa(e.id)), 'lojas', (select jsonb_agg(to_jsonb(l)) from lojas l where l.empresa_id = e.id), 'donos', (select jsonb_agg(email) from membros m where m.empresa_id = e.id and papel = 'dono'), 'documentos', (select coalesce(jsonb_agg(to_jsonb(d)), '[]') from documentos d where d.empresa_id = e.id)) order by e.criado_em), '[]') from (select * from empresas where excluido_em is null and (p_situacao is null or situacao = p_situacao) and sem_acento(nome_fantasia || ' ' || razao_social || ' ' || cnpj) like q limit 200) e); end $$;
create function adm_decidir_documento(p_id uuid, p_ok boolean, p_motivo text default '') returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare d documentos; begin perform exige_admin(); if not p_ok and texto(p_motivo, 300) = '' then perform erro('Explique o motivo para a pessoa corrigir.'); end if;
  update documentos set situacao = case when p_ok then 'aprovado' else 'recusado' end, motivo = case when p_ok then '' else texto(p_motivo, 300) end where id = p_id returning * into d; if d.id is null then perform erro('Documento não encontrado.'); end if;
  if d.trabalhador_id is not null then perform notificar(d.trabalhador_id, 'cadastro', case when p_ok then 'Documento aprovado' else 'Documento recusado' end, case when p_ok then 'Seu documento foi conferido.' else texto(p_motivo, 300) end, 'cadastro');
  elsif not p_ok then perform notificar_empresa(d.empresa_id, null, 'cadastro', 'Documento recusado', texto(p_motivo, 300), 'config'); end if;
  perform audita(case when p_ok then 'documento aprovado' else 'documento recusado' end, p_id::text, jsonb_build_object('motivo', p_motivo)); end $$;
create function adm_decidir_cadastro(p_tipo text, p_id uuid, p_situacao text, p_motivo text default '') returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$ begin perform exige_admin();
  if p_situacao not like 'aprovad%' and texto(p_motivo, 300) = '' then perform erro('Explique o motivo.'); end if;
  if p_tipo = 'trabalhador' then if p_situacao not in ('aprovado','recusado','bloqueado') then perform erro('Situação inválida.'); end if;
    if p_situacao = 'aprovado' then if (select count(*) from documentos where trabalhador_id = p_id and tipo in ('identidade','selfie') and situacao <> 'recusado') < 2 then perform erro('Faltam documento com foto e selfie válidos.'); end if; update documentos set situacao = 'aprovado', motivo = '' where trabalhador_id = p_id and tipo in ('identidade','selfie'); end if;
    update trabalhadores set situacao = p_situacao, motivo = case when p_situacao = 'aprovado' then '' else texto(p_motivo, 300) end where id = p_id and excluido_em is null;
    perform notificar(p_id, 'cadastro', case p_situacao when 'aprovado' then 'Cadastro aprovado' when 'recusado' then 'Corrija seu cadastro' else 'Cadastro bloqueado' end, case when p_situacao = 'aprovado' then 'Você já pode pedir vagas.' else texto(p_motivo, 300) end, 'cadastro');
  elsif p_tipo = 'empresa' then if p_situacao not in ('aprovada','recusada','bloqueada') then perform erro('Situação inválida.'); end if;
    if p_situacao = 'aprovada' then update documentos set situacao = 'aprovado', motivo = '' where empresa_id = p_id and situacao = 'em_analise'; end if;
    update empresas set situacao = p_situacao, motivo = case when p_situacao = 'aprovada' then '' else texto(p_motivo, 300) end where id = p_id and excluido_em is null;
    perform notificar_empresa(p_id, null, 'cadastro', case p_situacao when 'aprovada' then 'Empresa aprovada' when 'recusada' then 'Cadastro recusado' else 'Empresa bloqueada' end, case when p_situacao = 'aprovada' then 'Você já pode publicar vagas.' else texto(p_motivo, 300) end, 'config');
  else perform erro('Tipo inválido.'); end if; perform audita('cadastro ' || p_situacao, p_id::text, jsonb_build_object('tipo', p_tipo, 'motivo', p_motivo)); end $$;
create function adm_banners() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform exige_admin(); return (select coalesce(jsonb_agg(to_jsonb(b) || jsonb_build_object('empresa', e.nome_fantasia, 'categoria', c.nome, 'categoria_id', c.id, 'vaga_inicio', v.inicio, 'liquido', liquido(v.valor, taxa_da_vaga(v))) order by (b.situacao = 'em_analise') desc, b.criado_em desc), '[]') from (select * from banners order by criado_em desc limit 200) b join empresas e on e.id = b.empresa_id join vagas v on v.id = b.vaga_id join categorias c on c.id = v.categoria_id); end $$;
create function adm_decidir_banner(p_id uuid, p_ok boolean, p_motivo text default '') returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare b banners; begin perform exige_admin(); select * into b from banners where id = p_id; perform 1 from empresas where id = b.empresa_id for update; select * into b from banners where id = p_id for update; if b.situacao is distinct from 'em_analise' then perform erro('Este banner já foi analisado.'); end if;
  if p_ok then update banners set situacao = 'aprovado', inicio = now(), fim = now() + make_interval(days => b.dias) where id = b.id; perform mover(b.empresa_id, 'banner', 0, -b.valor, 'Banner ' || b.tamanho || ', ' || b.dias || ' dia(s)', null, b.id);
  else update banners set situacao = 'recusado', motivo = texto(p_motivo, 300) where id = b.id; perform mover(b.empresa_id, 'banner_devolvido', b.valor, -b.valor, 'Banner não aprovado: valor devolvido', null, b.id); end if;
  perform notificar_empresa(b.empresa_id, null, 'banner', case when p_ok then 'Banner no ar' else 'Banner não aprovado' end, case when p_ok then b.titulo else coalesce(nullif(texto(p_motivo, 300), ''), 'O valor voltou para o seu saldo.') end, 'banners'); perform audita(case when p_ok then 'banner aprovado' else 'banner recusado' end, p_id::text); end $$;
create function adm_ocorrencias() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform exige_admin(); return (select coalesce(jsonb_agg(to_jsonb(o) || jsonb_build_object('titulo', k.titulo, 'grave', k.grave, 'sugerido', k.sugerido, 'situacao_turno', t.situacao, 'valor', t.valor, 'adicional', t.adicional, 'liquido', liquido(t.valor, t.taxa_pct), 'inicio', t.inicio, 'fim', t.fim, 'chegada_em', t.chegada_em, 'chegada_dist_m', t.chegada_dist_m, 'inicio_em', t.inicio_em, 'saida_em', t.saida_em, 'trabalhador', w.nome, 'empresa', e.nome_fantasia, 'categoria', c.nome, 'mensagens', (select coalesce(jsonb_agg(jsonb_build_object('autor', autor, 'texto', texto, 'criado_em', criado_em) order by id), '[]') from mensagens m where m.turno_id = t.id)) order by (o.situacao = 'aberta') desc, k.grave desc, o.criado_em), '[]')
  from (select * from ocorrencias order by criado_em desc limit 200) o join casos_ocorrencia k on k.lado = o.aberta_por and k.id = o.caso join turnos t on t.id = o.turno_id join trabalhadores w on w.id = t.trabalhador_id join empresas e on e.id = t.empresa_id join vagas v on v.id = t.vaga_id join categorias c on c.id = v.categoria_id); end $$;
create function adm_decidir_ocorrencia(p_id uuid, p_pct int, p_decisao text) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$ begin perform exige_admin();
  if p_pct is null or p_pct not between 0 and 100 then perform erro('Informe de 0 a 100% da diária.'); end if; if length(btrim(coalesce(p_decisao, ''))) < 10 then perform erro('Explique a decisão para os dois lados.'); end if;
  perform resolver_ocorrencia(p_id, p_pct, texto(p_decisao, 1000), false); perform audita('ocorrência decidida', p_id::text, jsonb_build_object('pct', p_pct, 'decisao', p_decisao)); end $$;
create function adm_chamados() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform exige_admin(); return (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('email', (select email from auth.users a where a.id = c.usuario_id), 'nome', coalesce((select nome_fantasia from empresas where id = c.empresa_id), (select nome from trabalhadores where id = c.usuario_id))) order by (c.resposta = '' or c.resolveu is false) desc, c.criado_em), '[]') from (select * from chamados order by criado_em desc limit 200) c); end $$;
create function adm_responder_chamado(p_id uuid, p_texto text) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$
declare c chamados; begin perform exige_admin(); if texto(p_texto, 2000) = '' then perform erro('Escreva a resposta.'); end if; update chamados set resposta = texto(p_texto, 2000), resolveu = null, respondido_em = now() where id = p_id returning * into c; perform notificar(c.usuario_id, 'ajuda', 'A equipe Vrau respondeu', left(texto(p_texto, 2000), 120), 'ajuda'); perform audita('chamado respondido', p_id::text); end $$;
create function adm_config() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform exige_admin(); return jsonb_build_object('config', (select to_jsonb(c) from config c), 'categorias', (select jsonb_agg(to_jsonb(c) order by ordem) from categorias c)); end $$;
create function adm_config_salvar(p jsonb) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$ begin perform exige_admin();
  if p->>'pagamentos_modo' = 'real' then perform erro('O modo real só pode ser ligado depois de integrar a instituição de pagamento.'); end if;
  update config set taxa_pct = coalesce((p->>'taxa_pct')::numeric, taxa_pct), taxa_pro_pct = coalesce((p->>'taxa_pro_pct')::numeric, taxa_pro_pct), adicional_pro = coalesce((p->>'adicional_pro')::int, adicional_pro), pro_min_turnos = coalesce((p->>'pro_min_turnos')::int, pro_min_turnos), pro_min_nota = coalesce((p->>'pro_min_nota')::numeric, pro_min_nota), pro_dias_sem_falta = coalesce((p->>'pro_dias_sem_falta')::int, pro_dias_sem_falta), valor_hora_min = coalesce((p->>'valor_hora_min')::int, valor_hora_min), limite_turnos_mes = coalesce((p->>'limite_turnos_mes')::int, limite_turnos_mes), horas_cancel_tardio = coalesce((p->>'horas_cancel_tardio')::int, horas_cancel_tardio), minutos_falta = coalesce((p->>'minutos_falta')::int, minutos_falta), raio_checkin_m = coalesce((p->>'raio_checkin_m')::int, raio_checkin_m), horas_confirmar = coalesce((p->>'horas_confirmar')::int, horas_confirmar), banner_pequeno_dia = coalesce((p->>'banner_pequeno_dia')::int, banner_pequeno_dia), banner_grande_dia = coalesce((p->>'banner_grande_dia')::int, banner_grande_dia) where id = 1; perform audita('configuração alterada', 'config', p);
exception when check_violation then perform erro('Algum valor está fora do permitido.'); end $$;
create function adm_categoria_ativa(p_id text, p_on boolean) returns void language plpgsql security definer set search_path = public, interno, pg_temp as $$ begin perform exige_admin(); update categorias set ativa = p_on where id = p_id; perform audita(case when p_on then 'categoria ligada' else 'categoria desligada' end, p_id); end $$;
create function adm_auditoria() returns jsonb language plpgsql stable security definer set search_path = public, interno, pg_temp as $$ begin perform exige_admin(); return (select coalesce(jsonb_agg(to_jsonb(a) order by id desc), '[]') from (select * from auditoria order by id desc limit 300) a); end $$;
-- Usada pelas regras de arquivos
create function pode_ver_arquivo(p_path text) returns boolean language sql stable security definer set search_path = public, interno, pg_temp as $$ select interno.sessao_ok() and p_path not like '%..%' and (p_path like auth.uid() || '/%' or eh_admin()) $$;
