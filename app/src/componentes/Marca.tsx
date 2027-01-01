import Svg, { Circle, G, Path, Rect } from 'react-native-svg'
import { cor } from '@/tema'

/** Símbolo do Vrau em um quadrado arredondado. */
export const SimboloVrau = ({ tam = 40 }: { tam?: number }) => (
  <Svg width={tam} height={tam} viewBox="0 0 64 64" accessibilityLabel="Vrau" role="img">
    <Rect width="64" height="64" rx="16" fill={cor.mata} />
    <Path d="M12 24L27 47L43 25" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" transform="translate(4.500 5) scale(.86)" />
    <Circle cx="52" cy="13" r="6.500" fill={cor.ambar} transform="translate(2.500 5) scale(.86)" />
  </Svg>
)

/** Logotipo: o V da marca é a primeira letra do nome. */
export function LogoVrau({ largura = 130, negativo }: { largura?: number; negativo?: boolean }) {
  const v = negativo ? '#fff' : cor.mata, t = negativo ? '#fff' : cor.tinta
  return (
    <Svg width={largura} height={(largura * 49) / 156} viewBox="5 3 156 49" accessibilityLabel="Vrau" role="img">
      <G transform="translate(0 -2.250)" fill="none">
        <Path d="M12 24L27 47L43 25" stroke={v} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx="52" cy="13" r="6.500" fill={cor.ambar} />
      </G>
      <G transform="translate(17 -4)" fill="none" stroke={t} strokeWidth="8.500" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M46 23V50M46 37Q46 23.5 59 23.5" /><Circle cx="82.500" cy="36.500" r="13.500" /><Path d="M96 23V50" /><Path d="M113 23V37a12.5 13 0 0 0 25 0V23M138 23V50" />
      </G>
    </Svg>
  )
}
