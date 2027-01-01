import { StyleSheet, View } from 'react-native'
import { dia, hora, type Turno } from '@/contrato'
import { cor } from '@/tema'
import { Cartao } from './Base'
import { Icone } from './Icone'
import { Apoio, T } from './Texto'

export const PAGO = { pago: ['Pago', 'verde'], pendente: ['A receber', 'ambar'], falhou: ['Falhou', 'vermelho'] } as const

/** Passos do turno, do pedido ao pagamento. */
export function LinhaDoTempo({ t }: { t: Turno }) {
  const passos: [string, string | null][] = [['Turno confirmado', t.criado_em], ['Você chegou', t.chegada_em], ['Turno iniciado', t.inicio_em], ['Saída registrada', t.saida_em], ['Turno concluído', t.concluido_em]]
  const agora = passos.findIndex(([, q], i) => i > 0 && !q)
  return (
    <Cartao style={{ gap: 0 }}>
      <T tam={16.5} peso={700} titulo style={{ marginBottom: 12 }}>Andamento</T>
      {passos.map(([nome, q], i) => { const ok = !!q, atual = i === agora; return (
        <View key={nome} style={{ flexDirection: 'row', gap: 12, minHeight: 44 }} accessible accessibilityLabel={`${nome}: ${ok ? 'feito' : atual ? 'próximo passo' : 'ainda não'}`}>
          <View style={{ alignItems: 'center' }}>
            <View style={[e.bola, ok && { backgroundColor: cor.mata, borderColor: cor.mata }, atual && { borderColor: cor.ambar, borderWidth: 3 }]}>{ok && <Icone nome="certo" tam={14} traco={3} cor={cor.branco} />}</View>
            {i < passos.length - 1 && <View style={{ flex: 1, width: 2, backgroundColor: passos[i + 1][1] ? cor.mata : cor.linha }} />}
          </View>
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}><T peso={ok || atual ? 600 : 400} cor={ok || atual ? cor.tinta : cor.texto2}>{nome}</T>{i > 0 && q && <Apoio>{dia(q)}, {hora(q)}</Apoio>}</View>
        </View>) })}
    </Cartao>
  )
}

const Codigo = ({ c, escuro }: { c: string; escuro?: boolean }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 9 }} accessible accessibilityLabel={`Código ${c.split('').join(' ')}`}>
    {c.split('').map((x, i) => <View key={i} style={[e.digito, escuro && { backgroundColor: cor.tinta, borderColor: cor.tinta }]}><T tam={escuro ? 34 : 24} peso={800} cor={escuro ? cor.branco : cor.tinta}>{x}</T></View>)}
  </View>
)
export const Identificacao = ({ t }: { t: Turno }) => !t.cod_trab || !t.cod_emp ? null : (
  <Cartao style={{ gap: 12 }}>
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Icone nome="escudo" cor={cor.mata} /><T tam={16.5} peso={700} titulo>Identificação na chegada</T></View>
    <T cor={cor.texto2}>Diga seu nome e mostre o seu código:</T>
    <Codigo c={t.cod_trab} escuro />
    <T cor={cor.texto2}>A empresa precisa responder com este:</T>
    <Codigo c={t.cod_emp} />
    <Apoio>Se não bater, não comece o serviço. Mostre o código só pessoalmente, nunca por mensagem.</Apoio>
  </Cartao>
)
const e = StyleSheet.create({
  bola: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: cor.borda, backgroundColor: cor.branco, alignItems: 'center', justifyContent: 'center' },
  digito: { minWidth: 52, paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: cor.borda, alignItems: 'center' },
})
