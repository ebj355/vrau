import Svg, { Path } from 'react-native-svg'
import { cor } from '@/tema'
import { DESENHOS, type NomeIcone } from './icones'

interface Props { nome: NomeIcone; tam?: number; cor?: string; cheio?: boolean; traco?: number }
export function Icone({ nome, tam = 24, cor: c = cor.tinta, cheio, traco = 1.8 }: Props) {
  return (
    <Svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" aria-hidden>
      <Path d={DESENHOS[nome]} stroke={c} strokeWidth={traco} strokeLinecap="round" strokeLinejoin="round" fill={cheio ? c : 'none'} />
    </Svg>
  )
}
