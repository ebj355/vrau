import { useRouter } from 'expo-router'
import { memo } from 'react'
import { View } from 'react-native'
import { quando, reais, ROTULO_TURNO, type SituacaoTurno, type Turno } from '@/contrato'
import { cor } from '@/tema'
import { Cartao, Etiqueta, type Tom } from './Base'
import { LogoEmpresa } from './Empresa'
import { Apoio, T } from './Texto'

export const TOM: Record<SituacaoTurno, Tom> = { pedido: 'ambar', convite: 'azul', confirmado: 'verde', em_turno: 'azul', em_analise: 'ambar', concluido: 'verde', resolvido: 'verde', recusado: 'vermelho', cancelado_trabalhador: 'cinza', cancelado_empresa: 'vermelho', falta: 'vermelho', expirado: 'cinza' }
export const rotulo = (s: SituacaoTurno) => (s === 'cancelado_trabalhador' ? 'Cancelado por você' : ROTULO_TURNO[s])

export const TurnoCartao = memo(function TurnoCartao({ t }: { t: Turno }) {
  const router = useRouter()
  return (
    <Cartao onPress={() => router.push(`/turno/${t.id}`)} rotulo={`${t.categoria}, ${t.empresa}, ${quando(t)}, ${rotulo(t.situacao)}`} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <LogoEmpresa path={t.logo_path} nome={t.empresa} tam={46} />
        <View style={{ flex: 1, gap: 1 }}><T tam={16} peso={700} numberOfLines={1}>{t.categoria}</T><Apoio numberOfLines={1}>{t.empresa}</Apoio><T tam={13.5} peso={500}>{quando(t)}</T></View>
        <T tam={16} peso={800}>{reais(t.repasse?.liquido ?? t.liquido)}</T>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Etiqueta texto={rotulo(t.situacao)} tom={TOM[t.situacao]} />
        {t.mensagens_novas > 0 && <Etiqueta texto={t.mensagens_novas === 1 ? '1 mensagem nova' : `${t.mensagens_novas} mensagens novas`} tom="azul" />}
        {t.ocorrencia === 'aberta' && <Etiqueta texto="Ocorrência aberta" tom="vermelho" />}
        {t.situacao === 'concluido' && t.minha_nota == null && <T tam={13} peso={700} cor={cor.mataEscura} style={{ marginLeft: 'auto' }}>Avaliar empresa</T>}
      </View>
    </Cartao>
  )
})
