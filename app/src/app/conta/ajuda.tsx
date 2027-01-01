import { useRouter } from 'expo-router'
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { ScrollView, View } from 'react-native'
import { dia, reais, type Config, type Turno } from '@/contrato'
import { Pilula } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Bolha } from '@/componentes/Conversa'
import { Tela } from '@/componentes/Tela'
import { Apoio, T } from '@/componentes/Texto'
import { rotulo } from '@/componentes/TurnoCartao'
import { textoPagamento } from '@/componentes/Vaga'
import { rpc } from '@/lib/api'
import { avisarErro } from '@/lib/aviso'
import { useChamados, useConfig, useTurnos } from '@/lib/consultas'

/** Respostas fixas, montadas com as regras que estão valendo no servidor. */
const respostas = (c: Config, l: Turno[]): [string, string][] => [
  ['Onde está meu pagamento?', textoPagamento(c.pagamentos_modo) + (l.length ? '\n\n' + l.filter((t) => ['em_turno', 'em_analise', 'concluido', 'resolvido'].includes(t.situacao)).slice(0, 4).map((t) => `${t.categoria}, ${dia(t.inicio)}: ${rotulo(t.situacao)}${t.repasse ? `, ${reais(t.repasse.liquido)}` : ''}`).join('\n') : '')],
  ['O Vrau desconta algo do que eu recebo?', 'Não. O valor que aparece na vaga é o que você recebe. A taxa do Vrau é paga pela empresa.'],
  ['Como viro Pro?', 'Fazendo turnos com boa nota, sem faltas e sem problema confirmado. Veja o que falta em Perfil › Vrau Pro. É de graça e não dá para comprar.'],
  ['Para que serve o código?', 'Na chegada, você mostra o seu código e a empresa responde com o dela. Se não bater, não inicie o serviço.'],
  ['Por que há limite de turnos?', `Você pode fazer até ${c.limite_turnos_mes} turnos por mês com a mesma empresa. No mês seguinte, libera de novo.`],
  ['E se eu precisar cancelar?', `Abra o turno e toque em Cancelar. Não há multa, mas com menos de ${c.horas_cancel_tardio} horas de antecedência fica registrado.`],
  ['Tive um problema no turno', 'Abra o turno em Turnos e toque em "Tive um problema". O valor fica travado até uma pessoa analisar.'],
]

export default function Ajuda() {
  const router = useRouter(), c = useConfig().data, l = useTurnos().data ?? [], q = useChamados(), [vistas, setVistas] = useState<string[]>([]), [humano, setHumano] = useState(false), [texto, setTexto] = useState(''), rolagem = useRef<ComponentRef<typeof ScrollView>>(null)
  const lista = c ? respostas(c, l) : []
  useEffect(() => { const t = setTimeout(() => rolagem.current?.scrollToEnd({ animated: true }), 80); return () => clearTimeout(t) }, [vistas, humano, q.data?.length])
  const enviar = async () => { await rpc('chamado_criar', { p_lado: 'T', p_texto: texto }); setTexto(''); setHumano(false); await q.refetch() }
  const resolveu = (id: string, ok: boolean) => { rpc('chamado_resolveu', { p_id: id, p_ok: ok }).then(() => q.refetch()).catch(avisarErro) }
  return (
    <Tela titulo="Ajuda" refRolagem={rolagem} rodape={humano ? <><Campo rotulo="Sua mensagem para a equipe" valor={texto} onMuda={setTexto} linhas={3} maxLength={2000} placeholder="Escreva o que aconteceu" /><Botao titulo="Enviar para a equipe" desligado={texto.trim().length < 5} onPress={enviar} /></> : undefined}>
      <Bolha texto="Oi! Escolha uma dúvida. Se não resolver, fale com uma pessoa do Vrau." />
      {q.data?.map((x) => (
        <View key={x.id} style={{ gap: 10 }}>
          <Bolha minha texto={x.texto} pe={`${x.tipo === 'denuncia' ? 'Denúncia · ' : ''}${dia(x.criado_em)}`} />
          <Bolha>{x.resposta ? <><T peso={700}>Equipe Vrau</T><T>{x.resposta}</T></> : <T>Recebido. Uma pessoa do Vrau vai responder aqui.</T>}</Bolha>
          {!!x.resposta && (x.resolveu == null ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><T tam={14}>Resolveu?</T><Pilula texto="Sim" onPress={() => resolveu(x.id, true)} /><Pilula texto="Não" onPress={() => resolveu(x.id, false)} /></View> : <Apoio>{x.resolveu ? 'Atendimento encerrado.' : 'O pedido voltou para a equipe.'}</Apoio>)}
        </View>))}
      {q.isError && <Apoio>Não deu para carregar suas mensagens agora.</Apoio>}
      {vistas.map((p) => <View key={p} style={{ gap: 10 }}><Bolha minha texto={p} /><Bolha texto={lista.find(([x]) => x === p)?.[1]} /></View>)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
        {lista.filter(([p]) => !vistas.includes(p)).map(([p]) => <Pilula key={p} texto={p} onPress={() => setVistas([...vistas, p])} />)}
        {!humano && <Pilula icone="conversa" ligada texto="Falar com uma pessoa" onPress={() => setHumano(true)} />}
        <Pilula icone="alerta" texto="Fazer uma denúncia" onPress={() => router.push('/conta/denuncia')} />
      </View>
    </Tela>
  )
}
