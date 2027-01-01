import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { abrirBanco, chamar, usuarioPorEmail } from '../base.mjs'
import { diaSP } from '../demo.mjs'

// Vrau Pro: selo por mérito, taxa menor para o profissional e vaga só Pro com adicional para a empresa.
let db, adm, dono, emp, loja, n = 0
const c = (u, f, a) => chamar(db, u, f, a), sql = async (q, p) => (await db.query(q, p)).rows
const recusa = (p, re) => assert.rejects(p, (e) => re.test(e.message) || assert.fail('mensagem inesperada: ' + e.message))
const saldo = async () => { const [s] = await sql('select * from interno.saldo($1)', [emp]); return [Number(s.disponivel), Number(s.reservado)] }
const ehPro = async (u) => (await sql('select interno.eh_pro($1) p', [u]))[0].p

function cpf(base) {
  const d = String(base).padStart(9, '0').split('').map(Number)
  for (const p of [10, 11]) d.push(((d.reduce((s, x, i) => s + x * (p - i), 0) * 10) % 11) % 10)
  return d.join('')
}
async function novoTrab() {
  const i = ++n, u = (await usuarioPorEmail(db, `p${i}@x.com`)).id
  await c(u, 'trab_salvar_cadastro', { p: { nome: `Pessoa Numero${i}`, cpf: cpf(123000000 + i * 7), nascimento: '1995-01-01', telefone: '11900000000' } })
  await c(u, 'trab_salvar_perfil', { p: { chave_pix: 'x@x.com', resumo: 'oi', base_lat: -23.66, base_lng: -46.53 } })
  for (const t of ['identidade', 'selfie']) await c(u, 'enviar_documento', { p_tipo: t, p_path: `${u}/${t}.png` })
  await c(u, 'trab_enviar_para_analise'); await c(adm, 'adm_decidir_cadastro', { p_tipo: 'trabalhador', p_id: u, p_situacao: 'aprovado' }); return u
}
const vaga = (x = {}) => c(dono, 'emp_publicar_vaga', { p_empresa: emp, p: { loja_id: loja, categoria_id: 'atendente', data: diaSP(2 + (++n % 40)), entrada: '08:00', saida: '16:00', intervalo_min: 60, valor: 20000, total: 1, ...x } })
// turno antigo direto no banco, para montar o histórico sem esbarrar no limite mensal
async function passado(u, dias, situacao = 'concluido', estrelas = 5) {
  const [v] = await sql(`insert into vagas (empresa_id, loja_id, categoria_id, inicio, fim, valor, taxa_pct, total) values ($1,$2,'atendente', now() - make_interval(days => $3), now() - make_interval(days => $3) + interval '8 hours', 20000, 12, 1) returning id`, [emp, loja, dias])
  const [t] = await sql(`insert into turnos (vaga_id, empresa_id, trabalhador_id, inicio, fim, situacao, valor, taxa_pct) select id, empresa_id, $2, inicio, fim, $3, valor, taxa_pct from vagas where id = $1 returning id`, [v.id, u, situacao])
  if (estrelas && situacao === 'concluido') await sql(`insert into avaliacoes (turno_id, autor, trabalhador_id, empresa_id, estrelas) values ($1,'E',$2,$3,$4)`, [t.id, u, emp, estrelas])
}
async function novoPro() { const u = await novoTrab(); for (let i = 0; i < 5; i++) await passado(u, 100 + i); return u }
const concluir = async (turno) => { await sql(`update turnos set situacao = 'em_turno' where id = $1`, [turno]); await c(dono, 'emp_concluir', { p_turno: turno }) }

before(async () => {
  ({ db } = await abrirBanco()); await sql(`update config set pagamentos_modo = 'simulado'`); await sql(`insert into admins values ('adm@x.com')`)
  adm = (await usuarioPorEmail(db, 'adm@x.com')).id; dono = (await usuarioPorEmail(db, 'dono@x.com')).id
  emp = await c(dono, 'emp_cadastrar', { p: { cnpj: '11.222.333/0001-81', razao_social: 'X Ltda', nome_fantasia: 'Loja X', responsavel: 'Dona X', telefone: '1140000000', loja: { nome: 'Centro', endereco: 'Rua 1', lat: -23.66, lng: -46.53 } } })
  await c(adm, 'adm_decidir_cadastro', { p_tipo: 'empresa', p_id: emp, p_situacao: 'aprovada' })
  loja = (await sql('select id from lojas'))[0].id
  const d = await c(dono, 'emp_depositar', { p_empresa: emp, p_valor: 1000000 }); await c(dono, 'emp_deposito_simular', { p_deposito: d })
})
after(() => db.close())

test('selo Pro: 5 turnos, nota 4,7 ou mais e nenhuma falta em 60 dias', async () => {
  const u = await novoTrab()
  for (let i = 0; i < 4; i++) await passado(u, 100 + i)
  assert.equal(await ehPro(u), false, '4 turnos não bastam')
  await passado(u, 110); assert.equal(await ehPro(u), true)
  await passado(u, 10, 'falta'); assert.equal(await ehPro(u), false, 'falta recente tira o selo')
  await sql(`update turnos set inicio = now() - interval '70 days' where trabalhador_id = $1 and situacao = 'falta'`, [u]); assert.equal(await ehPro(u), true)
  await sql(`update avaliacoes set estrelas = 4 where trabalhador_id = $1 and turno_id in (select turno_id from avaliacoes where trabalhador_id = $1 limit 2)`, [u])
  assert.equal(await ehPro(u), false, 'média 4,6 não basta')
  const p = await c(u, 'trab_pro')
  assert.deepEqual({ pro: p.pro, turnos: p.turnos, min: p.min_turnos, nota: Number(p.nota), falta: p.falta_recente }, { pro: false, turnos: 5, min: 5, nota: 4.6, falta: false })
})

test('taxa: 12% no padrão e 10% para quem é Pro, na vaga, no turno e no pagamento', async () => {
  const comum = await novoTrab(), pro = await novoPro(), v = await vaga({ total: 2 })
  const a = await c(comum, 'trab_vaga', { p_vaga: v }), b = await c(pro, 'trab_vaga', { p_vaga: v })
  assert.deepEqual([a.liquido, b.liquido, b.valor], [17600, 18000, 20000])
  assert.equal((await c(pro, 'trab_vagas', { p: {} })).find((x) => x.id === v).liquido, 18000)
  assert.equal((await c(dono, 'emp_vagas', { p_empresa: emp })).find((x) => x.id === v).liquido, 17600, 'a empresa vê o padrão')
  const p = await c(pro, 'trab_pedir_vaga', { p_vaga: v })
  await c(dono, 'emp_decidir', { p_turno: p.id, p_aprova: true }); await concluir(p.id)
  const t = await c(pro, 'trab_turno', { p_turno: p.id })
  assert.deepEqual([t.liquido, t.repasse.liquido, t.repasse.taxa, Number(t.taxa_pct)], [18000, 18000, 2000, 10])
})

test('vaga só Pro: só Pro vê e pede, e a empresa paga o adicional de R$ 6', async () => {
  const comum = await novoTrab(), pro = await novoPro(), v = await vaga({ so_pro: true })
  assert.equal((await c(comum, 'trab_vagas', { p: {} })).some((x) => x.id === v), false)
  assert.equal((await c(pro, 'trab_vagas', { p: {} })).some((x) => x.id === v), true)
  await recusa(c(comum, 'trab_pedir_vaga', { p_vaga: v }), /só para profissionais Pro/)
  const [antes] = await saldo()
  const p = await c(pro, 'trab_pedir_vaga', { p_vaga: v }); await c(dono, 'emp_decidir', { p_turno: p.id, p_aprova: true })
  assert.deepEqual(await saldo(), [antes - 20600, 20600])
  await concluir(p.id)
  assert.deepEqual(await saldo(), [antes - 20600, 0])
  const f = await c(dono, 'emp_financeiro', { p_empresa: emp })
  assert.equal(f.adicionais, 600)
  assert.equal(f.extrato.filter((m) => m.turno_id === p.id && m.tipo === 'adicional_pro').length, 1)
})

test('vaga só Pro cancelada devolve a diária e o adicional', async () => {
  const pro = await novoPro(), v = await vaga({ so_pro: true }), antes = await saldo()
  const p = await c(pro, 'trab_pedir_vaga', { p_vaga: v }); await c(dono, 'emp_decidir', { p_turno: p.id, p_aprova: true })
  await c(pro, 'trab_cancelar', { p_turno: p.id, p_motivo: 'imprevisto' })
  assert.deepEqual(await saldo(), antes)
})

test('análise: sem pagamento não há adicional', async () => {
  const pro = await novoPro(), v = await vaga({ so_pro: true }), antes = await saldo()
  const p = await c(pro, 'trab_pedir_vaga', { p_vaga: v }); await c(dono, 'emp_decidir', { p_turno: p.id, p_aprova: true })
  await sql(`update turnos set situacao = 'em_analise' where id = $1`, [p.id])
  const [o] = await sql(`insert into ocorrencias (turno_id, aberta_por, caso) values ($1,'E','naofez') returning id`, [p.id])
  await c(adm, 'adm_decidir_ocorrencia', { p_id: o.id, p_pct: 0, p_decisao: 'O serviço não foi feito.' })
  assert.deepEqual(await saldo(), antes)
})

test('empresa chama direto um Pro de perto só em vaga Pro', async () => {
  const comum = await novoTrab(), pro = await novoTrab()
  for (let i = 0; i < 5; i++) await passado(pro, 100 + i)
  await sql(`update turnos set empresa_id = empresa_id where trabalhador_id = $1`, [pro])
  const soPro = await vaga({ so_pro: true }), normal = await vaga()
  const lista = await c(dono, 'emp_pro_perto', { p_vaga: soPro })
  const achado = lista.find((x) => x.id === pro)
  assert.ok(achado); assert.equal(lista.some((x) => x.id === comum), false)
  assert.deepEqual(Object.keys(achado).sort(), ['avaliacoes', 'foto_path', 'id', 'nome', 'nota', 'turnos'])
  assert.equal(achado.nome, 'Pessoa', 'só o primeiro nome')
  await recusa(c(dono, 'emp_pro_perto', { p_vaga: normal }), /só Pro/)
  // quem nunca trabalhou na empresa: Pro de outra empresa
  const [outra] = await sql(`insert into empresas (cnpj, razao_social, nome_fantasia, responsavel, situacao) values ('99','Y','Y','Y','aprovada') returning id`)
  await sql(`update turnos set empresa_id = $2 where trabalhador_id = $1`, [pro, outra.id])
  await recusa(c(dono, 'emp_convidar', { p_vaga: normal, p_trabalhador: pro }), /já trabalhou/)
  await c(dono, 'emp_convidar', { p_vaga: soPro, p_trabalhador: pro })
  const [t] = await sql(`select taxa_pct, adicional from turnos where vaga_id = $1`, [soPro])
  assert.deepEqual([Number(t.taxa_pct), t.adicional], [10, 600])
  await recusa(c(dono, 'emp_convidar', { p_vaga: soPro, p_trabalhador: comum }), /já trabalhou|Pro/)
})

test('equipe ajusta a taxa Pro e o adicional; a taxa Pro nunca passa da padrão', async () => {
  await c(adm, 'adm_config_salvar', { p: { taxa_pro_pct: 20, adicional_pro: 700 } })
  const cfg = await c(null, 'publico_config'); assert.deepEqual([Number(cfg.taxa_pro_pct), cfg.adicional_pro], [20, 700])
  const pro = await novoPro(), v = await vaga()
  assert.equal((await c(pro, 'trab_vaga', { p_vaga: v })).liquido, 17600)
  await c(adm, 'adm_config_salvar', { p: { taxa_pro_pct: 10, adicional_pro: 600 } })
})

test('honestidade: ocorrência da empresa decidida por inteiro contra o profissional tira o selo', async () => {
  const pro = await novoPro(), v = await vaga()
  const p = await c(pro, 'trab_pedir_vaga', { p_vaga: v }); await c(dono, 'emp_decidir', { p_turno: p.id, p_aprova: true })
  await sql(`update turnos set situacao = 'em_analise' where id = $1`, [p.id])
  const [o] = await sql(`insert into ocorrencias (turno_id, aberta_por, caso) values ($1,'E','naofez') returning id`, [p.id])
  assert.equal(await ehPro(pro), true, 'relato ainda sem decisão não pune')
  await c(adm, 'adm_decidir_ocorrencia', { p_id: o.id, p_pct: 0, p_decisao: 'O serviço não foi feito.' })
  assert.equal(await ehPro(pro), false)
  assert.equal((await c(pro, 'trab_pro')).problema_recente, true)
  await sql(`update ocorrencias set resolvida_em = now() - interval '61 days' where id = $1`, [o.id])
  assert.equal(await ehPro(pro), true, 'passado o prazo, volta')
})

test('o dinheiro continua fechando com o adicional Pro', async () => {
  const [r] = await sql(`select (select coalesce(sum(valor),0) from depositos where situacao = 'confirmado') dep,
    (select coalesce(sum(disponivel + reservado),0) from carteira_mov) caixa,
    (select coalesce(-sum(reservado),0) from carteira_mov where tipo in ('pagamento','adicional_pro')) saiu`)
  assert.equal(Number(r.dep), Number(r.caixa) + Number(r.saiu))
})

test('lista de Pro: só dono ou gerente da própria empresa', async () => {
  const v = await vaga({ so_pro: true }), pro = await novoPro(), estranho = (await usuarioPorEmail(db, 'estranho@x.com')).id
  await assert.rejects(c(estranho, 'emp_pro_perto', { p_vaga: v }))
  await assert.rejects(c(pro, 'emp_pro_perto', { p_vaga: v }))
  await assert.rejects(c(null, 'emp_pro_perto', { p_vaga: v }))
})

test('vaga só Pro: a empresa vê o valor que o Pro recebe, inclusive no banner', async () => {
  const v = await vaga({ so_pro: true, banner: 'grande', banner_dias: 1 })
  assert.equal((await c(dono, 'emp_vagas', { p_empresa: emp })).find((x) => x.id === v).liquido, 18000)
  assert.equal((await c(adm, 'adm_banners')).find((x) => x.vaga_id === v).liquido, 18000)
})

test('ocorrência informa o adicional Pro, para a empresa e para a equipe', async () => {
  const pro = await novoPro(), v = await vaga({ so_pro: true })
  const p = await c(pro, 'trab_pedir_vaga', { p_vaga: v }); await c(dono, 'emp_decidir', { p_turno: p.id, p_aprova: true })
  await sql(`update turnos set situacao = 'em_analise' where id = $1`, [p.id])
  await sql(`insert into ocorrencias (turno_id, aberta_por, caso) values ($1,'E','naofez')`, [p.id])
  assert.equal((await c(adm, 'adm_ocorrencias')).find((x) => x.turno_id === p.id).adicional, 600)
  assert.equal((await c(dono, 'ocorrencia', { p_turno: p.id, p_lado: 'E' })).adicional, 600)
})
