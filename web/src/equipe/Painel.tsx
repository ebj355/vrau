import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { reais } from '../contrato'
import { nomeMes } from '../lib/formato'
import { useConfig } from '../lib/consultas'
import { Estado, Kpi, Topo } from '../ui/Basicos'
import { usePainelAdmin } from './Casca'

export default function Painel() {
  const q = usePainelAdmin(), modo = useConfig().data?.pagamentos_modo
  return (<><Topo titulo="Painel da equipe" sub="O que espera uma decisão agora." /><Estado q={q} alto={90}>{(p) => {
    const filas: [string, number, string, string][] = [['Trabalhadores para conferir', p.trabalhadores_analise, 'trabalhadores', 'Documento com foto, selfie e dados'], ['Documentos novos', p.documentos_analise, 'trabalhadores', 'De quem já está aprovado'], ['Empresas para conferir', p.empresas_analise, 'empresas', 'CNPJ, responsável e loja'], ['Ocorrências abertas', p.ocorrencias, 'ocorrencias', 'Valor travado até a decisão'], ['Banners para aprovar', p.banners_analise, 'banners', 'Valor reservado da empresa'], ['Pedidos de ajuda', p.chamados, 'atendimento', 'Sem resposta ou não resolvidos']]
    return <><div className="filas">{filas.map(([t, n, d, s]) => <Link key={t} to={`/equipe/${d}`} className={n ? 'tem' : ''}><b>{n}</b><span><strong>{t}</strong><small>{s}</small></span><ChevronRight size={20} aria-hidden /></Link>)}</div>
      <h2 className="secao">Números do Vrau</h2><div className="g4"><Kpi rotulo="Trabalhadores aprovados" valor={p.trabalhadores} /><Kpi rotulo="Empresas aprovadas" valor={p.empresas} /><Kpi rotulo="Vagas abertas" valor={p.vagas_abertas} /><Kpi rotulo={`Turnos em ${nomeMes()}`} valor={p.turnos_mes} sub={`Taxas: ${reais(p.taxas_mes)}, adicional Pro: ${reais(p.adicionais_mes)}${modo === 'simulado' ? ' (simulado)' : ''}`} /></div></> }}</Estado></>)
}
