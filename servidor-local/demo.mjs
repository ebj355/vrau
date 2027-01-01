// Vrau · dados fictícios para o teste local. Nunca roda no Supabase.
import { chamar, usuarioPorEmail } from './base.mjs'
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const cpf = (n) => { const d = String(n).padStart(9, '0').split('').map(Number); for (const k of [9, 10]) d.push(((d.slice(0, k).reduce((s, x, i) => s + x * (k + 1 - i), 0) * 10) % 11) % 10); return d.join('') }
const cnpj = (n) => { const d = (String(n).padStart(8, '0') + '0001').split('').map(Number); for (const k of [12, 13]) { let s = 0, w = 2; for (let i = k - 1; i >= 0; i--) { s += d[i] * w; w = w === 9 ? 2 : w + 1 } d.push(s % 11 < 2 ? 0 : 11 - (s % 11)) } return d.join('') }
export const diaSP = (mais) => new Date(Date.now() + mais * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
const LAT = -23.6639, LNG = -46.5383 // centro de Santo André
const pos = (x, y) => ({ lat: LAT - y / 111, lng: LNG + x / 101.7 })

const EMPRESAS = [
  ['empresa@vrau.local', 'Mercado Bom Dia', 'Mercado', 'Roberta Dias', 'bomdia', [['Loja Centro', 'Rua das Flores, 120', 'Centro', 0.9, -0.8], ['Loja Vila Nova', 'Av. Central, 850', 'Vila Nova', -1.4, 1.6]]],
  ['atacado@vrau.local', 'Atacado Sul', 'Atacado', 'Marcelo Pires', 'atacado', [['Matriz', 'Av. dos Estados, 4000', 'Santa Teresinha', -3, 1.6]]],
  ['cantina@vrau.local', 'Cantina da Praça', 'Restaurante', 'Sônia Matos', 'cantina', [['Cantina', 'Praça do Carmo, 45', 'Centro', 0.3, 0.7]]],
  ['padaria@vrau.local', 'Padaria Central', 'Padaria', 'Célia Ramos', 'padaria', [['Padaria', 'Rua do Pão, 88', 'Jardim', -1.4, -1.9]]],
  ['ipe@vrau.local', 'Restaurante Ipê', 'Restaurante', 'Hugo Lemos', 'ipe', [['Salão', 'Rua do Ipê, 45', 'Campestre', 2, -2.5]]],
  ['clinica@vrau.local', 'Clínica Vida', 'Clínica', 'Lia Moura', 'clinica', [['Unidade 1', 'Rua da Saúde, 300', 'Bairro Jardim', 1.5, 4]]],
  ['farmacia@vrau.local', 'Farmácia Rápida', 'Farmácia', 'Rui Teles', 'farmacia', [['Loja 1', 'Av. Portugal, 77', 'Centro', -0.6, 1.2]]],
]
const PESSOAS = [
  ['trabalhador@vrau.local', 'Maria Souza', 'maria', 'Tenho 2 anos em cozinha e atendimento.', 'Manipulação de alimentos', 'Atendente, lanchonete, 1 ano\nAuxiliar, restaurante, 2 anos'],
  ['joao@vrau.local', 'João Lima', null, 'Gosto de atendimento e caixa.', '', 'Operador de caixa, mercado, 1 ano'],
  ['ana@vrau.local', 'Ana Paula Reis', null, 'Atendimento ao público e reposição.', '', 'Atendente, padaria, 2 anos'],
  ['rafael@vrau.local', 'Rafael Nunes', null, 'Reposição e controle de validade.', '', 'Repositor, mercado, 1 ano'],
  ['pro@vrau.local', 'Carla Mendes', null, 'Cozinha e atendimento, sempre no horário.', 'Manipulação de alimentos', 'Cozinheira, restaurante, 3 anos'],
]
// empresa, loja, função, dias à frente, entrada, saída, intervalo, valor, pessoas, currículo, modo, banner, só Pro
const VAGAS = [
  [0, 0, 'atendente', 1, '08:00', '16:00', 60, 16000, 2, false, 'analise', 'grande'], [0, 0, 'caixa', 2, '09:00', '15:00', 15, 13000, 1, false, 'analise', 'pequeno'],
  [0, 1, 'repositor', 3, '06:00', '12:00', 15, 12000, 3, false, 'imediata', ''], [1, 0, 'repositor', 1, '06:00', '12:00', 15, 12500, 2, false, 'imediata', ''],
  [2, 0, 'garcom', 1, '18:00', '23:00', 15, 18000, 2, false, 'analise', 'grande'], [2, 0, 'aux_cozinha', 2, '17:00', '23:00', 15, 14000, 1, false, 'imediata', 'pequeno'],
  [3, 0, 'caixa', 1, '13:00', '19:00', 15, 12000, 1, false, 'imediata', 'pequeno'], [4, 0, 'cozinheiro', 2, '11:00', '19:00', 60, 24000, 1, true, 'analise', ''],
  [5, 0, 'limpeza', 3, '08:00', '14:00', 15, 13000, 1, false, 'analise', ''], [6, 0, 'motoboy', 2, '18:00', '23:00', 15, 16000, 1, false, 'analise', 'pequeno'],
  [0, 0, 'cozinheiro', 2, '10:00', '18:00', 60, 20000, 2, false, 'analise', '', true],
]

export async function semear(db, pastaArquivos, demoDir) {
  const sql = (q, p) => db.query(q, p)
  await sql(`update config set ambiente = 'local', pagamentos_modo = 'simulado', raio_checkin_m = 50000`) // no teste, qualquer lugar da região vale como chegada
  await sql(`insert into admins (email, nome) values ('equipe@vrau.local', 'Equipe Vrau') on conflict do nothing`)
  const admin = (await usuarioPorEmail(db, 'equipe@vrau.local')).id
  const arquivo = (balde, uid, nome) => { // copia a imagem de demonstração para a pasta da pessoa
    const de = path.join(demoDir, nome + '.png'); if (!existsSync(de)) return null
    const para = path.join(pastaArquivos, balde, uid); mkdirSync(para, { recursive: true }); cpSync(de, path.join(para, nome + '.png')); return `${uid}/${nome}.png`
  }
  const trab = []
  for (const [i, [email, nome, foto, resumo, cursos, experiencias]] of PESSOAS.entries()) {
    const u = (await usuarioPorEmail(db, email)).id
    await chamar(db, u, 'trab_salvar_cadastro', { p: { nome, cpf: cpf(111222330 + i), nascimento: '1996-04-1' + i, telefone: '1190000000' + i } })
    const p = pos(i * 0.4, i * 0.3), f = foto && arquivo('publico', u, foto)
    await chamar(db, u, 'trab_salvar_perfil', { p: { resumo, cursos, experiencias, chave_pix: email, base_endereco: 'Centro, Santo André', base_lat: p.lat, base_lng: p.lng, raio_km: 10, ...(f ? { foto_path: f } : {}) } })
    for (const tipo of ['identidade', 'selfie']) await chamar(db, u, 'enviar_documento', { p_tipo: tipo, p_path: arquivo('documentos', u, 'documento-exemplo') ?? `${u}/exemplo.png` })
    await chamar(db, u, 'trab_enviar_para_analise'); await chamar(db, admin, 'adm_decidir_cadastro', { p_tipo: 'trabalhador', p_id: u, p_situacao: 'aprovado' }); trab.push(u)
  }
  const emp = []
  for (const [i, [email, nome, seg, resp, logo, lojas]] of EMPRESAS.entries()) {
    const u = (await usuarioPorEmail(db, email)).id
    const loja = ([n, e, b, x, y]) => ({ nome: n, endereco: e, bairro: b, cidade: 'Santo André', uf: 'SP', cep: '09000000', responsavel: resp, ...pos(x, y) })
    const id = await chamar(db, u, 'emp_cadastrar', { p: { cnpj: cnpj(11222330 + i), razao_social: nome + ' Ltda', nome_fantasia: nome, segmento: seg, responsavel: resp, telefone: '1140000000', loja: loja(lojas[0]) } })
    for (const l of lojas.slice(1)) await chamar(db, u, 'emp_loja_salvar', { p_empresa: id, p: loja(l) })
    const lg = arquivo('publico', u, logo); await chamar(db, u, 'emp_salvar', { p_empresa: id, p: { apresentacao: `${seg} de bairro em Santo André. Empresa fictícia.`, ...(lg ? { logo_path: lg } : {}) } })
    await chamar(db, admin, 'adm_decidir_cadastro', { p_tipo: 'empresa', p_id: id, p_situacao: 'aprovada' })
    const d = await chamar(db, u, 'emp_depositar', { p_empresa: id, p_valor: i ? 200000 : 500000 }); await chamar(db, u, 'emp_deposito_simular', { p_deposito: d })
    emp.push({ id, u, lojas: (await sql('select id from lojas where empresa_id = $1 order by criado_em', [id])).rows.map((r) => r.id) })
  }
  await chamar(db, emp[0].u, 'emp_convidar_usuario', { p_empresa: emp[0].id, p_email: 'gerente@vrau.local', p_papel: 'gerente', p_loja: emp[0].lojas[1], p_nome: 'Paulo Vieira' })
  // histórico: turnos já feitos, com pagamento e avaliação (gravados com data passada)
  const hist = [[0, 0, 0, 'atendente', 40, 5, 'Me explicaram tudo no começo do turno.', 5], [1, 0, 0, 'caixa', 9, 4, 'Bom ambiente. O intervalo atrasou um pouco.', 5], [2, 0, 1, 'atendente', 16, 5, 'Equipe muito atenciosa.', 5], [3, 0, 1, 'repositor', 23, 5, '', 4], [0, 3, 0, 'caixa', 33, 5, 'Padaria organizada.', 5], [1, 4, 0, 'garcom', 12, 5, 'Pagamento certinho.', 5], [2, 2, 0, 'garcom', 6, 5, 'Voltaria com certeza.', 5], [1, 0, 1, 'caixa', 37, 4, '', 5], [2, 0, 0, 'repositor', 44, 5, '', 5],
    // cinco turnos bem avaliados: a conta pro@vrau.local já tem o selo
    [4, 0, 0, 'atendente', 52, 5, '', 5], [4, 1, 0, 'repositor', 58, 5, '', 5], [4, 2, 0, 'garcom', 66, 5, '', 5], [4, 3, 0, 'caixa', 74, 5, '', 5], [4, 4, 0, 'cozinheiro', 81, 5, '', 5]]
  for (const [t, e, l, cat, dias, notaT, txt, notaE] of hist) {
    const E = emp[e], val = 15000
    const v = (await sql(`insert into vagas (empresa_id, loja_id, categoria_id, inicio, fim, intervalo_min, valor, taxa_pct, total) values ($1,$2,$3, date_trunc('hour', now()) - make_interval(days => $4), date_trunc('hour', now()) - make_interval(days => $4) + interval '8 hours', 60, $5, 12, 1) returning id`, [E.id, E.lojas[l], cat, dias, val])).rows[0].id
    const x = (await sql(`insert into turnos (vaga_id, empresa_id, trabalhador_id, inicio, fim, situacao, valor, taxa_pct, dist_km, cod_trab, cod_emp, criado_em, chegada_em, inicio_em) select id, empresa_id, $2, inicio, fim, 'em_turno', valor, taxa_pct, 1.2, '0000', '0000', inicio - interval '2 days', inicio, inicio from vagas where id = $1 returning id`, [v, trab[t]])).rows[0].id
    await sql(`select interno.mover($1, 'reserva', $2::int, $3::int, 'Diária reservada', $4)`, [E.id, -val, val, x])
    await chamar(db, E.u, 'emp_concluir', { p_turno: x })
    await sql(`update repasses set criado_em = t.fim, pago_em = t.fim from turnos t where t.id = turno_id and turno_id = $1`, [x])
    await chamar(db, trab[t], 'avaliar', { p_turno: x, p_lado: 'T', p_estrelas: notaT, p_tags: ['Tratamento', 'Ambiente'], p_comentario: txt })
    await chamar(db, E.u, 'avaliar', { p_turno: x, p_lado: 'E', p_estrelas: notaE, p_comentario: 'Pontual e dedicada(o).' })
  }
  await chamar(db, emp[0].u, 'emp_favoritar', { p_empresa: emp[0].id, p_trabalhador: trab[0], p_on: true })
  await sql('update notificacoes set lida_em = now()')
  await renovarVagas(db)
  await chamar(db, trab[1], 'trab_pedir_vaga', { p_vaga: (await sql(`select id from vagas where empresa_id = $1 and categoria_id = 'atendente' and inicio > now()`, [emp[0].id])).rows[0].id, p_recado: 'Tenho disponibilidade o dia todo.' })
}

// Se as vagas de exemplo já venceram, publica outras com datas novas.
export async function renovarVagas(db) {
  if ((await db.query(`select count(*)::int n from vagas where inicio > now() and situacao = 'aberta'`)).rows[0].n >= 4) return
  const admin = (await usuarioPorEmail(db, 'equipe@vrau.local')).id
  for (const [e, l, cat, dias, entrada, saida, intervalo_min, valor, total, pede_curriculo, modo, banner, so_pro] of VAGAS) {
    const u = (await usuarioPorEmail(db, EMPRESAS[e][0])).id
    const E = (await db.query(`select m.empresa_id id, array(select id::text from lojas where empresa_id = m.empresa_id order by criado_em) lojas from membros m where usuario_id = $1 and papel = 'dono'`, [u])).rows[0]
    if (!E) continue
    try {
      await chamar(db, u, 'emp_publicar_vaga', { p_empresa: E.id, p: { loja_id: E.lojas[l], categoria_id: cat, data: diaSP(dias), entrada, saida, intervalo_min, valor, total, pede_curriculo, modo, banner, so_pro, banner_dias: 3, requisitos: cat === 'motoboy' ? 'Moto e colete regulares.' : 'Calça comprida e sapato fechado.', equipamentos: cat === 'motoboy' ? 'Baú da empresa; moto própria.' : 'A empresa fornece avental e luvas.' } })
    } catch (x) { console.warn('Vaga de exemplo não publicada:', x.message) }
  }
  for (const b of (await db.query(`select id from banners where situacao = 'em_analise'`)).rows) await chamar(db, admin, 'adm_decidir_banner', { p_id: b.id, p_ok: true })
}
