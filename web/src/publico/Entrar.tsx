import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { destinoDe, useSessao } from '../lib/sessao'
import { Falhou, useTitulo } from '../ui/Basicos'
import { FormEntrar } from './FormEntrar'
import { Dividida } from './Moldura'
import '../estilos/publico.css'

export default function Entrar() {
  useTitulo('Entrar')
  const { usuario, consulta, sessao } = useSessao(), volta = useSearchParams()[0].get('volta') ?? ''
  // só caminhos internos: nunca leva para outro site
  if (sessao) return <Navigate to={/^\/(painel|equipe|cadastro)([/?]|$)/.test(volta) ? volta : destinoDe(sessao)} replace />
  return (
    <Dividida titulo="Gente para o turno que você precisa" texto="Publique a vaga, escolha quem vem e acompanhe tudo pelo computador.">
      <div className="caixa"><h1>Entrar</h1>
        {usuario && consulta.error ? <Falhou erro={consulta.error} denovo={() => void consulta.refetch()} /> : <FormEntrar />}
        <p className="ap">Ainda não tem conta? <Link to="/cadastro">Cadastre sua empresa grátis</Link></p>
        <p className="ap">Este portal é das empresas. Quem quer trabalhar usa o app Vrau.</p></div>
    </Dividida>)
}
