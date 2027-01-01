import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import type { SituacaoTurno, Turno } from '@/contrato'
import { Agenda } from '@/componentes/Agenda'
import { Botao } from '@/componentes/Botao'
import { Carrega, Vazio } from '@/componentes/Estados'
import { Tela } from '@/componentes/Tela'
import { Secao, T } from '@/componentes/Texto'
import { TurnoCartao } from '@/componentes/TurnoCartao'
import { atualizarTurnos, consultas, useTurnos } from '@/lib/consultas'
import { cor } from '@/tema'

const ABAS = [['meus', 'Meus turnos'], ['agenda', 'Agenda'], ['candidaturas', 'Candidaturas']] as const
type Aba = (typeof ABAS)[number][0]
const FUTUROS: SituacaoTurno[] = ['convite', 'confirmado', 'em_turno', 'em_analise'], CANDIDATURA: SituacaoTurno[] = ['pedido', 'recusado', 'expirado']

export default function Turnos() {
  const { aba: pedida } = useLocalSearchParams<{ aba?: Aba }>(), router = useRouter(), [aba, setAba] = useState<Aba>(pedida ?? 'meus'), q = useTurnos()
  useEffect(() => { if (pedida) { setAba(pedida); router.setParams({ aba: undefined }) } }, [pedida, router])
  const lista = (l: Turno[]) => l.map((t) => <TurnoCartao key={t.id} t={t} />)
  const buscar = <Botao titulo="Ver vagas" onPress={() => router.navigate('/inicio')} />
  return (
    <Tela titulo="Turnos" voltar={false} atualizar={() => Promise.all([atualizarTurnos(), consultas.invalidateQueries({ queryKey: ['agenda'] })])}>
      <View style={{ flexDirection: 'row', backgroundColor: '#E4EAE5', borderRadius: 16, padding: 4 }} accessibilityRole="tablist">
        {ABAS.map(([k, n]) => <Pressable key={k} onPress={() => setAba(k)} accessibilityRole="tab" accessibilityState={{ selected: aba === k }} style={{ flex: 1, minHeight: 48, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: aba === k ? cor.branco : 'transparent' }}><T tam={14} peso={aba === k ? 700 : 600} cor={aba === k ? cor.tinta : cor.texto2}>{n}</T></Pressable>)}
      </View>
      {aba === 'agenda' ? <Agenda /> : (
        <Carrega q={q}>{(l) => {
          if (aba === 'candidaturas') { const c = l.filter((t) => CANDIDATURA.includes(t.situacao)); return c.length ? <View style={{ gap: 12 }}>{lista(c)}</View> : <Vazio titulo="Nenhuma candidatura" texto="Os pedidos que esperam resposta da empresa aparecem aqui." imagem="prato">{buscar}</Vazio> }
          const prox = l.filter((t) => FUTUROS.includes(t.situacao)).reverse(), ant = l.filter((t) => !FUTUROS.includes(t.situacao) && !CANDIDATURA.includes(t.situacao))
          return (
            <View style={{ gap: 12 }}>
              <Secao>Próximos</Secao>
              {prox.length ? lista(prox) : <Vazio titulo="Nenhum turno marcado" texto="Peça uma vaga e acompanhe tudo por aqui." imagem="sino">{buscar}</Vazio>}
              {ant.length > 0 && <Secao style={{ marginTop: 8 }}>Anteriores</Secao>}
              {lista(ant)}
            </View>)
        }}</Carrega>)}
    </Tela>
  )
}
