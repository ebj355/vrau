import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Plus } from 'lucide-react'
import type { Papel } from '../contrato'
import { plural } from '../lib/formato'
import { useAcao } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { Loja, Membro } from '../tipos'
import { Avatar, Botao, Etiqueta, Interruptor, LogoEmpresa, Quem, Topo } from '../ui/Basicos'
import { Campo, Escolha } from '../ui/Campos'
import { CamposLoja, faltaNaLoja, lojaVazia, type DadosLoja } from '../ui/CamposLoja'
import { Confirmar, Janela } from '../ui/Janela'
import { Tabela } from '../ui/Tabela'
import { useSessao } from '../lib/sessao'
import { usePortal, useVagas } from './contexto'
import { TrocarLogo } from './TrocarLogo'

export const PAPEL: Record<Papel, [string, string]> = { dono: ['Dono da conta', 'Vê e faz tudo.'], gerente: ['Gerente', 'Cuida de vagas, candidatos e turnos. Não vê o financeiro.'], financeiro: ['Financeiro', 'Cuida de depósitos e extrato. Não mexe em vagas.'] }
export default function Lojas() {
  const { empresa: e, pode, setLoja } = usePortal(), { sessao } = useSessao(), vagas = useVagas().data, [form, setForm] = useState<DadosLoja | null>(null), [conv, setConv] = useState(false), [tira, setTira] = useState<Membro | null>(null)
  const remover = useAcao((m: string) => rpc('emp_remover_usuario', { p_empresa: e.id, p_membro: m }), { ok: 'Acesso removido.', depois: () => setTira(null) })
  return (<><Topo titulo="Lojas e usuários">{pode.dono && <><Botao tipo="claro" onClick={() => setConv(true)}>Convidar usuário</Botao><Botao icone={<Plus size={18} aria-hidden />} onClick={() => setForm(lojaVazia)}>Adicionar loja</Botao></>}</Topo>
    <div className="cartoes">{e.lojas.map((l) => <article className="cartao loja-cartao" key={l.id}><Quem img={<LogoEmpresa nome={e.nome_fantasia} path={e.logo_path} t={48} />} nome={l.nome} sub={l.responsavel || 'Sem responsável'} />{!l.ativa && <Etiqueta>Desativada</Etiqueta>}<p className="endereco"><MapPin size={17} aria-hidden /><span>{[l.endereco, l.bairro, l.cidade].filter(Boolean).join(', ')}</span></p><p className="ap">{plural(vagas?.filter((v) => v.loja_id === l.id && v.aba === 'aberta').length ?? 0, 'vaga aberta', 'vagas abertas')}</p><div className="chips"><Link className="bt claro pq" to="/painel/quadro" onClick={() => setLoja(l.id)}>Ver horários</Link>{pode.dono && <Botao pequeno tipo="claro" onClick={() => setForm(paraForm(l))}>Editar</Botao>}</div></article>)}</div>
    {pode.dono && <><h2 className="secao">Logo da empresa</h2><TrocarLogo />
      <h2 className="secao">Quem acessa</h2><Tabela legenda="Usuários" linhas={e.membros} chave={(m) => m.id} colunas={[{ t: 'Pessoa', r: (m) => <Quem img={<Avatar nome={m.nome || m.email} />} nome={m.nome || m.email} sub={m.nome ? m.email : undefined} /> }, { t: 'Papel', r: (m) => PAPEL[m.papel][0] }, { t: 'Lojas', r: (m) => e.lojas.find((l) => l.id === m.loja_id)?.nome ?? 'Todas' }, { t: 'Acesso', r: (m) => m.entrou ? <Etiqueta cor="ok">Ativo</Etiqueta> : <Etiqueta cor="espera">Convite enviado</Etiqueta> }, { t: '', dir: true, r: (m) => m.email === sessao?.email ? <span className="ap">Você</span> : <Botao pequeno tipo="claro" onClick={() => setTira(m)}>Remover</Botao> }]} />
      <p className="ap" style={{ marginTop: 10 }}>O convite vale quando a pessoa entra no site com o e-mail convidado. Avise-a: o Vrau ainda não envia e-mail de convite.</p></>}
    {form && <FormLoja inicial={form} fechar={() => setForm(null)} />}{conv && <Convidar fechar={() => setConv(false)} />}
    {tira && <Confirmar titulo="Remover acesso?" acao="Remover" perigo ocupado={remover.isPending} fechar={() => setTira(null)} confirma={() => remover.mutate(tira.id)}><p><strong>{tira.nome || tira.email}</strong> deixa de ver esta empresa na hora.</p></Confirmar>}</>)
}
const paraForm = (l: Loja): DadosLoja => ({ id: l.id, nome: l.nome, cep: l.cep, endereco: l.endereco, bairro: l.bairro, cidade: l.cidade, uf: l.uf, responsavel: l.responsavel, lat: l.lat, lng: l.lng, ativa: l.ativa })
function FormLoja({ inicial, fechar }: { inicial: DadosLoja; fechar: () => void }) {
  const { empresa } = usePortal(), [v, setV] = useState(inicial), [erro, setErro] = useState('')
  const salvar = useAcao(() => rpc('emp_loja_salvar', { p_empresa: empresa.id, p: v }), { ok: inicial.id ? 'Loja atualizada.' : 'Loja adicionada.', depois: fechar })
  return <Janela larga titulo={inicial.id ? 'Editar loja' : 'Adicionar loja'} fechar={fechar} rodape={<><Botao tipo="claro" onClick={fechar}>Voltar</Botao><Botao ocupado={salvar.isPending} onClick={() => { const f = faltaNaLoja(v); if (f) setErro(f); else salvar.mutate() }}>Salvar loja</Botao></>}><div className="pilha">{erro && <p className="erro" role="alert">{erro}</p>}<CamposLoja v={v} muda={(m) => { setV((a) => ({ ...a, ...m })); setErro('') }} />{inicial.id && <Interruptor visivel rotulo="Loja ativa (aparece ao criar vagas)" on={v.ativa ?? true} muda={(ativa) => setV({ ...v, ativa })} />}</div></Janela>
}
function Convidar({ fechar }: { fechar: () => void }) {
  const { empresa } = usePortal(), [v, setV] = useState({ p_nome: '', p_email: '', p_papel: 'gerente' as Papel, p_loja: '' })
  const convidar = useAcao(() => rpc('emp_convidar_usuario', { p_empresa: empresa.id, ...v, p_loja: v.p_loja || null }), { ok: 'Convite criado. Peça para a pessoa entrar com esse e-mail.', depois: fechar })
  return <Janela titulo="Convidar usuário" fechar={fechar}><form className="pilha" onSubmit={(e) => { e.preventDefault(); convidar.mutate() }}><Campo rotulo="Nome" value={v.p_nome} maxLength={80} onChange={(e) => setV({ ...v, p_nome: e.target.value })} /><Campo rotulo="E-mail" type="email" required value={v.p_email} onChange={(e) => setV({ ...v, p_email: e.target.value })} dica="A pessoa entra com este e-mail e um código." /><fieldset><legend>O que ela pode fazer</legend><div className="opcoes una">{(Object.keys(PAPEL) as Papel[]).map((p) => <button key={p} type="button" aria-pressed={v.p_papel === p} onClick={() => setV({ ...v, p_papel: p })}><span><strong>{PAPEL[p][0]}</strong><small>{PAPEL[p][1]}</small></span></button>)}</div></fieldset>{v.p_papel === 'gerente' && <Escolha rotulo="Loja" value={v.p_loja} opcoes={[['', 'Todas as lojas'], ...empresa.lojas.map((l) => [l.id, l.nome] as [string, string])]} onChange={(e) => setV({ ...v, p_loja: e.target.value })} />}<Botao type="submit" ocupado={convidar.isPending}>Convidar</Botao></form></Janela>
}
