import { lazy, Suspense, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { BriefcaseBusiness, CalendarCheck, CalendarRange, ChartColumn, CircleHelp, Heart, House, Megaphone, Network, Settings, Star, Store, UsersRound, Wallet } from 'lucide-react'
import type { EmpresaResumo, Notificacao, TurnoEmpresa } from '../contrato'
import { useAcao, useRpc } from '../lib/consultas'
import { useSessao } from '../lib/sessao'
import { rpc } from '../lib/supabase'
import type { Empresa } from '../tipos'
import { aviso } from '../ui/Avisos'
import { Alerta, Esqueleto, Falhou, LogoEmpresa } from '../ui/Basicos'
import { Confirmar } from '../ui/Janela'
import { Lateral } from '../ui/Lateral'
import { Sino } from '../ui/Sino'
import { PortalCtx, useTurnos, usePortal, daLoja, type BaseVaga, type Portal } from './contexto'

const Inicio = lazy(() => import('./Inicio')), Vagas = lazy(() => import('./Vagas')), Candidatos = lazy(() => import('./Candidatos')), Turnos = lazy(() => import('./Turnos')), Quadro = lazy(() => import('./Quadro')), Organograma = lazy(() => import('./Organograma'))
const Favoritos = lazy(() => import('./Favoritos')), Desempenho = lazy(() => import('./Desempenho')), Avaliacoes = lazy(() => import('./Avaliacoes')), Financeiro = lazy(() => import('./Financeiro')), Divulgacao = lazy(() => import('./Divulgacao')), Lojas = lazy(() => import('./Lojas')), Ajuda = lazy(() => import('./Ajuda')), Config = lazy(() => import('./Config'))
const CriarVaga = lazy(() => import('./CriarVaga')), Deposito = lazy(() => import('./Deposito'))

const guardado = (k: string) => { try { return localStorage.getItem(k) ?? '' } catch { return '' } }
const guarda = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* navegação privada */ } }

export default function Casca() {
  const { sessao } = useSessao(), [escolhida, setEscolhida] = useState(() => guardado('vrau-empresa')), ir = useNavigate()
  const lista = sessao?.empresas ?? [], atual = lista.find((e) => e.id === escolhida) ?? lista.find((e) => e.situacao !== 'recusada') ?? lista[0]
  const q = useRpc<Empresa>('emp_empresa', { p_empresa: atual?.id }, { vivo: true, ligada: !!atual })
  if (!atual) return <Navigate to={sessao?.admin ? '/equipe' : '/cadastro'} replace />
  if (!q.data) return <div className="carrega">{q.error ? <Falhou erro={q.error} denovo={() => void q.refetch()} /> : <Esqueleto linhas={4} />}</div>
  const troca = (id: string) => { setEscolhida(id); guarda('vrau-empresa', id); ir('/painel') }
  return <Dentro key={atual.id} empresa={q.data} lista={lista} troca={troca} setEmpresa={(id) => { setEscolhida(id); guarda('vrau-empresa', id) }} />
}

function Dentro({ empresa, lista, troca, setEmpresa }: { empresa: Empresa; lista: EmpresaResumo[]; troca: (id: string) => void; setEmpresa: (id: string) => void }) {
  const chaveLoja = 'vrau-loja-' + empresa.id
  const [lojaSel, setLojaSel] = useState(() => guardado(chaveLoja)), [criar, setCriar] = useState<{ base?: BaseVaga } | null>(null), [dep, setDep] = useState(false)
  const papel = empresa.papel, pode = { dono: papel === 'dono', vagas: papel !== 'financeiro', dinheiro: papel !== 'gerente' }
  const loja = empresa.minha_loja ?? (empresa.lojas.some((l) => l.id === lojaSel) ? lojaSel : ''), liberada = empresa.situacao === 'aprovada'
  const portal: Portal = {
    empresa, loja, pode, liberada, setLoja: (id) => { setLojaSel(id); guarda(chaveLoja, id) }, depositar: () => setDep(true),
    criarVaga: (base) => liberada ? setCriar({ base }) : aviso('Você poderá publicar assim que a empresa for aprovada.', 'erro'),
  }
  return (
    <PortalCtx.Provider value={portal}><Moldura {...{ lista, troca, setEmpresa }}>
      <Situacao />
      <Suspense fallback={<Esqueleto linhas={5} />}><Routes>
        <Route index element={<Inicio />} /><Route path="vagas" element={<Vagas />} /><Route path="turnos" element={<Turnos />} /><Route path="quadro" element={<Quadro />} /><Route path="organograma" element={<Organograma />} />
        {pode.vagas && <><Route path="candidatos" element={<Candidatos />} /><Route path="favoritos" element={<Favoritos />} /></>}
        {pode.dinheiro && <Route path="financeiro" element={<Financeiro />} />}
        <Route path="desempenho" element={<Desempenho />} /><Route path="avaliacoes" element={<Avaliacoes />} /><Route path="divulgacao" element={<Divulgacao />} /><Route path="lojas" element={<Lojas />} /><Route path="ajuda" element={<Ajuda />} /><Route path="configuracoes" element={<Config />} />
        <Route path="*" element={<Navigate to="/painel" replace />} />
      </Routes></Suspense>
      <Suspense>{criar && <CriarVaga base={criar.base} fechar={() => setCriar(null)} />}{dep && <Deposito fechar={() => setDep(false)} />}</Suspense>
    </Moldura></PortalCtx.Provider>)
}

function Moldura({ children, lista, troca, setEmpresa }: { children: React.ReactNode; lista: EmpresaResumo[]; troca: (id: string) => void; setEmpresa: (id: string) => void }) {
  const { empresa, loja, setLoja, pode, liberada } = usePortal(), ir = useNavigate(), { sessao } = useSessao()
  const turnos = useTurnos().data?.filter(daLoja(loja)) ?? [], espera = turnos.filter((t) => t.situacao === 'pedido').length, chegou = turnos.filter((t) => t.situacao === 'confirmado' && t.chegada_em).length
  // O aviso traz só o turno. Quem tem mais de uma empresa é levado para a certa.
  const abrir = async (n: Notificacao) => {
    if (n.tipo === 'vaga' || n.destino === 'turno' || n.destino === 'cadastro' || n.destino === 'vaga') return aviso('Este aviso é da sua conta de trabalho. Abra no app Vrau.')
    if (n.destino_id && lista.length > 1 && !turnos.some((t) => t.id === n.destino_id)) for (const e of lista.filter((x) => x.id !== empresa.id)) { const l = await rpc<TurnoEmpresa[]>('emp_turnos', { p_empresa: e.id }).catch(() => []); if (l.some((t) => t.id === n.destino_id)) { setEmpresa(e.id); break } }
    const id = n.destino_id ? `?turno=${n.destino_id}` : ''
    ir('/painel/' + ({ candidatos: `candidatos${id}`, turnos: `turnos${id}`, ocorrencia: `turnos${id}&ver=ocorrencia`, conversa: `turnos${id}&ver=conversa`, avaliacoes: 'avaliacoes', banners: 'divulgacao', config: 'configuracoes', ajuda: 'ajuda' }[n.destino] ?? ''))
  }
  return (
    <Lateral raiz="/painel" legenda="para empresas" grupos={[
      ['', [['/painel', House, 'Início'], ['/painel/vagas', BriefcaseBusiness, 'Vagas'], ...(pode.vagas ? [['/painel/candidatos', UsersRound, 'Candidatos', espera]] as never[] : []), ['/painel/turnos', CalendarCheck, 'Turnos', pode.vagas ? chegou : 0], ['/painel/quadro', CalendarRange, 'Quadro de horários'], ['/painel/organograma', Network, 'Organograma'], ...(pode.vagas ? [['/painel/favoritos', Heart, 'Favoritos']] as never[] : [])]],
      ['Desempenho', [['/painel/desempenho', ChartColumn, 'Desempenho'], ['/painel/avaliacoes', Star, 'Avaliações']]],
      ['Negócio', [...(pode.dinheiro ? [['/painel/financeiro', Wallet, 'Financeiro']] as never[] : []), ['/painel/divulgacao', Megaphone, 'Divulgação']]],
      ['Conta', [['/painel/lojas', Store, 'Lojas e usuários'], ['/painel/ajuda', CircleHelp, 'Ajuda'], ['/painel/configuracoes', Settings, 'Configurações']]],
    ]} cabecalho={<>
      <LogoEmpresa nome={empresa.nome_fantasia} path={empresa.logo_path} t={42} />
      <div className="onde">
        {lista.length > 1 ? <select aria-label="Empresa" value={empresa.id} onChange={(e) => troca(e.target.value)}>{lista.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select> : <strong>{empresa.nome_fantasia}</strong>}
        {empresa.minha_loja || empresa.lojas.length < 2 ? <small>{empresa.lojas[0]?.nome}</small> : <select className="loja" aria-label="Loja" value={loja} onChange={(e) => setLoja(e.target.value)}><option value="">Todas as lojas</option>{empresa.lojas.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</select>}
      </div>
      <div className="fim">{sessao?.admin && <Link className="bt texto pq" to="/equipe">Equipe Vrau</Link>}{liberada && <Recebendo />}<Sino abrir={(n) => void abrir(n)} /></div>
    </>}>{children}</Lateral>)
}

function Recebendo() {
  const { empresa, pode } = usePortal(), [pergunta, setPergunta] = useState(false)
  const salvar = useAcao((recebendo: boolean) => rpc('emp_salvar', { p_empresa: empresa.id, p: { recebendo } }), { ok: (_, r) => r ? 'Sua empresa voltou a receber candidaturas.' : 'Candidaturas pausadas em todas as lojas.', depois: () => setPergunta(false) })
  const r = empresa.recebendo, dentro = <><i /><span>{r ? 'Recebendo candidaturas' : 'Candidaturas pausadas'}</span></>
  if (!pode.dono) return <span className={`receb ${r ? '' : 'off'}`}>{dentro}</span>
  return <><button className={`receb ${r ? '' : 'off'}`} aria-pressed={r} aria-label={r ? 'Recebendo candidaturas. Pausar' : 'Candidaturas pausadas. Voltar a receber'} disabled={salvar.isPending} onClick={() => (r ? setPergunta(true) : salvar.mutate(true))}>{dentro}</button>
    {pergunta && <Confirmar titulo="Pausar candidaturas?" acao="Pausar" ocupado={salvar.isPending} fechar={() => setPergunta(false)} confirma={() => salvar.mutate(false)}><p>As vagas de todas as lojas saem do app até você voltar a receber. Turnos já confirmados continuam valendo.</p></Confirmar>}</>
}
function Situacao() {
  const { empresa: e, pode } = usePortal()
  if (e.situacao === 'aprovada') return null
  if (e.situacao === 'em_analise') { const falta = pode.dono && e.documentos.length < 2; return <div className="situa"><Alerta acao={pode.dono ? <Link className="bt claro pq" to={`/cadastro?empresa=${e.id}`}>{falta ? 'Enviar documentos' : 'Acompanhar'}</Link> : undefined}><strong>{falta ? 'Faltam documentos.' : 'Cadastro em análise.'}</strong> {falta ? 'Sem eles a equipe não consegue conferir sua empresa.' : 'Você pode preparar suas lojas. A publicação de vagas libera depois da aprovação.'}</Alerta></div> }
  return <div className="situa"><Alerta cor="nao" acao={e.situacao === 'recusada' && pode.dono ? <Link className="bt claro pq" to="/cadastro?nova=1">Refazer cadastro</Link> : <Link className="bt claro pq" to="/painel/ajuda">Falar com a equipe Vrau</Link>}><strong>{e.situacao === 'recusada' ? 'Cadastro recusado.' : 'Empresa bloqueada.'}</strong> {e.motivo}</Alerta></div>
}
