-- Vrau · gerado por juntar.mjs. Rode uma vez, num projeto novo do Supabase.
begin;
-- ===== 0001_tabelas.sql =====
-- Vrau · tabelas. Valores sempre em centavos; horários em timestamptz; regra de mês no fuso de São Paulo.
create schema if not exists interno;

create table config (
  id int primary key default 1 check (id = 1),
  taxa_pct numeric(5,2) not null default 12 check (taxa_pct between 0 and 50),
  -- Vrau Pro: selo por mérito (nunca comprado). Taxa menor para o profissional; vaga só Pro tem adicional pago pela empresa.
  taxa_pro_pct numeric(5,2) not null default 10 check (taxa_pro_pct between 0 and 50),
  adicional_pro int not null default 600 check (adicional_pro between 0 and 10000),
  pro_min_turnos int not null default 5 check (pro_min_turnos >= 1),
  pro_min_nota numeric(2,1) not null default 4.7 check (pro_min_nota between 1 and 5),
  pro_dias_sem_falta int not null default 60 check (pro_dias_sem_falta >= 0),
  valor_hora_min int not null default 1200 check (valor_hora_min >= 0),
  limite_turnos_mes int not null default 2 check (limite_turnos_mes between 1 and 31),
  horas_cancel_tardio int not null default 12,
  minutos_falta int not null default 30 check (minutos_falta >= 5),
  duracao_max_min int not null default 600,
  raio_checkin_m int not null default 200,
  horas_confirmar int not null default 24 check (horas_confirmar >= 1),
  banner_pequeno_dia int not null default 1490 check (banner_pequeno_dia >= 0),
  banner_grande_dia int not null default 3990 check (banner_grande_dia >= 0),
  -- desligado: ninguém deposita. simulado: só para teste. real: exige instituição de pagamento integrada.
  pagamentos_modo text not null default 'desligado' check (pagamentos_modo in ('desligado','simulado','real')),
  ambiente text not null default 'producao' check (ambiente in ('producao','local'))
);
insert into config default values;

create table categorias (
  id text primary key, nome text not null, imagem text not null, cor1 text not null, cor2 text not null,
  ativa boolean not null default true, idade_min int not null default 18 check (idade_min >= 18),
  exige_docs text[] not null default '{}', ordem int not null default 0
);
insert into categorias (id,nome,imagem,cor1,cor2,ordem,idade_min,exige_docs) values
 ('cozinheiro','Cozinheiro','chef','#ffe27a','#e0a100',1,18,'{}'),
 ('aux_cozinha','Auxiliar de cozinha','faca','#ff9b85','#c92a2a',2,18,'{}'),
 ('garcom','Garçom','prato','#a6e6f5','#0e7ca8',3,18,'{}'),
 ('atendente','Atendente','sino','#ffd36b','#f08a24',4,18,'{}'),
 ('caixa','Caixa','dinheiro','#a7ecc9','#0f8a63',5,18,'{}'),
 ('repositor','Repositor','caixa','#8ec5ff','#2563eb',6,18,'{}'),
 ('limpeza','Limpeza','vassoura','#d9b8ff','#7c3aed',7,18,'{}'),
 ('motoboy','Motoboy','moto','#ffb3c8','#d6336c',8,21,'{cnh,curso_motofrete}'),
 ('pedreiro','Pedreiro','tijolo','#d8d1c7','#6b5d4f',9,18,'{}');

create table admins (email text primary key check (email = lower(email)), nome text not null default '');

-- Só estes e-mails podem entrar com senha (revisor da Play Store). Os demais usam o código enviado por e-mail.
create table contas_com_senha (email text primary key check (email = lower(email)));

create table trabalhadores (
  id uuid primary key,
  nome text not null, cpf text unique, nascimento date not null, telefone text not null,
  foto_path text, resumo text not null default '', cursos text not null default '', experiencias text not null default '',
  chave_pix text not null default '',
  base_endereco text not null default '', base_lat double precision, base_lng double precision,
  raio_km int not null default 10 check (raio_km between 1 and 50),
  so_meus_horarios boolean not null default false,
  contato_nome text not null default '', contato_fone text not null default '',
  notif jsonb not null default '{"vagas":true,"favoritas":true,"lembretes":true,"ofertas":false}',
  situacao text not null default 'incompleto' check (situacao in ('incompleto','em_analise','aprovado','recusado','bloqueado')),
  motivo text not null default '', aceitou_termos_em timestamptz not null default now(),
  criado_em timestamptz not null default now(), excluido_em timestamptz
);

create table empresas (
  id uuid primary key default gen_random_uuid(),
  cnpj text not null, razao_social text not null, nome_fantasia text not null, segmento text not null default '',
  apresentacao text not null default '', responsavel text not null, telefone text not null default '', logo_path text,
  situacao text not null default 'em_analise' check (situacao in ('em_analise','aprovada','recusada','bloqueada')),
  motivo text not null default '', recebendo boolean not null default true,
  criado_em timestamptz not null default now(), excluido_em timestamptz
);
create unique index empresas_cnpj on empresas (cnpj) where situacao <> 'recusada' and excluido_em is null;

create table lojas (
  id uuid primary key default gen_random_uuid(), empresa_id uuid not null references empresas,
  nome text not null, endereco text not null, bairro text not null default '', cidade text not null default '', uf text not null default '', cep text not null default '',
  lat double precision not null check (lat between -34 and 6), lng double precision not null check (lng between -74 and -28),
  responsavel text not null default '', ativa boolean not null default true, criado_em timestamptz not null default now()
);
create index lojas_pos on lojas (lat, lng); create index lojas_empresa on lojas (empresa_id);

create table membros (
  id uuid primary key default gen_random_uuid(), empresa_id uuid not null references empresas,
  usuario_id uuid, email text not null check (email = lower(email)), nome text not null default '',
  papel text not null check (papel in ('dono','gerente','financeiro')), loja_id uuid references lojas,
  criado_em timestamptz not null default now(), unique (empresa_id, email)
);
create index membros_usuario on membros (usuario_id);

create table documentos (
  id uuid primary key default gen_random_uuid(), trabalhador_id uuid references trabalhadores, empresa_id uuid references empresas,
  tipo text not null check (tipo in ('identidade','selfie','cnh','curso_motofrete','documento_responsavel','cartao_cnpj')),
  path text not null, situacao text not null default 'em_analise' check (situacao in ('em_analise','aprovado','recusado')),
  motivo text not null default '', enviado_em timestamptz not null default now(),
  check ((trabalhador_id is null) <> (empresa_id is null))
);
create unique index doc_trab on documentos (trabalhador_id, tipo) where trabalhador_id is not null;
create unique index doc_emp on documentos (empresa_id, tipo) where empresa_id is not null;

create table vagas (
  id uuid primary key default gen_random_uuid(), empresa_id uuid not null references empresas, loja_id uuid not null references lojas,
  categoria_id text not null references categorias, inicio timestamptz not null, fim timestamptz not null,
  intervalo_min int not null default 60 check (intervalo_min between 0 and 180),
  valor int not null check (valor > 0), taxa_pct numeric(5,2) not null,
  total int not null check (total between 1 and 50),
  requisitos text not null default '', equipamentos text not null default '',
  pede_curriculo boolean not null default false,
  modo text not null default 'analise' check (modo in ('analise','imediata')),
  situacao text not null default 'aberta' check (situacao in ('aberta','pausada','cancelada')),
  so_pro boolean not null default false, adicional int not null default 0 check (adicional >= 0),
  criada_por uuid, criada_em timestamptz not null default now(), check (fim > inicio)
);
create index vagas_inicio on vagas (inicio) where situacao = 'aberta'; create index vagas_empresa on vagas (empresa_id, inicio desc);

create table turnos (
  id uuid primary key default gen_random_uuid(), vaga_id uuid not null references vagas, empresa_id uuid not null references empresas,
  trabalhador_id uuid not null references trabalhadores, inicio timestamptz not null, fim timestamptz not null,
  situacao text not null check (situacao in ('pedido','convite','confirmado','em_turno','em_analise','concluido','resolvido','recusado','cancelado_trabalhador','cancelado_empresa','falta','expirado')),
  valor int not null, taxa_pct numeric(5,2) not null, adicional int not null default 0 check (adicional >= 0), recado text not null default '', dist_km numeric(6,1),
  cod_trab text, cod_emp text, tentativas int not null default 0, tentativa_em timestamptz,
  chegada_em timestamptz, chegada_dist_m int, inicio_em timestamptz, saida_em timestamptz, concluido_em timestamptz,
  cancel_motivo text not null default '', cancel_tardio boolean not null default false,
  lembrete_em timestamptz, criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now()
);
create unique index turno_unico on turnos (vaga_id, trabalhador_id) where situacao in ('pedido','convite','confirmado','em_turno','em_analise','concluido','resolvido');
create index turnos_trab on turnos (trabalhador_id, inicio desc); create index turnos_emp on turnos (empresa_id, inicio desc); create index turnos_vaga on turnos (vaga_id);
create index turnos_ativos on turnos (situacao, inicio) where situacao in ('pedido','convite','confirmado','em_turno');

-- Livro-caixa da empresa: só recebe linhas novas, nunca muda. Saldo = soma.
create table carteira_mov (
  id bigint generated always as identity primary key, empresa_id uuid not null references empresas,
  tipo text not null check (tipo in ('deposito','reserva','liberacao','pagamento','adicional_pro','banner_reserva','banner','banner_devolvido')),
  disponivel int not null, reservado int not null, turno_id uuid references turnos, banner_id uuid, descricao text not null, criado_em timestamptz not null default now()
);
create index carteira_emp on carteira_mov (empresa_id, id desc);

create table depositos (
  id uuid primary key default gen_random_uuid(), empresa_id uuid not null references empresas, valor int not null check (valor between 100 and 5000000),
  situacao text not null default 'pendente' check (situacao in ('pendente','confirmado','cancelado')), modo text not null,
  referencia text unique, pix_copia_cola text not null default '', criado_por uuid, criado_em timestamptz not null default now(), confirmado_em timestamptz
);

create table repasses (
  id uuid primary key default gen_random_uuid(), turno_id uuid not null unique references turnos, trabalhador_id uuid not null references trabalhadores,
  bruto int not null check (bruto > 0), taxa int not null check (taxa >= 0), liquido int not null check (liquido >= 0),
  situacao text not null default 'pendente' check (situacao in ('pendente','pago','falhou')), modo text not null,
  referencia text, criado_em timestamptz not null default now(), pago_em timestamptz, check (bruto = taxa + liquido)
);
create index repasses_trab on repasses (trabalhador_id, criado_em desc);

create table banners (
  id uuid primary key default gen_random_uuid(), empresa_id uuid not null references empresas, vaga_id uuid not null references vagas,
  tamanho text not null check (tamanho in ('pequeno','grande')), titulo text not null, dias int not null check (dias in (1,3,7)), valor int not null,
  situacao text not null default 'em_analise' check (situacao in ('em_analise','aprovado','recusado')), motivo text not null default '',
  inicio timestamptz, fim timestamptz, vistas int not null default 0, toques int not null default 0, criado_em timestamptz not null default now()
);
create index banners_vaga on banners (vaga_id);

create table avaliacoes (
  id uuid primary key default gen_random_uuid(), turno_id uuid not null references turnos, autor text not null check (autor in ('T','E')),
  trabalhador_id uuid not null references trabalhadores, empresa_id uuid not null references empresas,
  estrelas int not null check (estrelas between 1 and 5), tags text[] not null default '{}', comentario text not null default '', resposta text not null default '',
  criado_em timestamptz not null default now(), unique (turno_id, autor)
);
create index aval_emp on avaliacoes (empresa_id) where autor = 'T'; create index aval_trab on avaliacoes (trabalhador_id) where autor = 'E';

create table fav_vagas (trabalhador_id uuid references trabalhadores, vaga_id uuid references vagas, primary key (trabalhador_id, vaga_id));
create table fav_empresas (trabalhador_id uuid references trabalhadores, empresa_id uuid references empresas, primary key (trabalhador_id, empresa_id));
create table fav_trabalhadores (empresa_id uuid references empresas, trabalhador_id uuid references trabalhadores, primary key (empresa_id, trabalhador_id));
create table agenda (trabalhador_id uuid references trabalhadores, dia date, periodo text check (periodo in ('manha','tarde','noite')), primary key (trabalhador_id, dia, periodo));

create table casos_ocorrencia (
  lado text check (lado in ('T','E')), id text, grupo text not null, titulo text not null, sugerido int not null check (sugerido between 0 and 100),
  grave boolean not null, orientacao text not null default '', ordem int not null, primary key (lado, id)
);
insert into casos_ocorrencia (lado,id,grupo,titulo,sugerido,grave,orientacao,ordem) values
('T','pag','Pagamento','Trabalhei e não recebi',100,false,'',1),
('T','valor','Pagamento','Recebi menos do que o combinado',100,false,'',2),
('T','extra','Pagamento','Fiquei além do horário',100,false,'Informe o horário de saída. A equipe avalia o valor das horas a mais.',3),
('T','fechado','No turno','Cheguei e não havia trabalho',50,false,'',4),
('T','cancelou','No turno','A empresa cancelou em cima da hora',50,false,'',5),
('T','falta','No turno','Fui marcado como falta, mas compareci',100,false,'Conte o horário em que chegou e quem recebeu você.',6),
('T','funcao','No turno','Pediram uma função diferente',100,false,'',7),
('T','porfora','No turno','Pediram para acertar por fora',100,false,'Não aceite pagamento fora do Vrau: ele fica sem proteção.',8),
('T','cond','Segurança','Faltou segurança ou equipamento',100,true,'Se houver risco, pare o serviço e saia do local de risco.',9),
('T','conduta','Segurança','Assédio, agressão ou discriminação',100,true,'Em emergência, ligue 190. Violência contra a mulher: 180. Registre boletim de ocorrência.',10),
('T','acidente','Segurança','Me machuquei no trabalho',100,true,'Ligue 192 (SAMU) se precisar de atendimento. Avise a empresa e guarde o atestado.',11),
('E','falta','Presença','O profissional não compareceu',0,false,'',1),
('E','atraso','Presença','Chegou atrasado',75,false,'Informe o horário de chegada.',2),
('E','saiu','Presença','Saiu no meio do turno',50,false,'Informe o horário de saída.',3),
('E','naofez','Serviço','Não fez o serviço combinado',50,false,'',4),
('E','dano','Serviço','Danificou produto ou equipamento',100,false,'Anexe fotos. O prejuízo não é descontado da diária por aqui.',5),
('E','porfora','Serviço','Pediu para acertar por fora',100,false,'',6),
('E','outra','Segurança','Quem chegou não era a pessoa',0,true,'Não libere a entrada se o código não conferir.',7),
('E','furto','Segurança','Suspeita de furto',100,true,'Registre boletim de ocorrência e guarde as imagens. Não reviste nem retenha a pessoa. O Vrau não desconta a diária por suspeita.',8),
('E','conduta','Segurança','Conduta inadequada ou agressão',100,true,'Em emergência, ligue 190. Registre boletim de ocorrência.',9);

create table ocorrencias (
  id uuid primary key default gen_random_uuid(), turno_id uuid not null unique references turnos, aberta_por text not null check (aberta_por in ('T','E')), caso text not null,
  relato_t text not null default '', relato_e text not null default '', prova_t text, prova_e text, bo_t text not null default '', bo_e text not null default '',
  situacao text not null default 'aberta' check (situacao in ('aberta','resolvida')), acordo boolean not null default false,
  pct int check (pct between 0 and 100), decisao text not null default '', prazo timestamptz not null default now() + interval '24 hours',
  criado_em timestamptz not null default now(), resolvida_em timestamptz, foreign key (aberta_por, caso) references casos_ocorrencia (lado, id)
);

create table chamados (
  id uuid primary key default gen_random_uuid(), usuario_id uuid not null, lado text not null check (lado in ('T','E')), empresa_id uuid references empresas,
  tipo text not null default 'ajuda' check (tipo in ('ajuda','denuncia')), texto text not null, resposta text not null default '', resolveu boolean,
  criado_em timestamptz not null default now(), respondido_em timestamptz
);
create index chamados_usuario on chamados (usuario_id, criado_em);

create table mensagens (
  id bigint generated always as identity primary key, turno_id uuid not null references turnos, autor text not null check (autor in ('T','E')), usuario_id uuid not null,
  texto text not null check (length(texto) between 1 and 1000), criado_em timestamptz not null default now(), lida_em timestamptz
);
create index mensagens_turno on mensagens (turno_id, id);

create table notificacoes (
  id bigint generated always as identity primary key, usuario_id uuid not null, tipo text not null, titulo text not null, texto text not null,
  destino text not null default '', destino_id text not null default '', lida_em timestamptz, push_em timestamptz, criado_em timestamptz not null default now()
);
create index notif_usuario on notificacoes (usuario_id, id desc); create index notif_push on notificacoes (id) where push_em is null;
create table push_tokens (token text primary key, usuario_id uuid not null, plataforma text not null, atualizado_em timestamptz not null default now());
create index push_usuario on push_tokens (usuario_id);

create table auditoria (id bigint generated always as identity primary key, quem text not null, acao text not null, alvo text not null default '', dados jsonb not null default '{}', criado_em timestamptz not null default now());

create table interno.retencao (id uuid primary key, tipo text not null, dados jsonb not null, apagar_em date not null);
create table interno.arquivos_a_apagar (path text primary key, apagar_em timestamptz not null);

-- Ninguém lê nem grava nas tabelas direto: tudo passa pelas funções de 0002.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
revoke all on schema interno from public;

create function interno.imutavel() returns trigger language plpgsql as $$ begin raise exception 'O livro-caixa não pode ser alterado'; end $$;
create trigger carteira_imutavel before update or delete on carteira_mov for each row execute function interno.imutavel();

-- ===== 0002_internas.sql =====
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

-- ===== 0003_api_trabalhador.sql =====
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

-- ===== 0004_api_empresa.sql =====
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

-- ===== 0005_rotinas_e_permissoes.sql =====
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

-- ===== 0006_supabase_arquivos.sql =====
-- Só no Supabase (o servidor local tem as mesmas regras no código).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('documentos', 'documentos', false, 8388608, '{image/jpeg,image/png,image/webp,application/pdf}'),
 ('publico', 'publico', true, 3145728, '{image/jpeg,image/png,image/webp}') on conflict (id) do nothing;
create policy "vrau envia na própria pasta" on storage.objects for insert to authenticated with check (bucket_id in ('documentos','publico') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "vrau vê o que é seu ou é da equipe" on storage.objects for select to authenticated using (bucket_id = 'documentos' and public.pode_ver_arquivo(name));

commit;
