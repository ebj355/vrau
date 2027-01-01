// Peças do detalhe da vaga, usadas também no turno.
import { Image } from 'expo-image'
import { View } from 'react-native'
import { horario, dia, km, reais, type Config, type Vaga } from '@/contrato'
import { ilustracao } from '@/imagens'
import { useConfig } from '@/lib/consultas'
import { cor } from '@/tema'
import { Cartao, Par } from './Base'
import { Icone } from './Icone'
import type { NomeIcone } from './icones'
import { Apoio, T } from './Texto'

export const pct = (n: number) => `${String(n).replace('.', ',')}%`
export const textoPagamento = (m: Config['pagamentos_modo'] | undefined) => m === 'simulado' ? 'Pagamento simulado: nenhum dinheiro é movimentado nesta fase de testes.' : m === 'desligado' ? 'O pagamento pelo app ainda não foi ativado.' : 'O Vrau paga você por Pix depois que a empresa conclui o turno.'

export function Pagamento({ v }: { v: Pick<Vaga, 'valor' | 'taxa' | 'taxa_pct' | 'liquido'> }) {
  const m = useConfig().data?.pagamentos_modo
  return (
    <Cartao>
      <T tam={16.5} peso={700} titulo>Seu pagamento</T>
      <Par a="A empresa paga" b={reais(v.valor)} />
      <Par a={`Taxa Vrau (${pct(v.taxa_pct)})`} b={`− ${reais(v.taxa)}`} />
      <View style={{ height: 1, backgroundColor: cor.linha }} />
      <Par a="Você recebe" b={reais(v.liquido)} forte corB={cor.mataEscura} />
      <Apoio>{textoPagamento(m)}</Apoio>
    </Cartao>
  )
}

const Dado = ({ icone, titulo, texto }: { icone: NomeIcone; titulo: string; texto?: string }) => (
  <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: cor.mataClara, alignItems: 'center', justifyContent: 'center' }}><Icone nome={icone} tam={21} cor={cor.mata} /></View>
    <View style={{ flex: 1 }}><T peso={600}>{titulo}</T>{!!texto && <Apoio>{texto}</Apoio>}</View>
  </View>
)
export const Dados = ({ v }: { v: Pick<Vaga, 'inicio' | 'fim' | 'intervalo_min' | 'loja' | 'endereco' | 'bairro' | 'cidade' | 'dist_km'> }) => (
  <Cartao style={{ gap: 14 }}>
    <Dado icone="agenda" titulo={`${dia(v.inicio)}, ${horario(v)}`} texto={v.intervalo_min ? `Intervalo de ${v.intervalo_min} min` : 'Sem intervalo'} />
    <Dado icone="local" titulo={`${v.endereco}, ${v.bairro}`} texto={[v.loja, v.cidade, v.dist_km != null ? `a ${km(v.dist_km)}` : ''].filter(Boolean).join(' · ')} />
  </Cartao>
)

export function Ilustra({ categoria, tam = 72 }: { categoria: string; tam?: number }) {
  const c = useConfig().data?.categorias.find((x) => x.id === categoria)
  return <Image source={ilustracao(c?.imagem)} style={{ width: tam, height: tam }} contentFit="contain" />
}
