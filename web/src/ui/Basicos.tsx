import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { LoaderCircle, RotateCw, Star } from 'lucide-react'
import { mensagemDeErro, iniciais, nota } from '../contrato'
import { urlPublica } from '../lib/arquivos'

type Cor = '' | 'ok' | 'espera' | 'nao' | 'info' | 'ambar'

export function Botao({ children, tipo = 'cheio', pequeno, ocupado, icone, className = '', disabled, ...r }: ButtonHTMLAttributes<HTMLButtonElement> & { tipo?: 'cheio' | 'claro' | 'perigo' | 'texto'; pequeno?: boolean; ocupado?: boolean; icone?: ReactNode }) {
  return <button type="button" {...r} disabled={disabled || ocupado} aria-busy={ocupado || undefined} className={`bt ${tipo} ${pequeno ? 'pq' : ''} ${className}`}>{ocupado ? <LoaderCircle size={18} className="gira" aria-hidden /> : icone}{children}</button>
}
export const Etiqueta = ({ children, cor = '' }: { children: ReactNode; cor?: Cor }) => <span className={`tg ${cor}`}>{children}</span>

const FUNDOS = ['#0A6B4A', '#1A47A0', '#8A4B08', '#7C3AED', '#0E6780', '#A11F4B']
export function Avatar({ nome, foto, t = 40 }: { nome: string; foto?: string | null; t?: number }) {
  const cor = FUNDOS[[...nome].reduce((s, c) => s + c.charCodeAt(0), 0) % FUNDOS.length]
  return foto ? <img className="av" src={urlPublica(foto)} alt="" width={t} height={t} style={{ width: t, height: t }} loading="lazy" />
    : <span className="av" aria-hidden style={{ width: t, height: t, background: cor, fontSize: t * 0.38 }}>{iniciais(nome)}</span>
}
export function LogoEmpresa({ nome, path, t = 40 }: { nome: string; path: string | null | undefined; t?: number }) {
  return path ? <img className="lg" src={urlPublica(path)} alt="" width={t} height={t} style={{ width: t, height: t }} /> : <span className="lg vazio" aria-hidden style={{ width: t, height: t, fontSize: t * 0.4 }}>{iniciais(nome)}</span>
}
export const Funcao = ({ cat, t = 40 }: { cat: { imagem: string; cor1: string; cor2: string } | undefined; t?: number }) => (
  <span className="fn" style={{ width: t, height: t, borderRadius: t * 0.28, background: cat ? `linear-gradient(145deg, ${cat.cor1}, ${cat.cor2})` : '#cfd8d2' }}>{cat && <img src={`/img/${cat.imagem}.webp`} alt="" width={t * 0.74} height={t * 0.74} />}</span>)

export function Estrelas({ n, t = 16 }: { n: number; t?: number }) {
  return <span className="est" role="img" aria-label={`${nota(n)} de 5 estrelas`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={t} aria-hidden className={i <= Math.round(n) ? 'on' : ''} />)}</span>
}
export const Nota = ({ n }: { n: number | null | undefined }) => <span className="nt"><Star size={14} aria-hidden />{nota(n)}</span>

export function Quem({ img, nome, sub, children }: { img: ReactNode; nome: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return <div className="quem">{img}<div><strong>{nome}</strong>{sub && <small>{sub}</small>}</div>{children}</div>
}
export function Kpi({ rotulo, valor, sub, forte, carregando }: { rotulo: string; valor: ReactNode; sub?: ReactNode; forte?: boolean; carregando?: boolean }) {
  return <div className={`cartao kpi ${forte ? 'forte' : ''}`}><span>{rotulo}</span>{carregando ? <i className="osso" style={{ height: 30, width: '60%' }} /> : <strong>{valor}</strong>}{sub && <small>{sub}</small>}</div>
}
export function Topo({ titulo, sub, children }: { titulo: string; sub?: ReactNode; children?: ReactNode }) {
  useTitulo(titulo)
  return <div className="topo"><div><h1>{titulo}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="acoes">{children}</div>}</div>
}
export function useTitulo(t: string) { useEffect(() => { document.title = `${t} · Vrau` }, [t]) }

export function Abas<T extends string>({ itens, atual, muda, rotulo }: { itens: [T, string, number?][]; atual: T; muda: (v: T) => void; rotulo: string }) {
  return <div className="abas" role="group" aria-label={rotulo}>{itens.map(([v, r, q]) => <button key={v} type="button" aria-pressed={v === atual} onClick={() => muda(v)}>{r}{!!q && <em>{q}</em>}</button>)}</div>
}
export function Interruptor({ on, muda, rotulo, ocupado, visivel }: { on: boolean; muda: (v: boolean) => void; rotulo: string; ocupado?: boolean; visivel?: boolean }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={visivel ? undefined : rotulo} disabled={ocupado} className="sw" onClick={() => muda(!on)}><i />{visivel && <span>{rotulo}</span>}</button>
}
export const Esqueleto = ({ linhas = 4, alto = 56 }: { linhas?: number; alto?: number }) => <div className="ossos" role="status" aria-label="Carregando">{Array.from({ length: linhas }, (_, i) => <i key={i} className="osso" style={{ height: alto }} />)}</div>
export function Vazio({ img, titulo, children }: { img?: string; titulo: string; children?: ReactNode }) {
  return <div className="vazio">{img && <img src={`/img/${img}.webp`} alt="" width={84} height={84} />}<strong>{titulo}</strong>{children && <div>{children}</div>}</div>
}
export function Falhou({ erro, denovo }: { erro: unknown; denovo: () => void }) {
  return <div className="vazio" role="alert"><strong>Não carregou</strong><div>{mensagemDeErro(erro)}</div><Botao tipo="claro" icone={<RotateCw size={16} aria-hidden />} onClick={denovo}>Tentar de novo</Botao></div>
}
interface Consulta<T> { data: T | undefined; error: unknown; isPending: boolean; refetch: () => unknown }
/** Mostra esqueleto, erro ou conteúdo. Se já há dados, uma falha momentânea não apaga a tela. */
export function Estado<T>({ q, children, linhas, alto }: { q: Consulta<T>; children: (d: T) => ReactNode; linhas?: number; alto?: number }) {
  if (q.data !== undefined) return <>{children(q.data)}</>
  if (q.error) return <div className="cartao"><Falhou erro={q.error} denovo={() => void q.refetch()} /></div>
  return <Esqueleto linhas={linhas} alto={alto} />
}
export const Alerta = ({ cor = 'espera', children, acao }: { cor?: 'espera' | 'nao' | 'ok' | 'info'; children: ReactNode; acao?: ReactNode }) => <div className={`alerta ${cor}`}><div>{children}</div>{acao}</div>
export const Linha = ({ r, children }: { r: ReactNode; children: ReactNode }) => <div className="lin"><span>{r}</span><span className="v">{children}</span></div>
