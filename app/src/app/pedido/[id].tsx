import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { quando, reais } from '@/contrato'
import { Cartao, Par } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Carrega } from '@/componentes/Estados'
import { Icone } from '@/componentes/Icone'
import { Tela } from '@/componentes/Tela'
import { T } from '@/componentes/Texto'
import { avisar } from '@/lib/aviso'
import { useTurno } from '@/lib/consultas'
import { ligarPush, situacaoPush } from '@/lib/push'
import { cor } from '@/tema'

export default function Resultado() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), q = useTurno(id), [oferece, setOferece] = useState(false)
  useEffect(() => { void situacaoPush().then((s) => setOferece(s === 'perguntar')).catch(() => undefined) }, [])
  const ok = q.data?.situacao === 'confirmado', inicio = () => router.replace('/inicio')
  return (
    <Tela titulo="" voltar={inicio} rodape={q.data && <><Botao titulo={ok ? 'Ver turno e como chegar' : 'Acompanhar pedido'} onPress={() => router.replace(`/turno/${id}`)} /><Botao titulo="Voltar ao início" tipo="claro" onPress={inicio} /></>}>
      <Carrega q={q}>{(t) => (
        <View style={{ gap: 18, flex: 1, justifyContent: 'center' }}>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: ok ? cor.mata : cor.ambarClaro, alignItems: 'center', justifyContent: 'center' }}><Icone nome={ok ? 'certo' : 'relogio'} tam={54} traco={2.4} cor={ok ? cor.branco : cor.ambarTexto} /></View>
            <T tam={28} peso={800} centro titulo>{ok ? 'Sua vaga está garantida' : 'Pedido enviado'}</T>
            <T centro cor={cor.texto2} style={{ maxWidth: 320 }}>{ok ? 'O turno já está na sua lista. Chegue com alguns minutos de folga.' : 'A vaga ainda não é sua. A empresa vai analisar e avisamos você aqui no app.'}</T>
          </View>
          <Cartao><Par a="Serviço" b={t.categoria} /><Par a="Empresa" b={t.empresa} /><Par a="Quando" b={quando(t)} /><Par a="Você recebe" b={reais(t.liquido)} forte corB={cor.mataEscura} /></Cartao>
          {oferece && <Cartao><T peso={700}>Quer ser avisado de mudanças?</T><T cor={cor.texto2}>Avisamos sobre aprovação, lembrete do turno e pagamento.</T><Botao titulo="Ligar avisos" tipo="suave" icone="sino" pequeno onPress={async () => { if (await ligarPush(true)) avisar('Avisos ligados'); setOferece(false) }} /></Cartao>}
        </View>)}</Carrega>
    </Tela>
  )
}
