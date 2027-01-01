import { useLocalSearchParams, useRouter, type ImperativeRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { quando, reais, type Turno } from '@/contrato'
import { Aviso, Cartao, Etiqueta, Grupo, Item, Par } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Estrelas, LogoEmpresa } from '@/componentes/Empresa'
import { Carrega } from '@/componentes/Estados'
import { Confirmar } from '@/componentes/Folha'
import { Tela } from '@/componentes/Tela'
import { Apoio, T } from '@/componentes/Texto'
import { rotulo, TOM } from '@/componentes/TurnoCartao'
import { Identificacao, LinhaDoTempo } from '@/componentes/TurnoPartes'
import { Dados, Pagamento } from '@/componentes/Vaga'
import { rpc } from '@/lib/api'
import { avisar } from '@/lib/aviso'
import { atualizarTurnos, useConfig, useTurno } from '@/lib/consultas'
import { compartilharTurno, navegarAte } from '@/lib/externos'
import { lerPosicao } from '@/lib/localizacao'
import { cor } from '@/tema'

const H = 36e5
type Pergunta = 'cancelar' | 'recusar' | 'saida' | 'cheguei' | null

export default function TelaTurno() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), q = useTurno(id), [perg, setPerg] = useState<Pergunta>(null)
  return (
    <Tela titulo="Seu turno" atualizar={q.refetch} rodape={q.data && acaoDoMomento(q.data, setPerg, router)}>
      <Carrega q={q}>{(t) => <><Corpo t={t} perguntar={setPerg} /><Perguntas t={t} perg={perg} fechar={() => setPerg(null)} /></>}</Carrega>
    </Tela>
  )
}

/** Botão principal do momento, fixo no pé da tela. Sem ação, devolve null e o rodapé não aparece. */
function acaoDoMomento(t: Turno, perguntar: (p: Pergunta) => void, router: ImperativeRouter) {
  const falta = Date.parse(t.inicio) - Date.now()
  if (t.situacao === 'convite') return <><Botao titulo={`Aceitar convite · ${reais(t.liquido)}`} onPress={async () => { await rpc('trab_responder_convite', { p_turno: t.id, p_aceita: true }); await atualizarTurnos(); avisar('Turno confirmado') }} /><Botao titulo="Recusar" tipo="claro" onPress={() => perguntar('recusar')} /></>
  if (t.situacao === 'confirmado') return <>{!t.chegada_em && falta < H && Date.now() < Date.parse(t.fim) && <Botao titulo="Cheguei" icone="local" onPress={() => perguntar('cheguei')} />}<Botao titulo="Navegar até lá" tipo={!t.chegada_em && falta < H ? 'claro' : 'escuro'} icone="navegar" onPress={() => navegarAte(t)} /></>
  if (t.situacao === 'em_turno') return t.saida_em ? null : <Botao titulo="Registrar saída" icone="sair" onPress={() => perguntar('saida')} />
  if (t.situacao === 'em_analise') return <Botao titulo="Ver ocorrência" onPress={() => router.push(`/turno/${t.id}/ocorrencia`)} />
  if ((t.situacao === 'concluido' || t.situacao === 'resolvido') && t.minha_nota == null) return <Botao titulo="Avaliar empresa" icone="estrela" onPress={() => router.push(`/turno/${t.id}/avaliar`)} />
  return null
}

function Corpo({ t, perguntar }: { t: Turno; perguntar: (p: Pergunta) => void }) {
  const router = useRouter(), c = useConfig().data, s = t.situacao, vivo = s === 'confirmado' || s === 'em_turno', fim = s === 'concluido' || s === 'resolvido', comecou = Date.now() > Date.parse(t.inicio) - H
  const problema = s === 'em_turno' || s === 'falta' || s === 'cancelado_empresa' || s === 'concluido' || (s === 'confirmado' && comecou)
  return (
    <View style={{ gap: 14 }}>
      <Cartao style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><LogoEmpresa path={t.logo_path} nome={t.empresa} /><View style={{ flex: 1 }}><T tam={18} peso={800} titulo>{t.categoria}</T><Apoio tam={14}>{t.empresa}</Apoio></View><Etiqueta texto={rotulo(s)} tom={TOM[s]} /></View>
        <T peso={600}>{quando(t)}</T>
        <Par a={t.repasse ? 'Seu pagamento' : 'Você recebe'} b={reais(t.repasse?.liquido ?? t.liquido)} forte corB={cor.mataEscura} />
      </Cartao>
      {s === 'convite' && <Aviso tipo="info" texto="A empresa chamou você para este turno. Responda logo: a vaga pode ser preenchida." />}
      {s === 'pedido' && <Aviso texto="Aguardando a empresa responder. A vaga ainda não é sua." />}
      {s === 'confirmado' && t.chegada_em && <Aviso tipo="ok" texto="Chegada avisada. Mostre seu código ao responsável para iniciar o turno." />}
      {s === 'confirmado' && !t.chegada_em && !comecou && <Aviso tipo="info" texto={`O botão "Cheguei" aparece 1 hora antes do início. Falta será registrada após ${c?.minutos_falta ?? 30} min sem aviso de chegada.`} />}
      {s === 'em_turno' && t.saida_em && <Aviso tipo="ok" texto={`Saída registrada. A empresa tem até ${c?.horas_confirmar ?? 24} h para concluir o turno.`} />}
      {s === 'em_analise' && <Aviso titulo="Valor travado" texto="A diária fica guardada até a análise do Vrau terminar." />}
      {s === 'falta' && <Aviso tipo="erro" texto="Não houve aviso de chegada. Se você compareceu, relate o problema em até 7 dias." />}
      {s === 'cancelado_empresa' && <Aviso tipo="erro" titulo="A empresa cancelou" texto={t.cancel_motivo || 'Nenhum motivo foi informado.'} />}
      {s === 'cancelado_trabalhador' && <Aviso texto={[t.cancel_motivo, t.cancel_tardio ? 'Cancelado em cima da hora: ficou registrado, sem multa.' : ''].filter(Boolean).join(' ') || 'Você cancelou este turno.'} />}
      <Identificacao t={t} />
      {(vivo || fim || s === 'em_analise') && <LinhaDoTempo t={t} />}
      {t.nota_recebida && <Cartao><T peso={700}>A empresa avaliou você</T><Estrelas valor={t.nota_recebida.estrelas} tam={22} />{!!t.nota_recebida.comentario && <T cor={cor.texto2}>{t.nota_recebida.comentario}</T>}</Cartao>}
      {t.minha_nota != null && <Cartao><Par a="Sua avaliação da empresa" b={<Estrelas valor={t.minha_nota} tam={18} />} /></Cartao>}
      <Grupo>
        {(vivo || s === 'em_analise' || fim) && <Item icone="conversa" titulo="Conversa com a empresa" texto={t.mensagens_novas ? `${t.mensagens_novas} nova(s)` : vivo ? 'Fale pelo app, sem passar seu telefone' : 'Ver mensagens'} onPress={() => router.push(`/turno/${t.id}/conversa`)} />}
        {vivo && <Item icone="compartilhar" titulo="Compartilhar com alguém de confiança" texto="Envia local e horário, sem o código" onPress={() => void compartilharTurno(t)} />}
        {t.repasse && <Item icone="doc" titulo="Recibo" onPress={() => router.push(`/turno/${t.id}/recibo`)} />}
        {t.ocorrencia ? <Item icone="alerta" titulo="Acompanhar ocorrência" onPress={() => router.push(`/turno/${t.id}/ocorrencia`)} /> : problema && <Item icone="alerta" titulo="Tive um problema" texto="Pagamento, segurança ou outro assunto" onPress={() => router.push(`/turno/${t.id}/ocorrencia`)} />}
        <Item icone="loja" titulo={fim ? 'Trabalhar de novo aqui' : 'Ver empresa'} onPress={() => router.push(`/empresa/${t.empresa_id}`)} />
        <Item icone="ajuda" titulo="Ajuda" onPress={() => router.push('/conta/ajuda')} />
      </Grupo>
      <Dados v={t} />
      {!fim && <Pagamento v={t} />}
      {(s === 'pedido' || (s === 'confirmado' && !t.chegada_em)) && <Botao titulo={s === 'pedido' ? 'Cancelar pedido' : 'Cancelar turno'} tipo="perigo" onPress={() => perguntar('cancelar')} />}
    </View>
  )
}

function Perguntas({ t, perg, fechar }: { t: Turno; perg: Pergunta; fechar: () => void }) {
  const c = useConfig().data, [motivo, setMotivo] = useState(''), horas = c?.horas_cancel_tardio ?? 12, tarde = t.situacao === 'confirmado' && Date.parse(t.inicio) - Date.now() < horas * H
  const fazer = (fn: string, args: object, ok: string) => async () => { await rpc(fn, { p_turno: t.id, ...args }); await atualizarTurnos(); avisar(ok) }
  return (
    <>
      <Confirmar aberta={perg === 'cancelar'} fechar={fechar} perigo titulo={t.situacao === 'pedido' ? 'Cancelar o pedido?' : 'Cancelar o turno?'} acao={t.situacao === 'pedido' ? 'Cancelar pedido' : 'Cancelar turno'} manter="Manter" onConfirma={fazer('trab_cancelar', { p_motivo: motivo }, 'Cancelado')} texto={t.situacao === 'pedido' ? 'A empresa não verá mais o seu pedido.' : 'A vaga volta para o app e outra pessoa pode pegar.'}>
        {tarde && <Aviso texto={`Faltam menos de ${horas} horas. O cancelamento fica registrado, sem multa.`} />}
        {t.situacao === 'confirmado' && <Campo rotulo="Motivo (opcional)" valor={motivo} onMuda={setMotivo} maxLength={300} />}
      </Confirmar>
      <Confirmar aberta={perg === 'recusar'} fechar={fechar} titulo="Recusar o convite?" texto="Recusar não tira pontos nem muda sua nota." acao="Recusar convite" manter="Voltar" onConfirma={fazer('trab_responder_convite', { p_aceita: false }, 'Convite recusado')} />
      <Confirmar aberta={perg === 'saida'} fechar={fechar} titulo="Registrar saída agora?" texto="Faça isso só quando terminar o serviço. A empresa é avisada para concluir o turno." acao="Registrar saída" onConfirma={fazer('trab_saida', {}, 'Saída registrada')} />
      <Confirmar aberta={perg === 'cheguei'} fechar={fechar} titulo="Avisar que você chegou?" texto="Vamos ler sua localização uma vez, só agora, para confirmar que você está no local. Guardamos apenas a distância." acao="Confirmar chegada" onConfirma={async () => { const p = await lerPosicao(true); await fazer('trab_cheguei', { p_lat: p.lat, p_lng: p.lng }, 'Chegada avisada')() }} />
    </>
  )
}
