import { lazy } from 'react'
import { CONTATO } from '../lib/supabase'
import { Alerta } from '../ui/Basicos'
import { Rodape, TopoPublico } from './Moldura'
import '../estilos/publico.css'
const Privacidade = lazy(() => import('./Privacidade')), Termos = lazy(() => import('./Termos'))

export const ATUALIZADO = '31 de dezembro de 2026'
export const ContatoDados = () => CONTATO ? <>Escreva para <a href={`mailto:${CONTATO}`}>{CONTATO}</a> ou use a Ajuda dentro do app ou do portal.</> : <>Use a Ajuda dentro do app ou do portal. <mark>O e-mail de contato será informado aqui antes da publicação.</mark></>
export default function Legal({ pagina }: { pagina: 'privacidade' | 'termos' }) {
  return <div className="pub"><TopoPublico /><main className="faixa texto"><Alerta><strong>Minuta: revisar com advogado antes de publicar.</strong> Este texto descreve o que o sistema faz hoje.</Alerta>{pagina === 'privacidade' ? <Privacidade /> : <Termos />}</main><Rodape /></div>
}
