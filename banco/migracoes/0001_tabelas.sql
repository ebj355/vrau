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
