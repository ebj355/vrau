import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { dia, reais } from '@/contrato'
import { Aviso, Cartao, Etiqueta, Grupo } from '@/componentes/Base'
import { Carrega, Vazio } from '@/componentes/Estados'
import { Tela } from '@/componentes/Tela'
import { Apoio, Secao, T } from '@/componentes/Texto'
import { textoPagamento } from '@/componentes/Vaga'
import { useConfig, useGanhos } from '@/lib/consultas'
import type { Ganhos as Dados } from '@/lib/tipos'
import { PAGO } from '@/componentes/TurnoPartes'
import { cor } from '@/tema'

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
const nome = (m: string) => MESES[Number(m.slice(5)) - 1]

/** Seis meses. O valor aparece sobre a barra escolhida; as outras ficam mais claras. */
function Grafico({ meses }: { meses: Dados['meses'] }) {
  const [i, setI] = useState(meses.length - 1), max = Math.max(...meses.map((m) => m.valor), 1)
  if (meses.every((m) => !m.valor)) return <Apoio>O gráfico aparece depois do seu primeiro pagamento.</Apoio>
  return (
    <View style={{ gap: 8 }}>
      <View><T tam={24} peso={800}>{reais(meses[i].valor)}</T><Apoio>{nome(meses[i].mes)} de {meses[i].mes.slice(0, 4)}</Apoio></View>
      <View style={{ flexDirection: 'row', height: 136, gap: 8, borderBottomWidth: 1, borderBottomColor: cor.borda }}>
        {meses.map((m, k) => <Pressable key={m.mes} onPress={() => setI(k)} accessibilityRole="button" accessibilityLabel={`${nome(m.mes)}: ${reais(m.valor)}`} accessibilityState={{ selected: k === i }} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}><View style={{ width: '100%', maxWidth: 38, height: m.valor ? Math.max(4, (m.valor / max) * 130) : 2, borderTopLeftRadius: 7, borderTopRightRadius: 7, backgroundColor: k === i ? cor.mata : '#A9CDBD' }} /></Pressable>)}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>{meses.map((m, k) => <T key={m.mes} tam={12.5} centro peso={k === i ? 700 : 400} cor={k === i ? cor.tinta : cor.texto2} style={{ flex: 1 }}>{nome(m.mes)}</T>)}</View>
    </View>
  )
}
const Numero = ({ t, v }: { t: string; v: string }) => <Cartao style={{ flex: 1, gap: 2, padding: 14 }}><Apoio>{t}</Apoio><T tam={19} peso={800}>{v}</T></Cartao>

export default function Ganhos() {
  const router = useRouter(), q = useGanhos(), modo = useConfig().data?.pagamentos_modo
  return (
    <Tela titulo="Ganhos" voltar={false} atualizar={q.refetch}>
      <Carrega q={q}>{(g) => (
        <View style={{ gap: 14 }}>
          <View style={{ backgroundColor: cor.mata, borderRadius: 22, padding: 20, gap: 4 }}><T tam={14} cor="#CFE5DA">Recebido neste mês{modo === 'simulado' ? ' (simulado)' : ''}</T><T tam={38} peso={800} cor={cor.branco} style={{ letterSpacing: -1 }}>{reais(g.recebido_mes)}</T><T tam={14} cor="#CFE5DA">Total desde o começo: {reais(g.recebido_total)}</T></View>
          {modo && modo !== 'real' && <Aviso texto={textoPagamento(modo)} />}
          <View style={{ flexDirection: 'row', gap: 10 }}><Numero t="A receber" v={reais(g.a_receber)} /><Numero t="Por hora, em média" v={g.media_hora == null ? 'Sem dados' : reais(g.media_hora)} /></View>
          <Cartao style={{ gap: 12 }}><T tam={16.5} peso={700} titulo>Últimos 6 meses</T><Grafico meses={g.meses} /></Cartao>
          <Secao>Extrato</Secao>
          {g.extrato.length ? <Grupo>{g.extrato.map((x) => (
            <Pressable key={x.turno_id} onPress={() => router.push(`/turno/${x.turno_id}/recibo`)} accessibilityRole="button" accessibilityLabel={`${x.categoria}, ${x.empresa}, ${reais(x.liquido)}. Ver recibo`} style={({ pressed }) => [{ flexDirection: 'row', padding: 14, gap: 10, minHeight: 68, alignItems: 'center' }, pressed && { backgroundColor: cor.nevoa }]}>
              <View style={{ flex: 1 }}><T peso={600}>{x.categoria}</T><Apoio numberOfLines={1}>{x.empresa} · {dia(x.inicio)}</Apoio></View><View style={{ alignItems: 'flex-end', gap: 3 }}><T peso={800}>{reais(x.liquido)}</T><Etiqueta texto={PAGO[x.situacao][0] + (x.modo === 'simulado' ? ' (simulado)' : '')} tom={PAGO[x.situacao][1]} /></View>
            </Pressable>))}</Grupo> : <Vazio titulo="Nenhum pagamento ainda" texto="Seus recibos aparecem aqui depois de cada turno." imagem="dinheiro" />}
        </View>)}</Carrega>
    </Tela>
  )
}
