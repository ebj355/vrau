import { reais, type Categoria } from '../contrato'
import { Funcao, LogoEmpresa } from '../ui/Basicos'

/** Como a vaga ou o banner aparece no app do trabalhador */
export function PreviaApp({ cat, empresa, logo, liquido, linha, forma }: { cat: Categoria | undefined; empresa: string; logo: string | null; liquido: number; linha: string; forma: '' | 'pequeno' | 'grande' }) {
  const fundo = cat && { background: `linear-gradient(135deg, ${cat.cor1}, ${cat.cor2})` }
  if (forma === 'grande') return <div className="previa-g" style={fundo}><div><small>Patrocinado</small><strong>{empresa} chama {cat?.nome.toLowerCase() ?? '...'}</strong><span>Você recebe {reais(liquido)}</span></div>{cat && <img src={`/img/${cat.imagem}.webp`} alt="" width={76} height={76} />}</div>
  if (forma === 'pequeno') return <div className="previa-p"><Funcao cat={cat} t={104} /><small>Patrocinado</small><strong>{cat?.nome ?? 'Função'}</strong><span>{empresa}</span><b>{reais(liquido)}</b></div>
  return <div className="previa-l"><LogoEmpresa nome={empresa} path={logo} t={44} /><div><strong>{cat?.nome ?? 'Função'}</strong><small>{empresa}</small><small>{linha}</small></div><b>{reais(liquido)}</b></div>
}
