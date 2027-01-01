import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { LogOut, Menu, X, type LucideIcon } from 'lucide-react'
import { useSessao } from '../lib/sessao'
import '../estilos/painel.css'

export type ItemMenu = [destino: string, icone: LucideIcon, rotulo: string, quantos?: number]
/** Estrutura do portal e da equipe: menu lateral fixo no computador, gaveta no celular. */
export function Lateral({ grupos, legenda, cabecalho, children, raiz }: { grupos: [string, ItemMenu[]][]; legenda: string; cabecalho: ReactNode; children: ReactNode; raiz: string }) {
  const [aberto, setAberto] = useState(false), { sair } = useSessao(), { pathname } = useLocation(), menu = useRef<HTMLElement>(null)
  useEffect(() => setAberto(false), [pathname])
  useEffect(() => { if (!aberto) return; menu.current?.querySelector('a')?.focus(); const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }; document.addEventListener('keydown', f); return () => document.removeEventListener('keydown', f) }, [aberto])
  return (
    <div className={`casca ${aberto ? 'aberta' : ''}`}>
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <aside className="menu" ref={menu}>
        <div className="menu-marca"><Link to={raiz} aria-label="Vrau, início do painel"><img src="/marca/logo.svg" alt="Vrau" width={102} height={32} /></Link><small>{legenda}</small><button className="ico fecha-menu" aria-label="Fechar menu" onClick={() => setAberto(false)}><X size={20} /></button></div>
        <nav aria-label="Menu">{grupos.map(([g, itens]) => itens.length > 0 && <div key={g || 'principal'}>{g && <h2>{g}</h2>}{itens.map(([d, I, r, q]) => <NavLink key={d} to={d} end={d === raiz}><I size={20} aria-hidden />{r}{!!q && <em aria-label={`${q} pendentes`}>{q}</em>}</NavLink>)}</div>)}</nav>
        <button className="menu-sair" onClick={() => void sair()}><LogOut size={20} aria-hidden />Sair</button>
      </aside>
      <button className="veu" aria-label="Fechar menu" tabIndex={-1} onClick={() => setAberto(false)} />
      <div className="lado"><header className="cabeca"><button className="ico abre-menu" aria-label="Abrir menu" aria-expanded={aberto} onClick={() => setAberto(true)}><Menu size={22} /></button>{cabecalho}</header><main id="conteudo" tabIndex={-1}>{children}</main></div>
    </div>)
}
