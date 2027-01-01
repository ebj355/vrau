import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { BriefcaseBusiness, Building2, ClipboardList, LayoutDashboard, LifeBuoy, Megaphone, Scale, SlidersHorizontal, UsersRound } from 'lucide-react'
import { useRpc } from '../lib/consultas'
import { useSessao } from '../lib/sessao'
import type { PainelAdmin } from '../tipos'
import { Botao, Esqueleto, Vazio } from '../ui/Basicos'
import { Lateral } from '../ui/Lateral'
import { Sino } from '../ui/Sino'

const Painel = lazy(() => import('./Painel')), Cadastros = lazy(() => import('./Cadastros')), Banners = lazy(() => import('./Banners')), Ocorrencias = lazy(() => import('./Ocorrencias')), Atendimento = lazy(() => import('./Atendimento')), Regras = lazy(() => import('./Regras')), Auditoria = lazy(() => import('./Auditoria'))
export const usePainelAdmin = () => useRpc<PainelAdmin>('adm_painel', {}, { vivo: true, ligada: !!useSessao().sessao?.admin })

export default function Casca() {
  const { sessao, sair } = useSessao(), p = usePainelAdmin().data, ir = useNavigate()
  if (!sessao?.admin) return <div className="carrega"><Vazio titulo="Acesso só para a equipe Vrau">Você entrou como {sessao?.email}.<br /><Botao onClick={() => ir('/painel')}>Ir para o meu painel</Botao> <Botao tipo="texto" onClick={() => void sair()}>Usar outra conta</Botao></Vazio></div>
  return (
    <Lateral raiz="/equipe" legenda="equipe" grupos={[['', [['/equipe', LayoutDashboard, 'Painel'], ['/equipe/trabalhadores', UsersRound, 'Trabalhadores', p && p.trabalhadores_analise + p.documentos_analise], ['/equipe/empresas', Building2, 'Empresas', p?.empresas_analise], ['/equipe/banners', Megaphone, 'Banners', p?.banners_analise], ['/equipe/ocorrencias', Scale, 'Ocorrências', p?.ocorrencias], ['/equipe/atendimento', LifeBuoy, 'Atendimento', p?.chamados]]], ['Sistema', [['/equipe/regras', SlidersHorizontal, 'Preços e regras'], ['/equipe/auditoria', ClipboardList, 'Auditoria']]]]}
      cabecalho={<><div className="onde"><strong>Equipe Vrau</strong><small>{sessao.email}</small></div><div className="fim">{sessao.empresas.length > 0 && <Link className="bt texto pq" to="/painel"><BriefcaseBusiness size={16} aria-hidden />Portal da empresa</Link>}<Sino abrir={(n) => { if (n.destino === 'ajuda') ir('/equipe/atendimento') }} /></div></>}>
      <Suspense fallback={<Esqueleto linhas={5} />}><Routes><Route index element={<Painel />} /><Route path="trabalhadores" element={<Cadastros key="t" tipo="trabalhador" />} /><Route path="empresas" element={<Cadastros key="e" tipo="empresa" />} /><Route path="banners" element={<Banners />} /><Route path="ocorrencias" element={<Ocorrencias />} /><Route path="atendimento" element={<Atendimento />} /><Route path="regras" element={<Regras />} /><Route path="auditoria" element={<Auditoria />} /><Route path="*" element={<Navigate to="/equipe" replace />} /></Routes></Suspense>
    </Lateral>)
}
