import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { nota } from '../contrato'
import { dataBR, faz, mascaraCNPJ, mascaraCPF, mascaraFone } from '../lib/formato'
import { useAcao } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { EmpresaAdmin, TrabAdmin } from '../tipos'
import { Abas, Alerta, Avatar, Botao, Estado, Etiqueta, Linha, LogoEmpresa, Topo, Vazio } from '../ui/Basicos'
import { Confirmar, Janela } from '../ui/Janela'
import { Documento } from './Documento'

type Tipo = 'trabalhador' | 'empresa'
type Item = { tipo: 'trabalhador'; x: TrabAdmin } | { tipo: 'empresa'; x: EmpresaAdmin }
const ROT: Record<string, [string, '' | 'ok' | 'espera' | 'nao']> = { incompleto: ['Incompleto', ''], em_analise: ['Em análise', 'espera'], aprovado: ['Aprovado', 'ok'], aprovada: ['Aprovada', 'ok'], recusado: ['Recusado', 'nao'], recusada: ['Recusada', 'nao'], bloqueado: ['Bloqueado', 'nao'], bloqueada: ['Bloqueada', 'nao'] }

export default function Cadastros({ tipo }: { tipo: Tipo }) {
  const trab = tipo === 'trabalhador', fim = trab ? 'o' : 'a', [sit, setSit] = useState('em_analise'), [txt, setTxt] = useState(''), [busca, setBusca] = useState(''), [sel, setSel] = useState('')
  useEffect(() => { const t = setTimeout(() => setBusca(txt.trim()), 450); return () => clearTimeout(t) }, [txt])
  // sem repetição automática: cada consulta fica registrada na auditoria
  const q = useQuery({ queryKey: ['adm_cadastros', tipo, sit, busca], queryFn: () => rpc<(TrabAdmin | EmpresaAdmin)[]>('adm_cadastros', { p_tipo: tipo, p_situacao: sit || null, p_q: busca }), placeholderData: keepPreviousData, refetchOnWindowFocus: false })
  const itens = (q.data ?? []).map((x) => ({ tipo, x }) as Item), aberto = itens.find((i) => i.x.id === sel)
  return (<><Topo titulo={trab ? 'Trabalhadores' : 'Empresas'} sub="Cada consulta fica registrada na auditoria." />
    <Abas rotulo="Situação" atual={sit} muda={setSit} itens={[['em_analise', 'Para conferir'], ['aprovad' + fim, 'Aprovad' + fim + 's'], ['recusad' + fim, 'Recusad' + fim + 's'], ['bloquead' + fim, 'Bloquead' + fim + 's'], ['', 'Todos']]} />
    <div className="filtros"><div className="busca"><Search size={18} aria-hidden /><input type="search" aria-label="Buscar" placeholder={trab ? 'Nome ou CPF (só números)' : 'Nome ou CNPJ (sem pontos)'} value={txt} onChange={(e) => setTxt(e.target.value)} /></div></div>
    <Estado q={q} alto={72}>{() => itens.length ? <div className="cartao pessoas grande">{itens.map((i) => { const n = i.tipo === 'empresa' ? i.x.nome_fantasia : i.x.nome, novos = i.x.documentos.filter((d) => d.situacao === 'em_analise').length; return <button key={i.x.id} onClick={() => setSel(i.x.id)}>{i.tipo === 'empresa' ? <LogoEmpresa nome={n} path={i.x.logo_path} t={44} /> : <Avatar nome={n} foto={i.x.foto_path} t={44} />}<span><strong>{n}</strong><small>{i.tipo === 'empresa' ? `${mascaraCNPJ(i.x.cnpj)}, ${i.x.segmento}` : i.x.email}, {faz(i.x.criado_em)}</small></span>{novos > 0 && <Etiqueta>{novos} doc. para ver</Etiqueta>}<Etiqueta cor={ROT[i.x.situacao][1]}>{ROT[i.x.situacao][0]}</Etiqueta></button> })}</div> : <div className="cartao"><Vazio img="trofeu" titulo={sit === 'em_analise' && !busca ? 'Fila zerada' : 'Ninguém encontrado'} /></div>}</Estado>
    {aberto && <Ficha i={aberto} fechar={() => setSel('')} />}</>)
}
function Ficha({ i, fechar }: { i: Item; fechar: () => void }) {
  const emp = i.tipo === 'empresa', fim = emp ? 'a' : 'o', nome = i.tipo === 'empresa' ? i.x.nome_fantasia : i.x.nome, [nega, setNega] = useState<'' | 'recusad' | 'bloquead'>(''), s = i.x.situacao, aprovado = s.startsWith('aprovad')
  const decidir = useAcao(({ r, m }: { r: string; m?: string }) => rpc('adm_decidir_cadastro', { p_tipo: i.tipo, p_id: i.x.id, p_situacao: r + fim, p_motivo: m ?? '' }), { ok: (_, a) => a.r === 'aprovad' ? `${nome}: cadastro aprovado.` : 'Decisão registrada. A pessoa foi avisada.', depois: () => { setNega(''); fechar() } })
  const docs = i.x.documentos
  return <Janela gaveta larga titulo={nome} sub={<Etiqueta cor={ROT[s][1]}>{ROT[s][0]}</Etiqueta>} fechar={fechar} rodape={<>{!s.startsWith('bloquead') && <Botao tipo="perigo" disabled={decidir.isPending} onClick={() => setNega('bloquead')}>Bloquear</Botao>}{s === 'em_analise' && <Botao tipo="claro" disabled={decidir.isPending} onClick={() => setNega('recusad')}>Recusar</Botao>}{!aprovado && s !== 'incompleto' && <Botao ocupado={decidir.isPending && !nega} onClick={() => decidir.mutate({ r: 'aprovad' })}>{s.startsWith('bloquead') ? 'Desbloquear e aprovar' : 'Aprovar cadastro'}</Botao>}</>}>
    <div className="pilha">{i.x.motivo && <Alerta cor="nao"><strong>Motivo atual:</strong> {i.x.motivo}</Alerta>}
      <div className="g2"><section><h2>Dados</h2>{i.tipo === 'empresa' ? <><Linha r="Razão social">{i.x.razao_social}</Linha><Linha r="CNPJ">{mascaraCNPJ(i.x.cnpj)}</Linha><Linha r="Responsável">{i.x.responsavel}</Linha><Linha r="Telefone">{mascaraFone(i.x.telefone)}</Linha><Linha r="Ramo">{i.x.segmento}</Linha><Linha r="Acesso">{i.x.donos?.join(', ')}</Linha></> : <><Linha r="CPF">{mascaraCPF(i.x.cpf ?? '')}</Linha><Linha r="Nascimento">{i.x.nascimento.split('-').reverse().join('/')}</Linha><Linha r="Celular">{mascaraFone(i.x.telefone)}</Linha><Linha r="E-mail">{i.x.email}</Linha></>}<Linha r="Nota">{nota(i.x.nota)}</Linha><Linha r="Cadastro">{dataBR(i.x.criado_em)}</Linha></section>
        <section><h2>{emp ? 'Lojas' : 'Perfil'}</h2>{i.tipo === 'empresa' ? (i.x.lojas ?? []).map((l) => <Linha key={l.id} r={<strong>{l.nome}</strong>}>{[l.endereco, l.bairro, l.cidade].filter(Boolean).join(', ')}</Linha>) : [i.x.resumo, i.x.experiencias, i.x.cursos].filter(Boolean).map((t, k) => <p key={k} className="linhas">{t}</p>)}{i.tipo === 'empresa' && i.x.apresentacao && <p>{i.x.apresentacao}</p>}</section></div>
      <h2>Documentos</h2>{docs.length ? <div className="docs-adm">{docs.map((d) => <Documento key={d.id} d={d} />)}</div> : <Alerta>Nenhum documento enviado ainda.</Alerta>}
      {emp && s === 'em_analise' && <Alerta cor="info">Confira no site da Receita se o CNPJ está ativo e se o responsável aparece no quadro de sócios ou tem autorização.</Alerta>}</div>
    {nega && <Confirmar titulo={nega === 'recusad' ? 'Recusar cadastro?' : `Bloquear ${nome}?`} acao={nega === 'recusad' ? 'Recusar' : 'Bloquear'} perigo ocupado={decidir.isPending} fechar={() => setNega('')} confirma={(m) => decidir.mutate({ r: nega, m })} motivo={{ rotulo: 'Motivo (a pessoa vai ler)', min: 5 }}><p>{nega === 'recusad' ? 'A pessoa recebe o motivo para corrigir.' : emp ? 'A empresa deixa de publicar e as vagas dela somem do app. Turnos já confirmados continuam: confira se precisa agir neles.' : 'A pessoa não consegue mais pedir vagas. Turnos já confirmados continuam: confira se precisa agir neles.'}</p></Confirmar>}</Janela>
}
