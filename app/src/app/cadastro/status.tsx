import { Redirect, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { View } from 'react-native'
import { Aviso, Cartao, Etiqueta, type Tom } from '@/componentes/Base'
import { Botao, Link } from '@/componentes/Botao'
import { DocumentoItem } from '@/componentes/DocumentoItem'
import { Carrega } from '@/componentes/Estados'
import { Tela } from '@/componentes/Tela'
import { T } from '@/componentes/Texto'
import { rpc } from '@/lib/api'
import { avisar } from '@/lib/aviso'
import { consultas, useSessao } from '@/lib/consultas'
import { sair } from '@/lib/login'
import { cor } from '@/tema'

const Linha = ({ n, s, tom }: { n: string; s: string; tom: Tom }) => <Cartao style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><T peso={700}>{n}</T><Etiqueta texto={s} tom={tom} /></Cartao>

export default function Status() {
  const router = useRouter(), q = useSessao(), t = q.data?.trabalhador
  useEffect(() => { if (t?.situacao !== 'em_analise') return; const i = setInterval(() => void q.refetch(), 10000); return () => clearInterval(i) }, [t?.situacao, q])
  if (q.data && (!t || t.situacao === 'incompleto')) return <Redirect href="/cadastro" />
  const ok = t?.situacao === 'aprovado', recusado = t?.situacao === 'recusado', bloqueado = t?.situacao === 'bloqueado', falta = t?.documentos.some((d) => d.situacao === 'recusado')
  const reenviar = async () => { await rpc('trab_enviar_para_analise'); await consultas.invalidateQueries({ queryKey: ['sessao'] }); avisar('Cadastro enviado de novo') }
  return (
    <Tela titulo="Acompanhe seu cadastro" voltar={bloqueado || !router.canGoBack() ? false : undefined} atualizar={q.refetch}
      rodape={t && (bloqueado ? <><Botao titulo="Falar com a equipe Vrau" onPress={() => router.push('/conta/ajuda')} /><Link titulo="Sair da conta" onPress={sair} /></> : <>{recusado && <Botao titulo="Enviar para nova análise" desligado={falta} onPress={reenviar} />}<Botao titulo="Ir para o início" tipo={recusado ? 'claro' : 'principal'} onPress={() => router.replace('/inicio')} /></>)}>
      <Carrega q={q}>{() => t && (
        <View style={{ gap: 12 }}>
          {ok && <Aviso tipo="ok" titulo="Cadastro aprovado" texto="Você já pode pedir vagas." />}
          {t.situacao === 'em_analise' && <Aviso titulo="Estamos conferindo" texto="Avisamos você aqui no app. Enquanto isso, pode olhar as vagas." />}
          {recusado && <Aviso tipo="erro" titulo="Falta corrigir" texto={t.motivo || 'Envie de novo o que está marcado abaixo.'} />}
          {bloqueado && <Aviso tipo="erro" titulo="Cadastro bloqueado" texto={t.motivo || 'Fale com a equipe Vrau para entender o motivo.'} />}
          <Linha n="Dados básicos" s={ok ? 'Aprovado' : recusado ? 'Confira' : 'Em análise'} tom={ok ? 'verde' : 'ambar'} />
          {recusado && <Botao pequeno tipo="claro" icone="editar" titulo="Corrigir meus dados" onPress={() => router.push('/cadastro')} />}
          {(['identidade', 'selfie'] as const).map((x) => <DocumentoItem key={x} tipo={x} doc={t.documentos.find((d) => d.tipo === x)} dica={ok ? 'Conferido pela equipe Vrau.' : 'Aguardando a conferência da equipe.'} fixo={!recusado && t.documentos.find((d) => d.tipo === x)?.situacao !== 'recusado'} />)}
          <Linha n="Chave Pix" s={t.chave_pix ? 'Informada' : 'Falta informar'} tom={t.chave_pix ? 'verde' : 'cinza'} />
          {falta && <T tam={14} cor={cor.texto2}>Depois de reenviar as fotos marcadas, toque em "Enviar para nova análise".</T>}
        </View>)}</Carrega>
    </Tela>
  )
}
