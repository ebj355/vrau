import { Link } from 'react-router-dom'
import { useTitulo, Vazio } from '../ui/Basicos'
import { TopoPublico } from './Moldura'
export default function NaoAchou() { useTitulo('Página não encontrada'); return <><TopoPublico /><main className="faixa so"><Vazio img="maca" titulo="Esta página não existe">Confira o endereço ou volte para o início.<p><Link className="bt cheio" to="/">Ir para o início</Link></p></Vazio></main></> }
