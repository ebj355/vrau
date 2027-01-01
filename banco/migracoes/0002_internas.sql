-- Vrau · funções internas (não acessíveis pela API)
create function interno.erro(p_msg text) returns void language plpgsql as $$ begin raise exception '%', p_msg using errcode = 'P0001'; end $$;
create function interno.meu_email() returns text language sql stable security definer set search_path = '' as $$ select lower(email) from auth.users where id = auth.uid() $$;
-- Quem criou uma senha para o e-mail de outra pessoa não pode usar essa sessão: senha só vale para contas liberadas.
create function interno.sessao_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb->'amr', '[]') @> '[{"method":"password"}]') is not true
    or exists (select 1 from public.contas_com_senha where email = interno.meu_email()) $$;
create function interno.eu() returns uuid language plpgsql stable as $$
declare u uuid := auth.uid(); begin
  if u is null then raise exception 'Entre na sua conta para continuar.' using errcode = 'P0001', hint = 'login'; end if;
  if not interno.sessao_ok() then raise exception 'Entre com o código enviado por e-mail.' using errcode = 'P0001', hint = 'login'; end if;
  return u; end $$;
create function interno.eh_admin() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.admins where email = interno.meu_email()) $$;
create function interno.exige_admin() returns void language plpgsql stable as $$ begin perform interno.eu(); if not interno.eh_admin() then raise exception 'Acesso só para a equipe Vrau.' using errcode = 'P0001'; end if; end $$;
create function interno.cfg() returns public.config language sql stable as $$ select * from public.config where id = 1 $$;
create function interno.audita(p_acao text, p_alvo text, p_dados jsonb default '{}') returns void language sql as $$
  insert into public.auditoria (quem, acao, alvo, dados) values (coalesce(interno.meu_email(), 'sistema'), p_acao, p_alvo, p_dados) $$;
create function interno.taxa(p_valor int, p_pct numeric) returns int language sql immutable as $$ select round(p_valor * p_pct / 100)::int $$;
create function interno.liquido(p_valor int, p_pct numeric) returns int language sql immutable as $$ select p_valor - interno.taxa(p_valor, p_pct) $$;
create function interno.local(p timestamptz) returns timestamp language sql immutable as $$ select p at time zone 'America/Sao_Paulo' $$;
create function interno.mes(p timestamptz) returns date language sql immutable as $$ select date_trunc('month', interno.local(p))::date $$;
create function interno.periodo(p timestamptz) returns text language sql immutable as $$
  select case when extract(hour from interno.local(p)) between 5 and 11 then 'manha' when extract(hour from interno.local(p)) between 12 and 16 then 'tarde' else 'noite' end $$;
create function interno.km(a_lat double precision, a_lng double precision, b_lat double precision, b_lng double precision) returns double precision language sql immutable as $$
  select 12742 * asin(sqrt(least(1, power(sin(radians(b_lat - a_lat) / 2), 2) + cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2)))) $$;
create function interno.sem_acento(p text) returns text language sql immutable as $$ select translate(lower(p), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') $$;
create function interno.codigo() returns text language sql volatile as $$ select lpad(((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 7))::bit(28)::int) % 10000)::text, 4, '0') $$;
create function interno.reais(p int) returns text language sql immutable as $$ select 'R$ ' || replace(replace(replace(to_char(p / 100.0, 'FM999G999G990D00'), ',', '#'), '.', ','), '#', '.') $$;
create function interno.dia_hora(p timestamptz) returns text language sql immutable as $$ select to_char(interno.local(p), 'DD/MM "às" HH24"h"MI') $$;
create function interno.texto(p text, p_max int) returns text language sql immutable as $$ select left(btrim(coalesce(p, '')), p_max) $$;

create function interno.cpf_ok(p text) returns boolean language plpgsql immutable as $$
declare s int; d int; n int; begin
  if p !~ '^\d{11}$' or p ~ '^(\d)\1{10}$' then return false; end if;
  for n in 9..10 loop s := 0;
    for i in 1..n loop s := s + substr(p, i, 1)::int * (n + 2 - i); end loop;
    d := (s * 10) % 11 % 10; if d <> substr(p, n + 1, 1)::int then return false; end if;
  end loop; return true; end $$;
-- Aceita o CNPJ numérico e o alfanumérico (valor do caractere = código ASCII - 48).
create function interno.cnpj_ok(p text) returns boolean language plpgsql immutable as $$
declare s int; d int; n int; w int; begin
  if p !~ '^[0-9A-Z]{12}\d{2}$' or p ~ '^(.)\1{13}$' then return false; end if;
  for n in 12..13 loop s := 0; w := 2;
    for i in reverse n..1 loop s := s + (ascii(substr(p, i, 1)) - 48) * w; w := case when w = 9 then 2 else w + 1 end; end loop;
    d := s % 11; d := case when d < 2 then 0 else 11 - d end; if d <> substr(p, n + 1, 1)::int then return false; end if;
  end loop; return true; end $$;

create function interno.notificar(p_usuario uuid, p_tipo text, p_titulo text, p_texto text, p_destino text default '', p_id text default '') returns void language sql as $$
  insert into public.notificacoes (usuario_id, tipo, titulo, texto, destino, destino_id) select p_usuario, p_tipo, p_titulo, p_texto, p_destino, p_id where p_usuario is not null $$;
create function interno.notificar_empresa(p_empresa uuid, p_loja uuid, p_tipo text, p_titulo text, p_texto text, p_destino text default '', p_id text default '') returns void language sql as $$
  insert into public.notificacoes (usuario_id, tipo, titulo, texto, destino, destino_id, push_em)
  select usuario_id, p_tipo, p_titulo, p_texto, p_destino, p_id, now() from public.membros
  where empresa_id = p_empresa and usuario_id is not null and (papel = 'dono' or (papel = 'gerente' and (loja_id is null or p_loja is null or loja_id = p_loja))) $$;

-- Confere se quem chama é da empresa, tem o papel certo e pode mexer nessa loja.
create function interno.membro(p_empresa uuid, p_papeis text[], p_loja uuid default null) returns public.membros language plpgsql stable as $$
declare m public.membros; begin
  select * into m from public.membros where empresa_id = p_empresa and usuario_id = interno.eu();
  if m.id is null or not (m.papel = any (p_papeis)) then raise exception 'Você não tem acesso a esta área da empresa.' using errcode = 'P0001'; end if;
  if m.loja_id is not null and p_loja is not null and m.loja_id <> p_loja then raise exception 'Seu acesso é só para outra loja.' using errcode = 'P0001'; end if;
  return m; end $$;

create function interno.trab() returns public.trabalhadores language plpgsql stable as $$
declare t public.trabalhadores; begin
  select * into t from public.trabalhadores where id = interno.eu() and excluido_em is null;
  if t.id is null then raise exception 'Complete seu cadastro primeiro.' using errcode = 'P0001', hint = 'cadastro'; end if; return t; end $$;

create function interno.saldo(p_empresa uuid) returns table (disponivel bigint, reservado bigint) language sql stable as $$
  select coalesce(sum(m.disponivel), 0), coalesce(sum(m.reservado), 0) from public.carteira_mov m where m.empresa_id = p_empresa $$;
-- Toda mudança de dinheiro passa aqui, com a linha da empresa travada (sem gasto duplo).
create function interno.mover(p_empresa uuid, p_tipo text, p_disp int, p_res int, p_desc text, p_turno uuid default null, p_banner uuid default null) returns void language plpgsql as $$
declare d bigint; r bigint; begin
  perform 1 from public.empresas where id = p_empresa for update;
  select disponivel, reservado into d, r from interno.saldo(p_empresa);
  if d + p_disp < 0 then raise exception 'Saldo insuficiente. Faça um depósito para continuar.' using errcode = 'P0001', hint = 'saldo'; end if;
  if r + p_res < 0 then raise exception 'Reserva inconsistente.' using errcode = 'P0001'; end if;
  insert into public.carteira_mov (empresa_id, tipo, disponivel, reservado, turno_id, banner_id, descricao) values (p_empresa, p_tipo, p_disp, p_res, p_turno, p_banner, p_desc);
end $$;

create function interno.ocupadas(p_vaga uuid) returns int language sql stable as $$
  select count(*)::int from public.turnos where vaga_id = p_vaga and situacao in ('confirmado','em_turno','em_analise','concluido','resolvido') $$;
create function interno.usados_no_mes(p_trab uuid, p_empresa uuid, p_quando timestamptz) returns int language sql stable as $$
  select count(*)::int from public.turnos where trabalhador_id = p_trab and empresa_id = p_empresa and situacao in ('confirmado','em_turno','em_analise','concluido','resolvido') and interno.mes(inicio) = interno.mes(p_quando) $$;
create function interno.nota_empresa(p uuid) returns table (nota numeric, qtd int) language sql stable as $$
  select round(avg(estrelas), 1), count(*)::int from public.avaliacoes where empresa_id = p and autor = 'T' $$;
create function interno.nota_trab(p uuid) returns table (nota numeric, qtd int) language sql stable as $$
  select round(avg(estrelas), 1), count(*)::int from public.avaliacoes where trabalhador_id = p and autor = 'E' $$;

-- Problema relatado pela empresa e decidido (pela equipe ou por acordo) sem nada a pagar ao profissional.
create function interno.problema_recente(p_trab uuid, p_dias int) returns boolean language sql stable as $$
  select exists (select 1 from public.ocorrencias o join public.turnos t on t.id = o.turno_id
    where t.trabalhador_id = p_trab and o.aberta_por = 'E' and o.situacao = 'resolvida' and o.pct = 0 and o.resolvida_em > now() - make_interval(days => p_dias)) $$;
create function interno.eh_pro(p_trab uuid) returns boolean language sql stable as $$
  select coalesce((select t.situacao = 'aprovado' and t.excluido_em is null
    and (select count(*) from public.turnos x where x.trabalhador_id = t.id and (x.situacao = 'concluido' or (x.situacao = 'resolvido' and exists (select 1 from public.repasses r where r.turno_id = x.id)))) >= k.pro_min_turnos
    and coalesce((select n.nota from interno.nota_trab(t.id) n), 0) >= k.pro_min_nota
    and not interno.problema_recente(t.id, k.pro_dias_sem_falta)
    and not exists (select 1 from public.turnos x where x.trabalhador_id = t.id and x.situacao = 'falta' and x.inicio > now() - make_interval(days => k.pro_dias_sem_falta) and not exists (select 1 from public.repasses r where r.turno_id = x.id))
  from public.trabalhadores t, public.config k where t.id = p_trab and k.id = 1), false) $$;
-- A taxa do profissional Pro nunca é maior que a da vaga.
create function interno.taxa_para(p_trab uuid, p_pct numeric) returns numeric language sql stable as $$
  select case when interno.eh_pro(p_trab) then least(p_pct, (select taxa_pro_pct from public.config where id = 1)) else p_pct end $$;
-- Quem a empresa pode chamar direto numa vaga só Pro: Pro, perto, com avisos de vagas ligados e sem impedimento.
create function interno.pro_disponivel(p_trab uuid, p_vaga uuid) returns boolean language plpgsql stable as $$ begin
  return exists (select 1 from public.vagas v join public.lojas l on l.id = v.loja_id join public.trabalhadores t on t.id = p_trab
    where v.id = p_vaga and v.so_pro and t.excluido_em is null and t.base_lat is not null and (t.notif->>'vagas')::boolean and interno.km(t.base_lat, t.base_lng, l.lat, l.lng) <= t.raio_km)
    and interno.eh_pro(p_trab) and interno.impedimento(p_trab, p_vaga) is null; end $$;

create function interno.banner_ativo(p_vaga uuid) returns public.banners language sql stable as $$
  select b.* from public.banners b where b.vaga_id = p_vaga and b.situacao = 'aprovado' and now() between b.inicio and b.fim order by b.tamanho limit 1 $$;

-- Vaga só Pro vale sempre a taxa Pro, para quem quer que esteja olhando (empresa, equipe, banner).
create function interno.taxa_da_vaga(v public.vagas, p_trab uuid default null) returns numeric language sql stable as $$
  select case when v.so_pro then least(v.taxa_pct, (select taxa_pro_pct from public.config where id = 1)) else interno.taxa_para(p_trab, v.taxa_pct) end $$;
create function interno.vaga_json(v public.vagas, p_lat double precision default null, p_lng double precision default null, p_trab uuid default null) returns jsonb language sql stable as $$
  select jsonb_build_object('id', v.id, 'categoria_id', c.id, 'categoria', c.nome, 'empresa_id', e.id, 'empresa', e.nome_fantasia, 'segmento', e.segmento, 'logo_path', e.logo_path,
    'empresa_nota', n.nota, 'empresa_avaliacoes', n.qtd, 'loja_id', l.id, 'loja', l.nome, 'endereco', l.endereco, 'bairro', l.bairro, 'cidade', l.cidade, 'lat', l.lat, 'lng', l.lng,
    'dist_km', case when p_lat is not null then round(interno.km(p_lat, p_lng, l.lat, l.lng)::numeric, 1) end,
    'inicio', v.inicio, 'fim', v.fim, 'periodo', interno.periodo(v.inicio), 'intervalo_min', v.intervalo_min, 'valor', v.valor, 'taxa_pct', tx.pct, 'taxa', interno.taxa(v.valor, tx.pct), 'liquido', interno.liquido(v.valor, tx.pct), 'pro', tx.pct < v.taxa_pct and p_trab is not null and interno.eh_pro(p_trab), 'so_pro', v.so_pro, 'adicional', v.adicional,
    'liquido_hora', round(interno.liquido(v.valor, tx.pct) / greatest(1, (extract(epoch from v.fim - v.inicio) / 60 - v.intervalo_min) / 60.0))::int,
    'total', v.total, 'ocupadas', interno.ocupadas(v.id), 'requisitos', v.requisitos, 'equipamentos', v.equipamentos, 'pede_curriculo', v.pede_curriculo, 'modo', v.modo, 'situacao', v.situacao,
    'banner', b.tamanho, 'banner_id', b.id, 'banner_titulo', b.titulo,
    'favorita', p_trab is not null and exists (select 1 from public.fav_vagas f where f.trabalhador_id = p_trab and f.vaga_id = v.id),
    'ja_trabalhou', p_trab is not null and exists (select 1 from public.turnos t where t.trabalhador_id = p_trab and t.empresa_id = e.id and t.situacao = 'concluido'))
  from public.empresas e join public.lojas l on l.id = v.loja_id join public.categorias c on c.id = v.categoria_id
  cross join lateral (select interno.taxa_da_vaga(v, p_trab) pct) tx left join lateral interno.nota_empresa(e.id) n on true left join lateral interno.banner_ativo(v.id) b on true where e.id = v.empresa_id $$;

-- Por que este trabalhador não pode ficar com esta vaga agora (null = pode).
create function interno.impedimento(p_trab uuid, p_vaga uuid, p_ignora uuid default null) returns text language plpgsql stable as $$
declare t public.trabalhadores; v public.vagas; c public.categorias; e public.empresas; k public.config := interno.cfg(); begin
  select * into t from public.trabalhadores where id = p_trab; select * into v from public.vagas where id = p_vaga;
  select * into c from public.categorias where id = v.categoria_id; select * into e from public.empresas where id = v.empresa_id;
  if t.situacao <> 'aprovado' then return 'Seu cadastro precisa ser aprovado antes de pedir vagas.'; end if;
  if v.situacao = 'cancelada' or e.situacao <> 'aprovada' or not c.ativa then return 'Esta vaga não está mais disponível.'; end if;
  if p_ignora is null and (v.situacao = 'pausada' or not e.recebendo) then return 'Esta vaga não está recebendo pedidos agora.'; end if;
  if p_ignora is null and v.so_pro and not interno.eh_pro(p_trab) then return 'Esta vaga é só para profissionais Pro.'; end if;
  if v.inicio <= now() then return 'O horário desta vaga já começou.'; end if;
  if interno.ocupadas(v.id) >= v.total then return 'Esta vaga já foi preenchida.'; end if;
  if exists (select 1 from public.membros where empresa_id = v.empresa_id and usuario_id = p_trab) then return 'Você faz parte desta empresa e não pode pedir a vaga.'; end if;
  if age(interno.local(v.inicio)::date, t.nascimento) < make_interval(years => c.idade_min) then return 'Este serviço exige idade mínima de ' || c.idade_min || ' anos.'; end if;
  if exists (select 1 from unnest(c.exige_docs) d where not exists (select 1 from public.documentos x where x.trabalhador_id = p_trab and x.tipo = d and x.situacao = 'aprovado')) then
    return 'Para ' || c.nome || ', envie os documentos exigidos em Perfil › Documentos e aguarde a aprovação.'; end if;
  if interno.usados_no_mes(p_trab, v.empresa_id, v.inicio) >= k.limite_turnos_mes then return 'Você já atingiu o limite de ' || k.limite_turnos_mes || ' turnos neste mês com esta empresa.'; end if;
  if exists (select 1 from public.turnos x where x.trabalhador_id = p_trab and x.id is distinct from p_ignora and x.situacao in ('confirmado','em_turno') and x.inicio < v.fim and x.fim > v.inicio) then return 'Você já tem um turno neste horário.'; end if;
  return null; end $$;

-- Confirma um turno: confere tudo de novo e reserva a diária. Ordem das travas: empresa, vaga, trabalhador.
create function interno.confirmar(p_turno uuid) returns void language plpgsql as $$
declare t public.turnos; m text; begin
  select * into t from public.turnos where id = p_turno;
  perform 1 from public.empresas where id = t.empresa_id for update;
  perform 1 from public.vagas where id = t.vaga_id for update;
  perform 1 from public.trabalhadores where id = t.trabalhador_id for update;
  select * into t from public.turnos where id = p_turno for update;
  if t.situacao not in ('pedido','convite') then raise exception 'Este pedido já foi respondido.' using errcode = 'P0001'; end if;
  m := interno.impedimento(t.trabalhador_id, t.vaga_id, t.id); if m is not null then raise exception '%', m using errcode = 'P0001'; end if;
  perform interno.mover(t.empresa_id, 'reserva', -(t.valor + t.adicional), t.valor + t.adicional, case when t.adicional > 0 then 'Diária e adicional Pro reservados' else 'Diária reservada' end, t.id);
  update public.turnos set situacao = 'confirmado', cod_trab = interno.codigo(), cod_emp = interno.codigo(), atualizado_em = now() where id = t.id;
  -- pedidos do trabalhador que chocam com este horário deixam de valer
  update public.turnos set situacao = 'cancelado_trabalhador', cancel_motivo = 'Outro turno confirmado no mesmo horário', atualizado_em = now()
   where trabalhador_id = t.trabalhador_id and id <> t.id and situacao in ('pedido','convite') and inicio < t.fim and fim > t.inicio;
end $$;

-- Paga o profissional a partir da reserva (ou do saldo disponível) e devolve o que sobrar da reserva.
create function interno.pagar(t public.turnos, p_bruto int, p_da_reserva boolean) returns void language plpgsql as $$
declare k public.config := interno.cfg(); tx int := interno.taxa(p_bruto, t.taxa_pct); sobra int; begin
  if p_da_reserva then
    if p_bruto > 0 then perform interno.mover(t.empresa_id, 'pagamento', 0, -p_bruto, 'Diária paga', t.id); end if;
    -- o adicional Pro só é cobrado quando o profissional recebe alguma coisa
    if p_bruto > 0 and t.adicional > 0 then perform interno.mover(t.empresa_id, 'adicional_pro', 0, -t.adicional, 'Adicional Pro', t.id); end if;
    sobra := t.valor - p_bruto + case when p_bruto > 0 then 0 else t.adicional end;
    if sobra > 0 then perform interno.mover(t.empresa_id, 'liberacao', sobra, -sobra, 'Reserva devolvida ao saldo', t.id); end if;
  elsif p_bruto > 0 then perform interno.mover(t.empresa_id, 'pagamento', -p_bruto, 0, 'Pagamento definido pela análise', t.id); end if;
  if p_bruto > 0 then
    insert into public.repasses (turno_id, trabalhador_id, bruto, taxa, liquido, modo, situacao, pago_em)
    values (t.id, t.trabalhador_id, p_bruto, tx, p_bruto - tx, k.pagamentos_modo, case when k.pagamentos_modo = 'simulado' then 'pago' else 'pendente' end, case when k.pagamentos_modo = 'simulado' then now() end);
  end if; end $$;

create function interno.concluir(p_turno uuid, p_auto boolean) returns void language plpgsql as $$
declare t public.turnos; begin
  select * into t from public.turnos where id = p_turno; perform 1 from public.empresas where id = t.empresa_id for update;
  select * into t from public.turnos where id = p_turno for update;
  if t.situacao <> 'em_turno' then raise exception 'Este turno não está em andamento.' using errcode = 'P0001'; end if;
  update public.turnos set situacao = 'concluido', concluido_em = now(), saida_em = coalesce(saida_em, now()), atualizado_em = now() where id = t.id;
  perform interno.pagar(t, t.valor, true);
  perform interno.notificar(t.trabalhador_id, 'pagamento', 'Turno concluído', 'Você recebe ' || interno.reais(interno.liquido(t.valor, t.taxa_pct)) || case when p_auto then '. Confirmado automaticamente pelo prazo.' else '. Conte como foi o turno.' end, 'turno', t.id::text);
end $$;

create function interno.liberar_reserva(t public.turnos, p_desc text) returns void language sql as $$ select interno.mover(t.empresa_id, 'liberacao', t.valor + t.adicional, -(t.valor + t.adicional), p_desc, t.id) $$;

create function interno.resolver_ocorrencia(p_oc uuid, p_pct int, p_decisao text, p_acordo boolean) returns void language plpgsql as $$
declare o public.ocorrencias; t public.turnos; bruto int; begin
  select * into o from public.ocorrencias where id = p_oc; select * into t from public.turnos where id = o.turno_id;
  perform 1 from public.empresas where id = t.empresa_id for update;
  select * into o from public.ocorrencias where id = p_oc for update; select * into t from public.turnos where id = o.turno_id for update;
  if o.situacao <> 'aberta' then raise exception 'Esta ocorrência já foi resolvida.' using errcode = 'P0001'; end if;
  bruto := round(t.valor * p_pct / 100.0);
  if t.situacao = 'em_analise' then
    perform interno.pagar(t, bruto, true); update public.turnos set situacao = 'resolvido', concluido_em = now(), atualizado_em = now() where id = t.id;
  elsif t.situacao in ('falta','cancelado_empresa','cancelado_trabalhador') then perform interno.pagar(t, bruto, false);
  end if; -- turno já pago: a decisão fica registrada, o dinheiro não volta sozinho
  update public.ocorrencias set situacao = 'resolvida', pct = p_pct, decisao = p_decisao, acordo = p_acordo, resolvida_em = now() where id = o.id;
  perform interno.notificar(t.trabalhador_id, 'ocorrencia', 'Ocorrência resolvida', p_decisao, 'ocorrencia', t.id::text);
  perform interno.notificar_empresa(t.empresa_id, null, 'ocorrencia', 'Ocorrência resolvida', p_decisao, 'ocorrencia', t.id::text);
end $$;

-- O que a empresa vê do profissional: nunca CPF, nascimento, telefone, endereço ou chave Pix.
create function interno.trab_publico(p_trab uuid, p_empresa uuid, p_quando timestamptz default now()) returns jsonb language sql stable as $$
  select jsonb_build_object('id', t.id, 'nome', t.nome, 'foto_path', t.foto_path, 'resumo', t.resumo, 'cursos', t.cursos, 'experiencias', t.experiencias, 'nota', n.nota, 'avaliacoes', n.qtd,
    'turnos', (select count(*) from public.turnos x where x.trabalhador_id = t.id and x.situacao in ('concluido','resolvido')),
    'faltas', (select count(*) from public.turnos x where x.trabalhador_id = t.id and x.situacao = 'falta'),
    'no_mes', interno.usados_no_mes(t.id, p_empresa, p_quando), 'limite_mes', (interno.cfg()).limite_turnos_mes,
    'favorito', exists (select 1 from public.fav_trabalhadores f where f.empresa_id = p_empresa and f.trabalhador_id = t.id),
    'pro', interno.eh_pro(t.id),
    'favoritou_empresa', exists (select 1 from public.fav_empresas f where f.empresa_id = p_empresa and f.trabalhador_id = t.id))
  from public.trabalhadores t left join lateral interno.nota_trab(t.id) n on true where t.id = p_trab $$;

create function interno.turno_json(t public.turnos, p_lado text) returns jsonb language sql stable as $$
  select interno.vaga_json(v) || jsonb_build_object('id', t.id, 'vaga_id', t.vaga_id, 'situacao', t.situacao, 'inicio', t.inicio, 'fim', t.fim, 'valor', t.valor, 'taxa', interno.taxa(t.valor, t.taxa_pct), 'liquido', interno.liquido(t.valor, t.taxa_pct), 'taxa_pct', t.taxa_pct, 'adicional', t.adicional, 'pro', t.taxa_pct < v.taxa_pct,
    'liquido_hora', round(interno.liquido(t.valor, t.taxa_pct) / greatest(1, (extract(epoch from v.fim - v.inicio) / 60 - v.intervalo_min) / 60.0))::int,
    'recado', t.recado, 'dist_km', t.dist_km, 'chegada_em', t.chegada_em, 'chegada_dist_m', t.chegada_dist_m, 'inicio_em', t.inicio_em, 'saida_em', t.saida_em, 'concluido_em', t.concluido_em,
    'cancel_motivo', t.cancel_motivo, 'cancel_tardio', t.cancel_tardio, 'criado_em', t.criado_em,
    -- cada lado só vê o código do outro quando precisa conferir; o código do profissional nunca vai para a empresa
    'cod_trab', case when p_lado = 'T' and t.situacao in ('confirmado','em_turno') then t.cod_trab end, 'cod_emp', case when t.situacao in ('confirmado','em_turno') then t.cod_emp end,
    'repasse', (select jsonb_build_object('bruto', r.bruto, 'taxa', r.taxa, 'liquido', r.liquido, 'situacao', r.situacao, 'modo', r.modo, 'pago_em', r.pago_em) from public.repasses r where r.turno_id = t.id),
    'ocorrencia', (select o.situacao from public.ocorrencias o where o.turno_id = t.id),
    'minha_nota', (select a.estrelas from public.avaliacoes a where a.turno_id = t.id and a.autor = p_lado),
    'nota_recebida', (select jsonb_build_object('estrelas', a.estrelas, 'comentario', a.comentario) from public.avaliacoes a where a.turno_id = t.id and a.autor <> p_lado),
    'mensagens_novas', (select count(*) from public.mensagens m where m.turno_id = t.id and m.autor <> p_lado and m.lida_em is null))
    || case when p_lado = 'E' then jsonb_build_object('trabalhador', interno.trab_publico(t.trabalhador_id, t.empresa_id, t.inicio)) else '{}' end
  from public.vagas v where v.id = t.vaga_id $$;
