import { useEffect, useState } from 'react'
import { Linking } from 'react-native'
import type { Trabalhador } from '@/contrato'
import { Aviso, Cartao, Grupo, LinhaChave } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Carrega } from '@/componentes/Estados'
import { Tela } from '@/componentes/Tela'
import { Apoio, T } from '@/componentes/Texto'
import { avisar, avisarErro } from '@/lib/aviso'
import { consultas, useSessao } from '@/lib/consultas'
import { salvarPerfil } from '@/lib/perfil'
import { ligarPush, situacaoPush } from '@/lib/push'

type Notif = Trabalhador['notif']
const OPCOES: [keyof Notif, string, string][] = [['vagas', 'Vagas novas perto de mim', 'Dentro do seu raio de busca'], ['favoritas', 'Novidades das favoritas', 'Quando uma empresa favorita publica vaga'], ['lembretes', 'Lembrete do turno', 'Antes do turno começar'], ['ofertas', 'Ofertas e novidades', 'Publicidade. Desligada por padrão']]

export default function Notificacoes() {
  const q = useSessao(), [s, setS] = useState<Awaited<ReturnType<typeof situacaoPush>> | null>(null), [n, setN] = useState<Partial<Notif>>({})
  useEffect(() => { void situacaoPush().then(setS).catch(() => setS('indisponivel')) }, [])
  const mudar = (k: keyof Notif, v: boolean) => { setN((a) => ({ ...a, [k]: v })); salvarPerfil({ notif: { [k]: v } as Notif }, '').catch((e) => { avisarErro(e); setN((a) => ({ ...a, [k]: !v })); void consultas.invalidateQueries({ queryKey: ['sessao'] }) }) }
  return (
    <Tela titulo="Notificações">
      {s === 'perguntar' && <Cartao><T peso={700}>Avisos no celular desligados</T><Apoio>Ligue para saber na hora quando uma empresa responder.</Apoio><Botao titulo="Ligar avisos" pequeno icone="sino" onPress={async () => { if (await ligarPush(true)) avisar('Avisos ligados'); setS(await situacaoPush()) }} /></Cartao>}
      {s === 'bloqueado' && <><Aviso texto="As notificações do Vrau estão bloqueadas neste celular." /><Botao titulo="Abrir configurações do celular" tipo="claro" onPress={() => Linking.openSettings()} /></>}
      {s === 'indisponivel' && <Aviso tipo="info" texto="Nesta versão os avisos aparecem só dentro do app, no sino do Início." />}
      <Carrega q={q}>{(x) => <Grupo>{OPCOES.map(([k, t, d]) => <LinhaChave key={k} titulo={t} texto={d} ligada={n[k] ?? x.trabalhador?.notif[k] ?? false} onMuda={(v) => mudar(k, v)} />)}</Grupo>}</Carrega>
      <Apoio>Respostas sobre seus turnos, pagamentos e cadastro chegam sempre.</Apoio>
    </Tela>
  )
}
