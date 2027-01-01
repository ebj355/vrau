import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { dia, hora, reais, type Caso, type Ocorrencia as Oc, type Turno } from '@/contrato'
import { Aviso, Cartao, Grupo, Item, Pilula } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Bolha } from '@/componentes/Conversa'
import { AnexarFoto } from '@/componentes/EscolherFoto'
import { Carrega } from '@/componentes/Estados'
import { Confirmar } from '@/componentes/Folha'
import { Icone } from '@/componentes/Icone'
import { Tela, useVoltar } from '@/componentes/Tela'
import { Apoio, Secao, T } from '@/componentes/Texto'
import { rpc } from '@/lib/api'
import { enviarFoto, type Foto } from '@/lib/arquivos'
import { avisar } from '@/lib/aviso'
import { atualizarTurnos, useConfig, useOcorrencia, useTurno } from '@/lib/consultas'
import { useLogin } from '@/lib/login'
import { cor } from '@/tema'

const RAPIDOS = ['pag', 'fechado', 'conduta']

export default function Ocorrencia() {
  const { id } = useLocalSearchParams<{ id: string }>(), voltar = useVoltar(), q = useOcorrencia(id), t = useTurno(id), [caso, setCaso] = useState<Caso | null>(null)
  return (
    <Tela titulo="Ocorrência" voltar={caso && !q.data ? () => setCaso(null) : voltar} atualizar={q.refetch}>
      <Carrega q={t}>{(turno) => (
        <View style={{ gap: 14 }}>
          <Cartao style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><View style={{ flex: 1 }}><T peso={700}>{turno.categoria}</T><Apoio>{turno.empresa} · {dia(turno.inicio)}</Apoio></View><View style={{ alignItems: 'flex-end' }}><Apoio>você recebe</Apoio><T peso={800}>{reais(turno.repasse?.liquido ?? turno.liquido)}</T></View></Cartao>
          <Carrega q={q}>{(o) => (o ? <Acompanhar o={o} t={turno} /> : caso ? <Relato t={turno} caso={caso} /> : <Escolher onEscolhe={setCaso} />)}</Carrega>
        </View>)}</Carrega>
    </Tela>
  )
}

function Escolher({ onEscolhe }: { onEscolhe: (c: Caso) => void }) {
  return (
    <Carrega q={useConfig()}>{(c) => { const casos = c.casos.filter((x) => x.lado === 'T'); return (
      <View style={{ gap: 14 }}>
        <Secao>Ajuda rápida</Secao>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{casos.filter((x) => RAPIDOS.includes(x.id)).map((x) => <Pilula key={x.id} texto={x.titulo} onPress={() => onEscolhe(x)} />)}</View>
        <Secao>Como podemos ajudar?</Secao>
        {[...new Set(casos.map((x) => x.grupo))].map((g) => <View key={g} style={{ gap: 8 }}><T peso={700} cor={cor.texto2}>{g}</T><Grupo>{casos.filter((x) => x.grupo === g).map((x) => <Item key={x.id} titulo={x.titulo} onPress={() => onEscolhe(x)} />)}</Grupo></View>)}
      </View>) }}</Carrega>
  )
}

/** Formulário do relato: abre a ocorrência ou responde à da empresa. */
function Relato({ t, caso, resposta }: { t: Turno; caso: Pick<Caso, 'id' | 'titulo' | 'orientacao' | 'grave'>; resposta?: boolean }) {
  const { usuario } = useLogin(), [texto, setTexto] = useState(''), [bo, setBo] = useState(''), [foto, setFoto] = useState<Foto | null>(null)
  const enviar = async () => {
    const prova = foto && usuario ? await enviarFoto('documentos', usuario, 'prova', foto) : null
    await rpc(resposta ? 'ocorrencia_responder' : 'ocorrencia_abrir', { p_turno: t.id, p_lado: 'T', p_relato: texto, p_prova: prova, p_bo: bo, ...(resposta ? {} : { p_caso: caso.id }) })
    await atualizarTurnos(); avisar('Relato enviado')
  }
  return (
    <View style={{ gap: 14 }}>
      {!resposta && <><Secao>{caso.titulo}</Secao><Bolha texto="Sentimos muito. Conte o que aconteceu. Com horários e fotos, a análise fica mais rápida." /></>}
      {!resposta && !!caso.orientacao && <Aviso tipo={caso.grave ? 'erro' : 'atencao'} texto={caso.orientacao} />}
      <Campo rotulo="O que aconteceu?" valor={texto} onMuda={setTexto} linhas={5} maxLength={2000} placeholder="Conte com horários e nomes, se souber" />
      <AnexarFoto foto={foto} onFoto={setFoto} />
      {caso.grave && <Campo rotulo="Número do boletim de ocorrência (se já tiver)" valor={bo} onMuda={setBo} maxLength={40} />}
      <Botao titulo="Enviar" desligado={texto.trim().length < 10} onPress={enviar} />
    </View>
  )
}

function Acompanhar({ o, t }: { o: Oc; t: Turno }) {
  const [sim, setSim] = useState(false), fim = o.situacao === 'resolvida', deles = o.aberta_por === 'E', respondeu = (o.outro_respondeu && !!o.meu_relato) || o.acordo
  const etapas: [string, boolean][] = [['Ocorrência aberta', true], ['Resposta da outra parte', respondeu], ['Análise do Vrau', fim], ['Resultado', fim]]
  return (
    <View style={{ gap: 14 }}>
      <Cartao style={{ gap: 10 }}>
        <T tam={17} peso={700} titulo>{o.titulo}</T>
        {etapas.map(([n, ok]) => <View key={n} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: ok ? cor.mata : cor.borda, backgroundColor: ok ? cor.mata : cor.branco, alignItems: 'center', justifyContent: 'center' }}>{ok && <Icone nome="certo" tam={13} traco={3} cor={cor.branco} />}</View><T peso={ok ? 600 : 400} cor={ok ? cor.tinta : cor.texto2}>{n}</T></View>)}
        {!fim && !respondeu && <Apoio>Prazo para resposta: {dia(o.prazo)}, {hora(o.prazo)}.</Apoio>}
      </Cartao>
      {o.grave && !!o.orientacao && !deles && <Aviso tipo="erro" texto={o.orientacao} />}
      {o.travado && <Aviso titulo="Valor travado" texto={`Sua diária de ${reais(o.liquido)} fica guardada até a decisão.`} />}
      {!!o.meu_relato && <Bolha minha texto={o.meu_relato} />}
      {fim ? <Bolha><T peso={700}>Resultado</T><T>{o.decisao}</T>{t.repasse && <T peso={700} cor={cor.mataEscura}>Você recebe {reais(t.repasse.liquido)}{t.repasse.modo === 'simulado' ? ' (simulado)' : ''}</T>}</Bolha>
        : o.meu_relato ? <Bolha texto="Recebemos seu relato. Uma pessoa do Vrau vai analisar antes de decidir." />
        : <>
            <Bolha texto={deles ? `A empresa relatou: ${o.titulo}. Queremos ouvir o seu lado.` : 'Conte com suas palavras o que aconteceu para ajudar na análise.'} />
            <Relato t={t} caso={{ id: o.caso, titulo: o.titulo, orientacao: '', grave: o.grave }} resposta />
            {deles && !o.grave && <Botao titulo="Concordo, não vou contestar" tipo="claro" onPress={() => setSim(true)} />}
          </>}
      <Confirmar aberta={sim} fechar={() => setSim(false)} titulo="Concordar com o relato?" acao="Concordar" manter="Voltar" onConfirma={async () => { await rpc('ocorrencia_concordar', { p_turno: t.id, p_lado: 'T' }); await atualizarTurnos() }} texto={o.travado ? `Você fica com ${o.sugerido}% da diária e a ocorrência é encerrada. Não dá para desfazer.` : 'A ocorrência é encerrada e o pagamento já feito não muda. Não dá para desfazer.'} />
    </View>
  )
}
