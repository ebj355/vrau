import { useState } from 'react'
import { Search } from 'lucide-react'
import { diaHora } from '../lib/formato'
import { useRpc } from '../lib/consultas'
import type { LinhaAuditoria } from '../tipos'
import { Estado, Topo } from '../ui/Basicos'
import { Tabela } from '../ui/Tabela'

const dados = (d: Record<string, unknown>) => Object.entries(d).filter(([, v]) => v !== null && v !== '').map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`).join(', ')
export default function Auditoria() {
  const q = useRpc<LinhaAuditoria[]>('adm_auditoria'), [b, setB] = useState('')
  return (<><Topo titulo="Auditoria" sub="Os 300 registros mais recentes. Ninguém edita esta lista." /><div className="filtros"><div className="busca"><Search size={18} aria-hidden /><input type="search" aria-label="Filtrar" placeholder="Pessoa ou ação" value={b} onChange={(e) => setB(e.target.value)} /></div></div><Estado q={q}>{(l) => <Tabela legenda="Auditoria" chave={(a) => a.id} linhas={l.filter((a) => `${a.quem} ${a.acao} ${a.alvo}`.toLowerCase().includes(b.toLowerCase()))} colunas={[{ t: 'Ação', r: (a) => <div><strong>{a.acao[0].toUpperCase() + a.acao.slice(1)}</strong><div className="ap quebra">{dados(a.dados)}</div></div> }, { t: 'Quem', r: (a) => <span className="quebra">{a.quem}</span> }, { t: 'Alvo', r: (a) => <span className="ap" title={a.alvo}>{a.alvo.length > 14 ? a.alvo.slice(0, 8) : a.alvo}</span> }, { t: 'Quando', r: (a) => diaHora(a.criado_em) }]} />}</Estado></>)
}
