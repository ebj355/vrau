import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { dia, hora, quando, reais } from '@/contrato'
import { Aviso, Cartao, Etiqueta, Par } from '@/componentes/Base'
import { Carrega, Vazio } from '@/componentes/Estados'
import { LogoVrau } from '@/componentes/Marca'
import { Tela } from '@/componentes/Tela'
import { Apoio, T } from '@/componentes/Texto'
import { pct } from '@/componentes/Vaga'
import { PAGO } from '@/componentes/TurnoPartes'
import { useTurno } from '@/lib/consultas'
import { cor } from '@/tema'

export default function Recibo() {
  const { id } = useLocalSearchParams<{ id: string }>(), q = useTurno(id)
  return (
    <Tela titulo="Recibo" atualizar={q.refetch}>
      <Carrega q={q}>{(t) => { const r = t.repasse; if (!r) return <Vazio titulo="Ainda sem recibo" texto="Ele aparece quando o turno é concluído." imagem="dinheiro" />; return (
        <View style={{ gap: 14 }}>
          {r.modo === 'simulado' && <Aviso titulo="Pagamento simulado" texto="Nenhum dinheiro foi movimentado." />}
          {r.situacao === 'falhou' && <Aviso tipo="erro" texto="O pagamento não foi concluído. Confira sua chave Pix e fale com a Ajuda." />}
          <Cartao style={{ gap: 12, padding: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><LogoVrau largura={84} /><Etiqueta texto={PAGO[r.situacao][0] + (r.modo === 'simulado' ? ' (simulado)' : '')} tom={PAGO[r.situacao][1]} /></View>
            <View><Apoio>Você recebe</Apoio><T tam={36} peso={800}>{reais(r.liquido)}</T></View>
            <View style={{ height: 1, backgroundColor: cor.linha }} />
            <Par a="Serviço" b={t.categoria} /><Par a="Empresa" b={`${t.empresa}, ${t.loja}`} /><Par a="Turno" b={quando(t)} />
            <Par a="Valor bruto" b={reais(r.bruto)} /><Par a={`Taxa Vrau (${pct(t.taxa_pct)})`} b={`− ${reais(r.taxa)}`} />
            {r.pago_em && <Par a="Pago em" b={`${dia(r.pago_em)}, ${hora(r.pago_em)}`} />}
            <Apoio selectable tam={12}>Turno {t.id}</Apoio>
          </Cartao>
        </View>) }}</Carrega>
    </Tela>
  )
}
