// Logo, nota e foto.
import { Image } from 'expo-image'
import { Pressable, View } from 'react-native'
import { iniciais, nota } from '@/contrato'
import { urlPublica } from '@/lib/api'
import { cor } from '@/tema'
import { Icone } from './Icone'
import { T } from './Texto'

export function LogoEmpresa({ path, nome, tam = 52 }: { path: string | null; nome: string; tam?: number }) {
  const uri = urlPublica(path), forma = { width: tam, height: tam, borderRadius: tam * 0.27, borderWidth: 1, borderColor: cor.linha }
  if (uri) return <Image source={uri} style={[forma, { backgroundColor: cor.branco }]} contentFit="cover" transition={120} cachePolicy="memory-disk" accessibilityIgnoresInvertColors alt="" />
  return <View style={[forma, { backgroundColor: cor.mataClara, alignItems: 'center', justifyContent: 'center' }]}><T tam={tam * 0.34} peso={800} cor={cor.mataEscura}>{iniciais(nome)}</T></View>
}

export function FotoPessoa({ path, nome, tam = 68 }: { path: string | null; nome: string; tam?: number }) {
  const uri = urlPublica(path), forma = { width: tam, height: tam, borderRadius: tam / 2 }
  if (uri) return <Image source={uri} style={[forma, { backgroundColor: cor.linha }]} contentFit="cover" transition={120} accessibilityLabel={`Foto de ${nome}`} />
  return <View style={[forma, { backgroundColor: cor.mata, alignItems: 'center', justifyContent: 'center' }]}><T tam={tam * 0.36} peso={800} cor={cor.branco}>{iniciais(nome)}</T></View>
}

/** Nota com estrela, ou "Novo" quando ainda não há avaliação. */
export const Nota = ({ n, tam = 13, qtd }: { n: number | null; tam?: number; qtd?: number }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }} accessible accessibilityLabel={n == null ? 'Ainda sem avaliação' : `Nota ${nota(n)}${qtd ? `, ${qtd} avaliações` : ''}`}>
    {n != null && <Icone nome="estrela" tam={tam} cor={cor.estrela} cheio />}
    <T tam={tam} peso={700} cor={n == null ? cor.texto2 : cor.estrela}>{nota(n)}</T>
    {!!qtd && <T tam={tam} cor={cor.texto2}>({qtd})</T>}
  </View>
)

export function Estrelas({ valor, onMuda, tam = 40 }: { valor: number; onMuda?: (n: number) => void; tam?: number }) {
  const l = [1, 2, 3, 4, 5].map((n) => <Icone key={n} nome="estrela" tam={tam} cheio cor={n <= valor ? cor.ambar : cor.apagado} />)
  if (!onMuda) return <View style={{ flexDirection: 'row', gap: 2 }} accessible accessibilityLabel={`${valor} de 5 estrelas`}>{l}</View>
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
      {l.map((x, i) => <Pressable key={i} onPress={() => onMuda(i + 1)} accessibilityRole="button" accessibilityLabel={`${i + 1} ${i ? 'estrelas' : 'estrela'}`} accessibilityState={{ selected: valor === i + 1 }} style={{ minWidth: 52, minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>{x}</Pressable>)}
    </View>
  )
}
