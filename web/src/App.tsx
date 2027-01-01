import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Botao, Falhou } from './ui/Basicos'
import { useSessao } from './lib/sessao'
import Divulgacao from './publico/Divulgacao'

const Legal = lazy(() => import('./publico/Legal')), ExcluirConta = lazy(() => import('./publico/ExcluirConta'))
const Entrar = lazy(() => import('./publico/Entrar')), Cadastro = lazy(() => import('./publico/Cadastro'))
const Painel = lazy(() => import('./painel/Casca')), Equipe = lazy(() => import('./equipe/Casca')), NaoAchou = lazy(() => import('./publico/NaoAchou'))

export const Carregando = () => <div className="carrega" role="status"><img src="/marca/simbolo.svg" alt="" width={56} height={56} /><span className="oculto">Carregando</span></div>

/** Depois de uma publicação nova, os arquivos antigos somem: recarregar resolve. */
class Protecao extends Component<{ children: ReactNode }, { erro: boolean }> {
  state = { erro: false }
  static getDerivedStateFromError() { return { erro: true } }
  render() { return this.state.erro ? <div className="carrega"><div className="vazio"><strong>Algo saiu do lugar</strong><div>Recarregue a página para continuar.</div><Botao onClick={() => location.reload()}>Recarregar</Botao></div></div> : this.props.children }
}
function SoComLogin({ children }: { children: ReactNode }) {
  const { pronta, usuario, consulta, sair } = useSessao(), { pathname, search } = useLocation()
  if (!pronta) return <Carregando />
  if (!usuario) return <Navigate to={`/entrar?volta=${encodeURIComponent(pathname + search)}`} replace />
  if (consulta.data) return <>{children}</>
  if (consulta.error) return <div className="carrega"><div><Falhou erro={consulta.error} denovo={() => void consulta.refetch()} /><Botao tipo="texto" onClick={() => void sair()}>Sair da conta</Botao></div></div>
  return <Carregando />
}
function SobePagina() { const { pathname, hash } = useLocation(); useEffect(() => { if (hash) document.querySelector(hash)?.scrollIntoView(); else window.scrollTo(0, 0) }, [pathname, hash]); return null }

export function App() {
  return (
    <Protecao><SobePagina /><Suspense fallback={<Carregando />}><Routes>
      <Route path="/" element={<Divulgacao />} />
      <Route path="/privacidade" element={<Legal pagina="privacidade" />} />
      <Route path="/termos" element={<Legal pagina="termos" />} />
      <Route path="/excluir-conta" element={<ExcluirConta />} />
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route path="/painel/*" element={<SoComLogin><Painel /></SoComLogin>} />
      <Route path="/equipe/*" element={<SoComLogin><Equipe /></SoComLogin>} />
      <Route path="*" element={<NaoAchou />} />
    </Routes></Suspense></Protecao>)
}
