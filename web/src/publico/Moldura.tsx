import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useSessao, destinoDe } from '../lib/sessao'
import { CONTATO } from '../lib/supabase'

export function TopoPublico() {
  const { sessao } = useSessao()
  return (
    <header className="pub-topo"><div className="faixa">
      <Link to="/" aria-label="Vrau, página inicial"><img src="/marca/logo.svg" alt="Vrau" width={102} height={32} /></Link>
      <nav aria-label="Principal"><a href="/#empresas">Para empresas</a><a href="/#trabalhadores">Para trabalhar</a><a href="/#perguntas">Perguntas</a></nav>
      <div className="acoes">{sessao ? <Link className="bt cheio" to={destinoDe(sessao)}>Abrir meu painel</Link> : <><Link className="bt texto" to="/entrar">Entrar</Link><Link className="bt cheio" to="/cadastro"><span>Cadastrar empresa<span className="so-largo"> grátis</span></span></Link></>}</div>
    </div></header>)
}
export function Rodape() {
  return (
    <footer className="pub-rodape"><div className="faixa">
      <div><img src="/marca/logo-negativo.svg" alt="Vrau" width={102} height={32} /><p>Chegou, fechou.</p></div>
      <nav aria-label="Rodapé"><Link to="/cadastro">Cadastrar empresa</Link><Link to="/entrar">Entrar</Link><Link to="/privacidade">Privacidade</Link><Link to="/termos">Termos de uso</Link><Link to="/excluir-conta">Excluir minha conta</Link>{CONTATO && <a href={`mailto:${CONTATO}`}>{CONTATO}</a>}</nav>
      <small>© 2026 Eduardo Antonio Braga Junior. Todos os direitos reservados.</small>
    </div></footer>)
}
/** Tela dividida de entrada e cadastro */
export function Dividida({ children, titulo, texto }: { children: ReactNode; titulo: string; texto: string }) {
  return (
    <div className="dividida">
      <aside><Link to="/" aria-label="Vrau, página inicial"><img src="/marca/logo-negativo.svg" alt="Vrau" width={127} height={40} /></Link><div><h2>{titulo}</h2><p>{texto}</p></div><div className="turma" aria-hidden>{['chef', 'sino', 'dinheiro', 'caixa', 'prato'].map((i) => <img key={i} src={`/img/${i}.webp`} alt="" width={64} height={64} />)}</div></aside>
      <main>{children}<nav className="miudo" aria-label="Documentos"><Link to="/privacidade">Privacidade</Link><Link to="/termos">Termos de uso</Link></nav></main>
    </div>)
}
