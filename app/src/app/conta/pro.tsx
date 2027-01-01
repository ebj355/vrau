// Vrau Pro: o que falta para o selo e o que ele dá.
import { View } from 'react-native'
import { Cartao, Par } from '@/componentes/Base'
import { Carrega } from '@/componentes/Estados'
import { Tela } from '@/componentes/Tela'
import { Apoio, T } from '@/componentes/Texto'
import { nota } from '@/contrato'
import { usePro } from '@/lib/consultas'
import { cor } from '@/tema'

const num = (n: number) => String(n).replace('.', ',')

export default function Pro() {
  const q = usePro()
  return (
    <Tela titulo="Vrau Pro" atualizar={q.refetch}>
      <Carrega q={q}>{(p) => (
        <View style={{ gap: 14 }}>
          <Cartao style={{ gap: 8 }}>
            <T tam={22} peso={800} titulo>{p.pro ? 'Você é Pro' : 'Você ainda não é Pro'}</T>
            <T>Trabalhar bem e com honestidade vale mais aqui.</T>
            <T>Quem é Pro paga taxa de {num(p.taxa_pro_pct)}% em vez de {num(p.taxa_pct)}%, então recebe mais em cada vaga nova que pedir.</T>
            <T>Algumas empresas publicam vagas só para quem é Pro.</T>
          </Cartao>
          <Cartao style={{ gap: 4 }}>
            <Par a={`Turnos concluídos (mínimo ${p.min_turnos})`} b={String(p.turnos)} corB={p.turnos >= p.min_turnos ? cor.mataEscura : undefined} />
            <Par a={`Sua nota (mínimo ${num(p.min_nota)})`} b={nota(p.nota)} corB={p.nota != null && p.nota >= p.min_nota ? cor.mataEscura : undefined} />
            <Par a={`Falta nos últimos ${p.dias_sem_falta} dias`} b={p.falta_recente ? 'Sim' : 'Não'} corB={p.falta_recente ? undefined : cor.mataEscura} />
            <Par a={`Problema confirmado nos últimos ${p.dias_sem_falta} dias`} b={p.problema_recente ? 'Sim' : 'Não'} corB={p.problema_recente ? undefined : cor.mataEscura} />
          </Cartao>
          <Apoio>O selo é de graça e não dá para comprar. Recusar vaga não tira o selo.</Apoio>
        </View>)}</Carrega>
    </Tela>
  )
}
