import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { mascaraCNPJ, mascaraFone, nomeMes, plural } from '../lib/formato'
import { useAcao, useConfig, useRpc } from '../lib/consultas'
import { useSessao } from '../lib/sessao'
import { rpc } from '../lib/supabase'
import { SEGMENTOS } from '../publico/segmentos'
import { BotaoExcluirConta } from '../publico/BotaoExcluirConta'
import type { PessoaEquipe } from '../tipos'
import { aviso } from '../ui/Avisos'
import { Abas, Avatar, Botao, Estado, Etiqueta, Linha, Quem, Topo } from '../ui/Basicos'
import { Area, Campo, Escolha } from '../ui/Campos'
import { DocumentosEmpresa } from '../ui/DocumentosEmpresa'
import { usePortal } from './contexto'
import { PAPEL } from './Lojas'

type Aba = 'empresa' | 'verificacao' | 'limite' | 'conta'
export default function Config() {
  const { pode } = usePortal(), [aba, setAba] = useState<Aba>(pode.dono ? 'empresa' : 'limite')
  return (<><Topo titulo="Configurações" /><Abas rotulo="Configurações" atual={aba} muda={setAba} itens={[...(pode.dono ? [['empresa', 'Empresa'], ['verificacao', 'Verificação']] as [Aba, string][] : []), ['limite', 'Limite por profissional'], ['conta', 'Minha conta']]} /><div className="medio">{aba === 'empresa' ? <DadosEmpresa /> : aba === 'verificacao' ? <Verificacao /> : aba === 'limite' ? <Limite /> : <Conta />}</div></>)
}
function DadosEmpresa() {
  const { empresa: e } = usePortal(), [v, setV] = useState({ nome_fantasia: e.nome_fantasia, segmento: e.segmento, telefone: mascaraFone(e.telefone), apresentacao: e.apresentacao })
  const salvar = useAcao(() => rpc('emp_salvar', { p_empresa: e.id, p: v }), { ok: 'Dados salvos.' })
  return <form className="cartao pilha" onSubmit={(x) => { x.preventDefault(); salvar.mutate() }}><Campo rotulo="Nome fantasia" maxLength={60} value={v.nome_fantasia} onChange={(x) => setV({ ...v, nome_fantasia: x.target.value })} /><div className="g2"><Escolha rotulo="Ramo" value={v.segmento} opcoes={[...new Set([v.segmento, ...SEGMENTOS])].filter(Boolean)} onChange={(x) => setV({ ...v, segmento: x.target.value })} /><Campo rotulo="Telefone" type="tel" value={v.telefone} onChange={(x) => setV({ ...v, telefone: mascaraFone(x.target.value) })} /></div><Area rotulo="Apresentação no app" rows={4} maxLength={600} value={v.apresentacao} dica={`${v.apresentacao.length} de 600`} onChange={(x) => setV({ ...v, apresentacao: x.target.value })} /><div className="chips"><Botao type="submit" ocupado={salvar.isPending}>Salvar</Botao><Link className="lk" to="/painel/lojas">Trocar o logo</Link></div></form>
}
function Verificacao() {
  const { empresa: e } = usePortal(), rot = { em_analise: ['Em análise', 'espera'], aprovada: ['Aprovada', 'ok'], recusada: ['Recusada', 'nao'], bloqueada: ['Bloqueada', 'nao'] } as const
  return <div className="pilha"><section className="cartao"><Linha r="Situação"><Etiqueta cor={rot[e.situacao][1]}>{rot[e.situacao][0]}</Etiqueta></Linha>{e.motivo && <Linha r="Motivo">{e.motivo}</Linha>}<Linha r="CNPJ">{mascaraCNPJ(e.cnpj)}</Linha><Linha r="Razão social">{e.razao_social}</Linha><Linha r="Responsável">{e.responsavel}</Linha><p className="ap" style={{ marginTop: 10 }}>Para corrigir CNPJ, razão social ou responsável, fale com a <Link to="/painel/ajuda">Ajuda</Link>.</p></section><section className="cartao"><h2>Documentos</h2><DocumentosEmpresa empresa={e.id} docs={e.documentos} /></section></div>
}
function Limite() {
  const { empresa, pode } = usePortal(), lim = useConfig().data?.limite_turnos_mes, q = useRpc<PessoaEquipe[]>('emp_equipe', { p_empresa: empresa.id }, { ligada: pode.vagas })
  return <section className="cartao pilha"><p>Cada profissional pode fazer até <strong>{lim ? plural(lim, 'turno', 'turnos') : '...'} por mês</strong> com a sua empresa, somando todas as lojas. A regra é do Vrau e vale para todas as empresas.</p>{pode.vagas && <Estado q={q}>{(l) => { const m = l.filter((p) => p.no_mes); return m.length ? <div>{m.map((p) => <div className="linha-pessoa" key={p.id}><Quem img={<Avatar nome={p.nome} foto={p.foto_path} t={36} />} nome={p.nome} /><Etiqueta cor={p.no_mes >= p.limite_mes ? 'nao' : 'ok'}>{p.no_mes} de {p.limite_mes} em {nomeMes()}</Etiqueta></div>)}</div> : <p className="ap">Ninguém trabalhou com você em {nomeMes()} ainda.</p> }}</Estado>}</section>
}
function Conta() {
  const { empresa } = usePortal(), { sessao, sair } = useSessao(), ir = useNavigate()
  return <div className="pilha"><section className="cartao pilha"><div><Linha r="E-mail de acesso">{sessao?.email}</Linha><Linha r={`Papel em ${empresa.nome_fantasia}`}>{PAPEL[empresa.papel][0]}</Linha></div><div className="chips"><Botao tipo="claro" onClick={() => void sair()}>Sair deste computador</Botao><Link className="bt texto" to="/cadastro?nova=1">Cadastrar outra empresa</Link></div></section><section className="cartao pilha"><h2>Excluir conta</h2><p>Apaga seu acesso e seus dados. Precisa estar sem turnos em aberto e sem saldo. <Link to="/excluir-conta">Entenda o que acontece</Link></p><div><BotaoExcluirConta feito={() => { aviso('Conta excluída.'); ir('/') }} /></div></section></div>
}
