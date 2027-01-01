// Parte de cima do Início: endereço, busca, serviços, destaques e empresas.
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { memo, useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'
import type { Vaga } from '@/contrato'
import { ilustracao } from '@/imagens'
import { useConfig, useEmpresasPerto, useOnde, useSessao } from '@/lib/consultas'
import { limparFiltros } from '@/lib/filtros'
import { cor, margem, sombra } from '@/tema'
import { Carrossel, EmDestaque } from './Anuncios'
import { Aviso } from './Base'
import { BotaoRedondo, Link } from './Botao'
import { LogoEmpresa } from './Empresa'
import { EscolherOnde } from './EscolherOnde'
import { Osso } from './Estados'
import { FiltrosRapidos } from './FiltrosRapidos'
import { Icone } from './Icone'
import { SimboloVrau } from './Marca'
import { Apoio, Secao, T } from './Texto'

const CURTO: Record<string, string> = { aux_cozinha: 'Aux. cozinha' }

function Endereco() {
  const router = useRouter(), { rotulo } = useOnde(), n = useSessao().data?.nao_lidas ?? 0, [onde, setOnde] = useState(false)
  return (
    <View style={e.topo}>
      <SimboloVrau tam={44} />
      <Pressable onPress={() => setOnde(true)} accessibilityRole="button" accessibilityLabel={`Vagas perto de ${rotulo}. Mudar`} style={e.endereco}>
        <Apoio tam={12.5}>Vagas perto de</Apoio>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T tam={16} peso={700} numberOfLines={1} style={{ flexShrink: 1 }}>{rotulo}</T><Icone nome="baixo" tam={17} traco={2.4} /></View>
      </Pressable>
      <BotaoRedondo nome="sino" rotulo={n ? `Avisos, ${n} novos` : 'Avisos'} conta={n} onPress={() => router.push('/avisos')} style={sombra} />
      <EscolherOnde aberta={onde} fechar={() => setOnde(false)} />
    </View>
  )
}

const Categorias = memo(function Categorias() {
  const router = useRouter(), c = useConfig().data?.categorias
  const abrir = (id: string) => { limparFiltros({ categorias: [id] }); router.push('/vagas') }
  if (!c) return <View style={e.grade}>{Array.from({ length: 10 }, (_, i) => <View key={i} style={e.cat}><Osso l={60} a={60} r={18} /></View>)}</View>
  return (
    <View style={e.grade}>
      {c.map((x) => (
        <Pressable key={x.id} onPress={() => abrir(x.id)} accessibilityRole="button" accessibilityLabel={x.nome} style={({ pressed }) => [e.cat, pressed && { opacity: 0.7 }]}>
          <View style={[e.quadro, sombra]}><Image source={ilustracao(x.imagem)} style={{ width: 46, height: 46 }} contentFit="contain" /></View>
          <T tam={12} peso={600} centro numberOfLines={2} style={{ lineHeight: 15 }}>{CURTO[x.id] ?? x.nome}</T>
        </Pressable>
      ))}
      <Pressable onPress={() => { limparFiltros(); router.push('/filtros?ir=vagas') }} accessibilityRole="button" style={e.cat}>
        <View style={[e.quadro, sombra]}><Icone nome="ajuste" tam={28} cor={cor.mata} /></View><T tam={12} peso={600} centro>Filtros</T>
      </Pressable>
    </View>
  )
})

const Empresas = memo(function Empresas() {
  const router = useRouter(), raio = useSessao().data?.trabalhador?.raio_km ?? 10, l = useEmpresasPerto(raio).data
  if (!l?.length) return null
  return (
    <View style={{ gap: 11 }}>
      <Secao>Empresas perto de você</Secao>
      <FlatList horizontal data={l} keyExtractor={(x) => x.id} showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -margem, flexGrow: 0 }} contentContainerStyle={{ gap: 10, paddingHorizontal: margem }} renderItem={({ item: x }) => (
        <Pressable onPress={() => router.push(`/empresa/${x.id}`)} accessibilityRole="button" accessibilityLabel={x.nome} style={({ pressed }) => [{ width: 82, alignItems: 'center', gap: 6 }, pressed && { opacity: 0.7 }]}>
          <LogoEmpresa path={x.logo_path} nome={x.nome} tam={66} /><T tam={12.5} peso={500} centro numberOfLines={2} style={{ lineHeight: 16 }}>{x.nome}</T>
        </Pressable>)} />
    </View>
  )
})

function AvisoCadastro() {
  const router = useRouter(), t = useSessao().data?.trabalhador
  if (!t || t.situacao === 'aprovado') return null
  const recusado = t.situacao === 'recusado', texto = recusado ? 'Precisamos que você corrija seu cadastro.' : t.situacao === 'em_analise' ? 'Estamos conferindo seu cadastro. Você já pode olhar as vagas.' : 'Termine seu cadastro para pedir vagas.'
  return <Aviso tipo={recusado ? 'erro' : 'atencao'} texto={texto}><View style={{ alignItems: 'flex-start', marginLeft: -8, marginBottom: -8 }}><Link titulo={recusado ? 'Corrigir cadastro' : 'Ver cadastro'} onPress={() => router.push(t.situacao === 'incompleto' ? '/cadastro' : '/cadastro/status')} /></View></Aviso>
}

export const TopoInicio = memo(function TopoInicio({ vagas }: { vagas: Vaga[] | undefined }) {
  const router = useRouter()
  const pequenos = useMemo(() => (vagas ?? []).filter((v) => v.banner === 'pequeno'), [vagas]), grandes = useMemo(() => (vagas ?? []).filter((v) => v.banner === 'grande'), [vagas])
  return (
    <View style={{ gap: 20, paddingBottom: 12 }}>
      <Endereco />
      <View style={[e.busca, sombra]}>
        <Pressable onPress={() => { limparFiltros(); router.push({ pathname: '/vagas', params: { foco: '1' } }) }} accessibilityRole="search" accessibilityLabel="Buscar serviço ou empresa" style={e.buscaTexto}>
          <Icone nome="busca" cor={cor.mata} tam={22} /><T cor={cor.texto2} numberOfLines={1}>Que trabalho você quer?</T>
        </Pressable>
        <Pressable onPress={() => router.navigate({ pathname: '/turnos', params: { aba: 'agenda' } })} accessibilityRole="button" style={e.agenda}><Icone nome="agenda" tam={18} cor={cor.mataEscura} /><T tam={13.5} peso={700} cor={cor.mataEscura}>Agenda</T></Pressable>
      </View>
      <AvisoCadastro />
      <Categorias />
      <EmDestaque vagas={pequenos} />
      <Carrossel vagas={grandes} />
      <Empresas />
      <View style={{ gap: 8 }}><Secao>Vagas</Secao><FiltrosRapidos inicio /></View>
    </View>
  )
})

const e = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  endereco: { flex: 1, minHeight: 48, justifyContent: 'center' },
  busca: { flexDirection: 'row', alignItems: 'center', backgroundColor: cor.branco, borderRadius: 999, borderWidth: 1, borderColor: cor.linha, paddingRight: 5 },
  buscaTexto: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingLeft: 18 },
  agenda: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, borderRadius: 999, paddingHorizontal: 15, backgroundColor: cor.mataClara },
  grade: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, marginHorizontal: -4 },
  cat: { width: '20%', alignItems: 'center', gap: 6 },
  quadro: { width: 62, height: 62, borderRadius: 19, backgroundColor: cor.branco, borderWidth: 1, borderColor: cor.linha, alignItems: 'center', justifyContent: 'center' },
})
