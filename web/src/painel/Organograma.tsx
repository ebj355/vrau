import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { diaISO } from '../contrato'
import { Avatar, Estado, Funcao, LogoEmpresa, Topo } from '../ui/Basicos'
import { useConfig } from '../lib/consultas'
import { usePortal, useTurnos, useVagas } from './contexto'
import { escalaDoDia, hh } from './escala'
import { SeletorDia } from './SeletorDia'
import '../estilos/quadro.css'

export default function Organograma() {
  const { empresa: e, loja } = usePortal(), tq = useTurnos(), vq = useVagas(), cats = useConfig().data?.categorias, ir = useNavigate(), [d, setD] = useState(diaISO)
  const l = escalaDoDia(d, tq.data ?? [], vq.data ?? []).filter((x) => x.tipo !== 'falta'), lojas = e.lojas.filter((x) => x.ativa && (!loja || x.id === loja))
  return (<><Topo titulo="Organograma" sub="Quem responde e quem trabalha em cada loja no dia." /><SeletorDia d={d} muda={setD} />
    <Estado q={(tq.data ? vq : tq) as typeof tq}>{() => <div className="org">
      <div className="no raiz"><LogoEmpresa nome={e.nome_fantasia} path={e.logo_path} t={52} /><strong>{e.nome_fantasia}</strong><small>{e.responsavel}, responsável</small></div>
      <div className="org-lojas" style={{ ['--q' as string]: lojas.length }}>{lojas.map((lj) => { const eq = l.filter((x) => x.loja_id === lj.id), ger = e.membros.filter((m) => m.papel === 'gerente' && m.loja_id === lj.id); return (
        <section key={lj.id}><div className="no"><strong>{lj.nome}</strong><small>{lj.bairro || lj.endereco}</small></div>
          {(ger.length ? ger.map((m) => [m.nome || m.email, 'Gerente']) : lj.responsavel ? [[lj.responsavel, 'Responsável pela loja']] : []).map(([n, c]) => <div className="no gente" key={n}><Avatar nome={n} t={36} /><div><strong>{n}</strong><small>{c}</small></div></div>)}
          {[...new Set(eq.map((x) => x.categoria_id))].map((c) => <div className="org-fun" key={c}><h3><Funcao cat={cats?.find((k) => k.id === c)} t={28} />{eq.find((x) => x.categoria_id === c)!.funcao}</h3>{eq.filter((x) => x.categoria_id === c).map((x) => <button key={x.chave} onClick={() => ir(x.turno ? `/painel/turnos?turno=${x.turno.id}` : '/painel/vagas')}>{x.turno ? <Avatar nome={x.nome} foto={x.foto} t={34} /> : <span className="av vaga" aria-hidden>?</span>}<span><strong>{x.nome}</strong><small>{hh(x.de)} às {hh(x.ate)}</small></span></button>)}</div>)}
          {!eq.length && <p className="ap">Ninguém escalado neste dia.</p>}</section>) })}</div></div>}</Estado></>)
}
