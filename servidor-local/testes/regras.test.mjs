import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { abrirBanco, chamar, usuarioPorEmail } from '../base.mjs'
import { diaSP } from '../demo.mjs'

let db, adm, dono, trabs = [], emp, loja
const c = (u, f, a) => chamar(db, u, f, a), sql = async (q, p) => (await db.query(q, p)).rows
const recusa = (p, re) => assert.rejects(p, (e) => re.test(e.message) || assert.fail('mensagem inesperada: ' + e.message))
const saldo = async () => { const [s] = await sql('select * from interno.saldo($1)', [emp]); return [Number(s.disponivel), Number(s.reservado)] }
const CPFS = ['52998224725', '11144477735', '39053344705', '15350946056']
const vaga = (x = {}) => c(dono, 'emp_publicar_vaga', { p_empresa: emp, p: { loja_id: loja, categoria_id: 'atendente', data: diaSP(2), entrada: '08:00', saida: '16:00', intervalo_min: 60, valor: 15000, total: 1, ...x } })
const agora = (t, ini, fim) => sql(`update turnos set inicio = now() + $2::interval, fim = now() + $3::interval where id = $1`, [t, ini, fim])
async function novoTrab(i) { const u = (await usuarioPorEmail(db, `t${i}@x.com`)).id
  await c(u, 'trab_salvar_cadastro', { p: { nome: 'Pessoa ' + 'ABCD'[i], cpf: CPFS[i], nascimento: '1995-01-01', telefone: '11900000000' } })
  await c(u, 'trab_salvar_perfil', { p: { chave_pix: 'x@x.com', resumo: 'oi', base_lat: -23.66, base_lng: -46.53 } })
  for (const t of ['identidade', 'selfie']) await c(u, 'enviar_documento', { p_tipo: t, p_path: `${u}/${t}.png` })
  await c(u, 'trab_enviar_para_analise'); await c(adm, 'adm_decidir_cadastro', { p_tipo: 'trabalhador', p_id: u, p_situacao: 'aprovado' }); return u }
before(async () => {
  ({ db } = await abrirBanco()); await sql(`update config set pagamentos_modo = 'simulado'`); await sql(`insert into admins values ('adm@x.com')`)
  adm = (await usuarioPorEmail(db, 'adm@x.com')).id; dono = (await usuarioPorEmail(db, 'dono@x.com')).id
  for (let i = 0; i < 4; i++) trabs.push(await novoTrab(i))
  emp = await c(dono, 'emp_cadastrar', { p: { cnpj: '11.222.333/0001-81', razao_social: 'X Ltda', nome_fantasia: 'Loja X', responsavel: 'Dona X', telefone: '1140000000', loja: { nome: 'Centro', endereco: 'Rua 1', lat: -23.66, lng: -46.53 } } })
  loja = (await sql('select id from lojas'))[0].id
})
after(() => db.close())

test('validadores: CPF, CNPJ numérico e alfanumérico', async () => {
  const [r] = await sql(`select interno.cpf_ok('52998224725') a, interno.cpf_ok('52998224724') b, interno.cpf_ok('11111111111') c, interno.cnpj_ok('11222333000181') d, interno.cnpj_ok('11222333000180') e, interno.cnpj_ok('12ABC34501DE35') f, interno.cnpj_ok('12ABC34501DE36') g, interno.reais(1234567) h, interno.reais(5) i`)
  assert.deepEqual(r, { a: true, b: false, c: false, d: true, e: false, f: true, g: false, h: 'R$ 12.345,67', i: 'R$ 0,05' })
})
test('menor de idade e CPF repetido não entram', async () => {
  const u = (await usuarioPorEmail(db, 'novo@x.com')).id, p = { nome: 'Fulano Teste', cpf: '86288366757', nascimento: diaSP(-17 * 365), telefone: '11900000000' }
  await recusa(c(u, 'trab_salvar_cadastro', { p }), /maiores de 18/); await recusa(c(u, 'trab_salvar_cadastro', { p: { ...p, nascimento: '1990-01-01', cpf: CPFS[0] } }), /já tem cadastro/)
})
test('empresa em verificação não publica; aprovada sim', async () => { await recusa(vaga(), /verificação/); await c(adm, 'adm_decidir_cadastro', { p_tipo: 'empresa', p_id: emp, p_situacao: 'aprovada' }); assert.ok(await vaga()) })
test('regras da vaga: valor mínimo, duração, intervalo e meia-noite', async () => {
  await recusa(vaga({ valor: 5000 }), /abaixo do mínimo/); await recusa(vaga({ entrada: '08:00', saida: '19:00' }), /máximo 10/); await recusa(vaga({ intervalo_min: 30 }), /1 hora de intervalo/); await recusa(vaga({ data: diaSP(-1) }), /30 minutos/)
  const id = await vaga({ entrada: '20:00', saida: '02:00', intervalo_min: 15 }); const [v] = await sql('select extract(epoch from fim - inicio) / 3600 h from vagas where id = $1', [id]); assert.equal(Number(v.h), 6)
})
test('sem saldo não aprova; com saldo reserva e paga com taxa de 12%', async () => {
  const v = await vaga(), p = await c(trabs[0], 'trab_pedir_vaga', { p_vaga: v }), p2 = await c(trabs[0], 'trab_pedir_vaga', { p_vaga: v }); assert.equal(p2.id, p.id); assert.equal(p2.repetido, true)
  await recusa(c(dono, 'emp_decidir', { p_turno: p.id, p_aprova: true }), /Saldo insuficiente/)
  const d = await c(dono, 'emp_depositar', { p_empresa: emp, p_valor: 100000 }); await c(dono, 'emp_deposito_simular', { p_deposito: d }); await c(dono, 'emp_deposito_simular', { p_deposito: d }); assert.deepEqual(await saldo(), [100000, 0])
  await c(dono, 'emp_decidir', { p_turno: p.id, p_aprova: true }); assert.deepEqual(await saldo(), [85000, 15000]); await recusa(c(dono, 'emp_decidir', { p_turno: p.id, p_aprova: true }), /já foi respondido/)
  const doTrab = await c(trabs[0], 'trab_turno', { p_turno: p.id }), daEmp = (await c(dono, 'emp_turnos', { p_empresa: emp })).find((x) => x.id === p.id)
  assert.match(doTrab.cod_trab, /^\d{4}$/); assert.equal(daEmp.cod_trab, null); assert.equal(daEmp.cod_emp, doTrab.cod_emp)
  for (const k of ['cpf', 'telefone', 'chave_pix', 'nascimento']) assert.ok(!(k in daEmp.trabalhador), k)
  await recusa(c(dono, 'emp_iniciar', { p_turno: p.id, p_codigo: doTrab.cod_trab }), /1 hora antes/); await agora(p.id, '-5 min', '8 hours')
  await recusa(c(trabs[0], 'trab_cheguei', { p_turno: p.id, p_lat: -23.7, p_lng: -46.53 }), /km do local/); await c(trabs[0], 'trab_cheguei', { p_turno: p.id, p_lat: -23.66, p_lng: -46.53 })
  assert.equal((await c(dono, 'emp_iniciar', { p_turno: p.id, p_codigo: 'xxxx' })).ok, false); assert.equal((await c(dono, 'emp_iniciar', { p_turno: p.id, p_codigo: doTrab.cod_trab })).ok, true)
  await c(trabs[0], 'trab_saida', { p_turno: p.id }); await recusa(c(trabs[0], 'avaliar', { p_turno: p.id, p_lado: 'T', p_estrelas: 5 }), /quando o turno termina/)
  await c(dono, 'emp_concluir', { p_turno: p.id }); await recusa(c(dono, 'emp_concluir', { p_turno: p.id }), /não está em andamento/); assert.deepEqual(await saldo(), [85000, 0])
  const [r] = await sql('select bruto, taxa, liquido, situacao from repasses where turno_id = $1', [p.id]); assert.deepEqual(r, { bruto: 15000, taxa: 1800, liquido: 13200, situacao: 'pago' })
  await c(trabs[0], 'avaliar', { p_turno: p.id, p_lado: 'T', p_estrelas: 4, p_comentario: 'ok' }); await recusa(c(trabs[0], 'avaliar', { p_turno: p.id, p_lado: 'T', p_estrelas: 1 }), /já avaliou/)
})
test('código errado 5 vezes trava', async () => {
  const v = await vaga({ data: diaSP(5) }), p = await c(trabs[1], 'trab_pedir_vaga', { p_vaga: v }); await c(dono, 'emp_decidir', { p_turno: p.id, p_aprova: true }); await agora(p.id, '-5 min', '8 hours'); const { cod_trab } = await c(trabs[1], 'trab_turno', { p_turno: p.id })
  for (let i = 0; i < 5; i++) await c(dono, 'emp_iniciar', { p_turno: p.id, p_codigo: 'errado' }); assert.match((await c(dono, 'emp_iniciar', { p_turno: p.id, p_codigo: cod_trab })).mensagem, /15 minutos/)
  await sql(`update turnos set inicio = now() - interval '2 hours' where id = $1`, [p.id]); const antes = await saldo(); await chamar(db, null, 'tarefas_periodicas', {}, 'service_role')
  const [t] = await sql('select situacao from turnos where id = $1', [p.id]); assert.equal(t.situacao, 'falta'); const dep = await saldo(); assert.equal(dep[0], antes[0] + 15000)
  await c(trabs[1], 'ocorrencia_abrir', { p_turno: p.id, p_lado: 'T', p_caso: 'falta', p_relato: 'Eu fui, cheguei às oito horas.' }); const o = await c(adm, 'adm_ocorrencias'); await c(adm, 'adm_decidir_ocorrencia', { p_id: o[0].id, p_pct: 100, p_decisao: 'As câmeras mostram a presença.' }); assert.equal((await saldo())[0], antes[0])
})
test('limite de 2 turnos no mês, vaga cheia e horário em conflito', async () => {
  const mes = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 7); const vs = []; for (const d of ['10', '11', '12']) vs.push(await vaga({ data: `${mes}-${d}`, modo: 'imediata' }))
  const outra = await vaga({ data: `${mes}-10`, entrada: '12:00', saida: '18:00' }); assert.equal((await c(trabs[2], 'trab_pedir_vaga', { p_vaga: vs[0] })).situacao, 'confirmado'); await recusa(c(trabs[2], 'trab_pedir_vaga', { p_vaga: outra }), /neste horário/)
  await recusa(c(trabs[3], 'trab_pedir_vaga', { p_vaga: vs[0] }), /preenchida/); await c(trabs[2], 'trab_pedir_vaga', { p_vaga: vs[1] }); await recusa(c(trabs[2], 'trab_pedir_vaga', { p_vaga: vs[2] }), /limite de 2/)
  const [, r0] = await saldo(); const ts = await c(trabs[2], 'trab_turnos'); await c(trabs[2], 'trab_cancelar', { p_turno: ts[0].id, p_motivo: 'imprevisto' }); assert.equal((await saldo())[1], r0 - 15000)
  await c(dono, 'emp_cancelar_vaga', { p_vaga: vs[0], p_motivo: 'reforma' }); assert.equal((await saldo())[1], r0 - 30000)
})
test('ocorrência trava o valor; acordo divide; caso grave só com a equipe', async () => {
  const faz = async (dia) => { const v = await vaga({ data: diaSP(dia), modo: 'imediata' }); const p = await c(trabs[3], 'trab_pedir_vaga', { p_vaga: v }); assert.equal(p.situacao, 'confirmado'); await agora(p.id, `-${dia} min`, `${dia} min`); const t = await c(trabs[3], 'trab_turno', { p_turno: p.id }); await c(dono, 'emp_iniciar', { p_turno: p.id, p_codigo: t.cod_trab }); return p.id }
  await sql('update config set limite_turnos_mes = 9'); const a = await faz(3), s0 = await saldo(); await c(dono, 'ocorrencia_abrir', { p_turno: a, p_lado: 'E', p_caso: 'saiu', p_relato: 'Saiu às onze horas sem avisar.' }); assert.deepEqual(await saldo(), s0); await recusa(c(dono, 'emp_concluir', { p_turno: a }), /não está em andamento/)
  await recusa(c(dono, 'ocorrencia_concordar', { p_turno: a, p_lado: 'E' }), /Não há ocorrência/); await c(trabs[3], 'ocorrencia_concordar', { p_turno: a, p_lado: 'T' }); assert.deepEqual(await saldo(), [s0[0] + 7500, s0[1] - 15000])
  const b = await faz(4); await c(dono, 'ocorrencia_abrir', { p_turno: b, p_lado: 'E', p_caso: 'furto', p_relato: 'Sumiu um produto do estoque.' }); await recusa(c(trabs[3], 'ocorrencia_concordar', { p_turno: b, p_lado: 'T' }), /equipe Vrau/)
  assert.equal((await c(trabs[3], 'ocorrencia', { p_turno: b, p_lado: 'T' })).meu_relato, ''); await sql('update config set limite_turnos_mes = 2')
})
test('banner: reserva, aprova e devolve', async () => {
  const s0 = await saldo(), v1 = await vaga({ data: diaSP(7), banner: 'grande', banner_dias: 1 }), v2 = await vaga({ data: diaSP(8), banner: 'pequeno', banner_dias: 1 }); assert.deepEqual(await saldo(), [s0[0] - 5480, s0[1] + 5480]); const l = await c(adm, 'adm_banners')
  await c(adm, 'adm_decidir_banner', { p_id: l.find((b) => b.vaga_id === v1).id, p_ok: true }); await c(adm, 'adm_decidir_banner', { p_id: l.find((b) => b.vaga_id === v2).id, p_ok: false, p_motivo: 'texto' }); assert.deepEqual(await saldo(), [s0[0] - 3990, s0[1]])
  assert.equal((await c(trabs[0], 'trab_vagas', { p: { raio_km: 5 } })).find((v) => v.id === v1).banner, 'grande')
})
test('ninguém acessa o que é dos outros', async () => {
  const intruso = (await usuarioPorEmail(db, 'intruso@x.com')).id, [t] = await sql(`select id from turnos where situacao = 'concluido' limit 1`)
  for (const [f, a] of [['emp_turnos', { p_empresa: emp }], ['emp_financeiro', { p_empresa: emp }], ['emp_vagas', { p_empresa: emp }], ['trab_turno', { p_turno: t.id }], ['ocorrencia', { p_turno: t.id, p_lado: 'E' }], ['mensagens_do_turno', { p_turno: t.id, p_lado: 'T' }], ['adm_cadastros', { p_tipo: 'trabalhador' }], ['adm_config', {}], ['emp_salvar', { p_empresa: emp, p: {} }], ['adm_decidir_cadastro', { p_tipo: 'empresa', p_id: emp, p_situacao: 'aprovada' }]]) await recusa(c(intruso, f, a), /acesso|não encontrado|equipe Vrau/i)
  await assert.rejects(c(null, 'trab_vagas', {}), /permission denied/); await assert.rejects(c(dono, 'confirmar_deposito', { p_deposito: emp }), /permission denied/); await assert.rejects(c(dono, 'tarefas_periodicas'), /permission denied/)
  await assert.rejects(db.transaction(async (tx) => { await tx.exec('set local role authenticated'); await tx.query('select * from trabalhadores') }), /permission denied/); await assert.rejects(db.transaction(async (tx) => { await tx.exec('set local role authenticated'); await tx.query(`select interno.mover('${emp}', 'deposito', 100, 0, 'x')`) }), /permission denied/)
  await assert.rejects(sql('update carteira_mov set disponivel = 1'), /livro-caixa/)
})
test('segurança: senha não liberada, caminho de arquivo, CPF bloqueado e documento recusado', async () => {
  const senha = [{ method: 'password' }], com = (u, f, a) => chamar(db, u, f, a, undefined, senha)
  await recusa(com(adm, 'adm_painel'), /código enviado por e-mail/); await recusa(com(dono, 'minha_sessao'), /código enviado/); assert.equal(await com(adm, 'pode_ver_arquivo', { p_path: 'x/y.png' }), false)
  await sql(`insert into contas_com_senha values ('t1@x.com')`); assert.ok(await com(trabs[1], 'minha_sessao')); assert.equal(await c(dono, 'pode_ver_arquivo', { p_path: `${dono}/../${adm}/a.png` }), false)
  const u = (await usuarioPorEmail(db, 'ruim@x.com')).id, p = { nome: 'Pessoa Ruim', cpf: '86288366757', nascimento: '1990-01-01', telefone: '11900000000' }; await c(u, 'trab_salvar_cadastro', { p }); await c(adm, 'adm_decidir_cadastro', { p_tipo: 'trabalhador', p_id: u, p_situacao: 'bloqueado', p_motivo: 'fraude' }); await c(u, 'excluir_conta', { p_confirma: 'EXCLUIR' })
  await recusa(c((await usuarioPorEmail(db, 'ruim2@x.com')).id, 'trab_salvar_cadastro', { p }), /bloqueado/)
  const d2 = (await usuarioPorEmail(db, 'd2@x.com')).id, e2 = await c(d2, 'emp_cadastrar', { p: { cnpj: '12ABC34501DE35', razao_social: 'Y', nome_fantasia: 'Y', responsavel: 'Y', telefone: '1140000000', loja: { nome: 'A', endereco: 'B', lat: -23, lng: -46 } } }); await c(d2, 'enviar_documento', { p_tipo: 'cartao_cnpj', p_path: `${d2}/a.pdf`, p_empresa: e2 }); const [doc] = await sql('select id from documentos where empresa_id = $1', [e2])
  await c(adm, 'adm_decidir_documento', { p_id: doc.id, p_ok: false, p_motivo: 'ilegível' }); assert.equal((await c(d2, 'minhas_notificacoes'))[0].titulo, 'Documento recusado'); await c(adm, 'adm_decidir_cadastro', { p_tipo: 'empresa', p_id: e2, p_situacao: 'recusada', p_motivo: 'documento' }); await c(d2, 'enviar_documento', { p_tipo: 'cartao_cnpj', p_path: `${d2}/b.pdf`, p_empresa: e2 }); assert.equal((await c(d2, 'minha_sessao')).empresas[0].situacao, 'em_analise')
})
test('gerente de uma loja não mexe em outra', async () => {
  const l2 = await c(dono, 'emp_loja_salvar', { p_empresa: emp, p: { nome: 'Dois', endereco: 'Rua 2', lat: -23.6, lng: -46.5 } }); await c(dono, 'emp_convidar_usuario', { p_empresa: emp, p_email: 'Ger@x.com', p_papel: 'gerente', p_loja: l2 }); const g = (await usuarioPorEmail(db, 'ger@x.com')).id
  assert.equal((await c(g, 'minha_sessao')).empresas[0].papel, 'gerente'); assert.equal((await c(g, 'emp_vagas', { p_empresa: emp })).length, 0); await recusa(chamar(db, g, 'emp_publicar_vaga', { p_empresa: emp, p: { loja_id: loja, categoria_id: 'caixa' } }), /outra loja/); await recusa(c(g, 'emp_financeiro', { p_empresa: emp }), /acesso/)
})
test('convite, conversa, relatórios e exclusão de conta', async () => {
  const v = await vaga({ data: diaSP(20) }); await recusa(c(dono, 'emp_convidar', { p_vaga: v, p_trabalhador: trabs[2] }), /já trabalhou/); await sql('update config set limite_turnos_mes = 9'); await c(dono, 'emp_convidar', { p_vaga: v, p_trabalhador: trabs[0] }); const t = (await c(trabs[0], 'trab_turnos')).find((x) => x.situacao === 'convite')
  await c(trabs[0], 'trab_responder_convite', { p_turno: t.id, p_aceita: true }); await c(trabs[0], 'mensagem_enviar', { p_turno: t.id, p_lado: 'T', p_texto: 'Posso levar avental?' }); assert.equal((await c(dono, 'mensagens_do_turno', { p_turno: t.id, p_lado: 'E' })).mensagens.length, 1)
  for (const f of ['emp_desempenho', 'emp_avaliacoes', 'emp_financeiro', 'emp_equipe', 'emp_banners', 'emp_empresa']) assert.ok(await c(dono, f, { p_empresa: emp }), f); for (const f of ['trab_ganhos', 'trab_ranking', 'trab_favoritos', 'trab_agenda', 'meus_dados', 'minhas_notificacoes']) assert.ok(await c(trabs[0], f), f); for (const f of ['adm_painel', 'adm_ocorrencias', 'adm_chamados', 'adm_auditoria', 'adm_config']) assert.ok(await c(adm, f), f)
  await recusa(c(trabs[0], 'excluir_conta', { p_confirma: 'EXCLUIR' }), /turno confirmado/); await c(trabs[0], 'trab_cancelar', { p_turno: t.id }); await c(trabs[0], 'excluir_conta', { p_confirma: 'excluir' }); const [x] = await sql('select nome, cpf, chave_pix from trabalhadores where id = $1', [trabs[0]]); assert.deepEqual(x, { nome: 'Conta excluída', cpf: null, chave_pix: '' })
})
test('livro-caixa fecha: depósitos = saldo + reservas + repasses + banners', async () => {
  const [r] = await sql(`select (select sum(valor) from depositos where situacao = 'confirmado')::int d, (select sum(disponivel + reservado) from carteira_mov)::int s, (select sum(bruto) from repasses)::int p, (select sum(valor) from banners where situacao = 'aprovado')::int b, (select sum(valor) from turnos where situacao in ('confirmado','em_turno','em_analise'))::int abertos, (select sum(reservado) from carteira_mov)::int res`); assert.equal(r.d, r.s + r.p + r.b); assert.equal(r.res, r.abertos)
})
